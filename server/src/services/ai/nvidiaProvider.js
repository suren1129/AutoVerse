import OpenAI from 'openai';

const DEFAULT_NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1';

function createProviderError(statusCode, code, message, meta = null) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  if (meta) {
    err.meta = meta;
  }
  return err;
}

export function getNvidiaConfig() {
  const apiKey = process.env.NVIDIA_API_KEY?.trim() || '';
  const baseURL = (
    process.env.NVIDIA_BASE_URL?.trim() || DEFAULT_NVIDIA_BASE_URL
  ).replace(/\/+$/, '');
  const model = process.env.NVIDIA_MODEL?.trim() || '';
  const timeoutMs = Math.max(
    3000,
    Number(process.env.REQUEST_TIMEOUT_MS) || 20000
  );

  return {
    provider: 'nvidia',
    apiKeyConfigured: Boolean(apiKey),
    modelConfigured: Boolean(model),
    isConfigured: Boolean(apiKey && model),
    apiKey,
    baseURL,
    model,
    timeoutMs,
  };
}

/**
 * Extracts assistant message content strictly from `choices[0].message.content`.
 * Handles missing/empty choices, missing message, null/empty content,
 * HTTP 202 pending responses, provider error objects, and reasoning-only outputs
 * without ever promoting internal reasoning into user-facing text.
 */
export function extractNvidiaCompletionContent(completion, httpStatus = 200) {
  if (httpStatus === 202 || completion?.status === 'pending') {
    throw createProviderError(
      503,
      'AI_PENDING',
      'AI provider response is still processing (HTTP 202). Please retry shortly.',
      { httpStatus }
    );
  }

  if (!completion || typeof completion !== 'object' || Array.isArray(completion)) {
    throw createProviderError(
      502,
      'AI_MALFORMED_RESPONSE',
      'AI provider returned an unexpected non-object response.',
      { httpStatus }
    );
  }

  if (completion.error && typeof completion.error === 'object') {
    throw createProviderError(
      503,
      'AI_UNAVAILABLE',
      'AI provider returned an error response.',
      { httpStatus }
    );
  }

  if (!Array.isArray(completion.choices) || completion.choices.length === 0) {
    throw createProviderError(
      502,
      'AI_MALFORMED_RESPONSE',
      'AI provider returned missing or empty choices.',
      { httpStatus }
    );
  }

  const choice0 = completion.choices[0];
  const message = choice0?.message;
  if (!message || typeof message !== 'object') {
    throw createProviderError(
      502,
      'AI_MALFORMED_RESPONSE',
      'AI provider choice is missing an assistant message object.',
      { httpStatus, finishReason: choice0?.finish_reason ?? null }
    );
  }

  let extractedText = '';
  if (typeof message.content === 'string') {
    extractedText = message.content;
  } else if (Array.isArray(message.content)) {
    extractedText = message.content
      .filter((part) => part && typeof part === 'object' && part.type === 'text' && typeof part.text === 'string')
      .map((part) => part.text)
      .join('\n');
  }

  if (!extractedText.trim()) {
    const finishReason = choice0?.finish_reason ?? null;
    const hasReasoningOnly = Boolean(
      (typeof message.reasoning_content === 'string' && message.reasoning_content.trim()) ||
        (typeof message.reasoning === 'string' && message.reasoning.trim())
    );

    if (typeof message.refusal === 'string' && message.refusal.trim()) {
      throw createProviderError(
        502,
        'AI_MALFORMED_RESPONSE',
        'AI provider declined to return assistant content.',
        { httpStatus, finishReason }
      );
    }

    if (hasReasoningOnly) {
      throw createProviderError(
        502,
        'AI_MALFORMED_RESPONSE',
        'AI provider returned reasoning fields without final assistant content.',
        { httpStatus, finishReason, hasReasoningOnly }
      );
    }

    throw createProviderError(
      502,
      'AI_MALFORMED_RESPONSE',
      'AI provider returned null or empty assistant content.',
      { httpStatus, finishReason }
    );
  }

  return extractedText;
}

/**
 * Parses OpenAI-compatible assistant `content` cleanly, stripping any inline
 * `<think>...</think>` blocks or markdown code fences before JSON.parse.
 */
export function parseAdvisorJsonResponse(rawContent) {
  if (typeof rawContent !== 'string' || !rawContent.trim()) {
    throw createProviderError(
      502,
      'AI_MALFORMED_RESPONSE',
      'AI provider returned an empty response.'
    );
  }

  let cleaned = rawContent
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^<think>[\s\S]*$/i, '')
    .trim();

  // Strip surrounding ```json ... ``` fences if present
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  let parsed = null;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    // Attempt extracting outer JSON object boundaries if commentary wrapped the JSON
    const startIdx = cleaned.indexOf('{');
    const endIdx = cleaned.lastIndexOf('}');
    if (startIdx !== -1 && endIdx > startIdx) {
      try {
        parsed = JSON.parse(cleaned.slice(startIdx, endIdx + 1));
      } catch {
        parsed = null;
      }
    }
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed) ||
    typeof parsed.reply !== 'string' ||
    !parsed.reply.trim() ||
    !Array.isArray(parsed.recommendations)
  ) {
    throw createProviderError(
      502,
      'AI_MALFORMED_RESPONSE',
      'AI provider returned malformed recommendation data.'
    );
  }

  return {
    reply: parsed.reply.trim(),
    clarifyingQuestion:
      typeof parsed.clarifyingQuestion === 'string' &&
      parsed.clarifyingQuestion.trim()
        ? parsed.clarifyingQuestion.trim()
        : null,
    recommendations: parsed.recommendations,
  };
}

function mapNvidiaSdkError(err) {
  if (err?.statusCode && err?.code?.startsWith('AI_')) {
    return err;
  }

  const status = err?.status ?? err?.statusCode;
  const errName = String(err?.name || '');
  const errMsgLower = String(err?.message || '').toLowerCase();

  if (
    errName === 'APIConnectionTimeoutError' ||
    errName === 'AbortError' ||
    status === 408 ||
    status === 504 ||
    errMsgLower.includes('timed out') ||
    errMsgLower.includes('timeout')
  ) {
    return createProviderError(
      504,
      'AI_TIMEOUT',
      'AI recommendation request timed out.'
    );
  }

  if (status === 401 || status === 403) {
    return createProviderError(
      503,
      'AI_AUTH_ERROR',
      'AI provider authentication failed.'
    );
  }

  if (status === 429) {
    return createProviderError(
      503,
      'AI_RATE_LIMITED',
      'AI provider rate limit reached. Please retry shortly.'
    );
  }

  if (status === 404) {
    return createProviderError(
      503,
      'AI_MODEL_UNAVAILABLE',
      'Configured AI model is unavailable on the provider.'
    );
  }

  return createProviderError(
    503,
    'AI_UNAVAILABLE',
    'AI recommendation service is temporarily unavailable. Please retry shortly.'
  );
}

async function executeCompletionCall(client, payload) {
  const apiPromise = client.chat.completions.create(payload);
  if (typeof apiPromise?.withResponse === 'function') {
    const { data, response } = await apiPromise.withResponse();
    return { completion: data, httpStatus: response?.status ?? 200 };
  }
  const completion = await apiPromise;
  return { completion, httpStatus: 200 };
}

/**
 * Generates grounded advisor recommendations using NVIDIA's OpenAI-compatible
 * `/chat/completions` endpoint via the official `openai` Node.js SDK.
 */
export async function generateNvidiaRecommendations({
  systemInstruction,
  userPrompt,
  openAiClientFactory = null,
}) {
  const config = getNvidiaConfig();

  if (!config.apiKeyConfigured) {
    throw createProviderError(
      503,
      'AI_NOT_CONFIGURED',
      'NVIDIA API key is not configured on the server.'
    );
  }

  if (!config.modelConfigured) {
    throw createProviderError(
      503,
      'AI_NOT_CONFIGURED',
      'NVIDIA model identifier (NVIDIA_MODEL) is not configured.'
    );
  }

  const client = openAiClientFactory
    ? openAiClientFactory({
        apiKey: config.apiKey,
        baseURL: config.baseURL,
        timeout: config.timeoutMs,
      })
    : new OpenAI({
        apiKey: config.apiKey,
        baseURL: config.baseURL,
        timeout: config.timeoutMs,
        maxRetries: 1,
      });

  const basePayload = {
    model: config.model,
    messages: [
      { role: 'system', content: systemInstruction },
      { role: 'user', content: userPrompt },
    ],
    stream: false,
    temperature: 0.6,
    max_tokens: 2048,
    chat_template_kwargs: {
      enable_thinking: false,
    },
  };

  try {
    let result;
    try {
      result = await executeCompletionCall(client, {
        ...basePayload,
        response_format: { type: 'json_object' },
      });
    } catch (firstErr) {
      // Some NVIDIA NIM model builds reject `response_format` with 400; retry cleanly with strict prompt JSON
      const firstStatus = firstErr?.status ?? firstErr?.statusCode;
      if (firstStatus === 400) {
        result = await executeCompletionCall(client, basePayload);
      } else {
        throw firstErr;
      }
    }

    const rawText = extractNvidiaCompletionContent(
      result.completion,
      result.httpStatus
    );
    return parseAdvisorJsonResponse(rawText);
  } catch (err) {
    throw mapNvidiaSdkError(err);
  }
}
