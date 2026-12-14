import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import {
  extractNvidiaCompletionContent,
  generateNvidiaRecommendations,
  getNvidiaConfig,
  parseAdvisorJsonResponse,
} from '../src/services/ai/nvidiaProvider.js';
import { getAiConfig, generateAiRecommendations } from '../src/services/aiService.js';
import { getGroundedCandidates } from '../src/services/recommendationService.js';

function startTestServer(appOptions = {}) {
  const app = createApp(appOptions);
  const server = http.createServer(app);
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${port}`,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
}

test('F1: getNvidiaConfig reads NVIDIA_API_KEY, NVIDIA_BASE_URL, and exact NVIDIA_MODEL without inventing models', () => {
  const prevKey = process.env.NVIDIA_API_KEY;
  const prevUrl = process.env.NVIDIA_BASE_URL;
  const prevModel = process.env.NVIDIA_MODEL;

  try {
    delete process.env.NVIDIA_API_KEY;
    delete process.env.NVIDIA_MODEL;
    const unconfigured = getNvidiaConfig();
    assert.equal(unconfigured.provider, 'nvidia');
    assert.equal(unconfigured.isConfigured, false);
    assert.equal(unconfigured.model, '');

    process.env.NVIDIA_API_KEY = 'nvapi-dummy-secret-test';
    process.env.NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1/';
    process.env.NVIDIA_MODEL = 'nvidia/nemotron-test-exact';

    const configured = getNvidiaConfig();
    assert.equal(configured.isConfigured, true);
    assert.equal(configured.baseURL, 'https://integrate.api.nvidia.com/v1');
    assert.equal(configured.model, 'nvidia/nemotron-test-exact');

    const aiCfg = getAiConfig();
    assert.equal(aiCfg.provider, 'nvidia');
    assert.equal(aiCfg.liveAvailable, true);
  } finally {
    if (prevKey !== undefined) process.env.NVIDIA_API_KEY = prevKey;
    else delete process.env.NVIDIA_API_KEY;
    if (prevUrl !== undefined) process.env.NVIDIA_BASE_URL = prevUrl;
    else delete process.env.NVIDIA_BASE_URL;
    if (prevModel !== undefined) process.env.NVIDIA_MODEL = prevModel;
    else delete process.env.NVIDIA_MODEL;
  }
});

test('F2: parseAdvisorJsonResponse strips <think> tags and markdown fences cleanly, rejects malformed JSON', () => {
  const validWithThink = `<think>Evaluating eligible cars under 15L</think>
\`\`\`json
{
  "reply": "Based on your INR 15 lakh budget, Tata Nexon is a strong match.",
  "clarifyingQuestion": null,
  "recommendations": [
    { "slug": "tata-nexon", "categoryLabel": "Best budget fit", "reason": "Starts at ₹8L." }
  ]
}
\`\`\``;

  const parsed = parseAdvisorJsonResponse(validWithThink);
  assert.equal(parsed.recommendations.length, 1);
  assert.equal(parsed.recommendations[0].slug, 'tata-nexon');

  assert.throws(
    () => parseAdvisorJsonResponse('Not JSON at all'),
    (err) => err.statusCode === 502 && err.code === 'AI_MALFORMED_RESPONSE'
  );
});

test('F3: nvidiaProvider maps 401, 429, 404, and timeout cleanly without leaking secrets', async () => {
  const prevKey = process.env.NVIDIA_API_KEY;
  const prevModel = process.env.NVIDIA_MODEL;
  process.env.NVIDIA_API_KEY = 'nvapi-super-secret-value';
  process.env.NVIDIA_MODEL = 'nvidia/test-model';

  try {
    const makeErrFactory = (status, name = 'APIError', msg = 'Upstream nvapi-super-secret-value error') => () => ({
      chat: {
        completions: {
          create: async () => {
            const err = new Error(msg);
            err.status = status;
            err.name = name;
            throw err;
          },
        },
      },
    });

    await assert.rejects(
      () =>
        generateNvidiaRecommendations({
          systemInstruction: 'sys',
          userPrompt: 'usr',
          openAiClientFactory: makeErrFactory(401),
        }),
      (err) =>
        err.statusCode === 503 &&
        err.code === 'AI_AUTH_ERROR' &&
        !err.message.includes('nvapi-super-secret-value')
    );

    await assert.rejects(
      () =>
        generateNvidiaRecommendations({
          systemInstruction: 'sys',
          userPrompt: 'usr',
          openAiClientFactory: makeErrFactory(429),
        }),
      (err) => err.statusCode === 503 && err.code === 'AI_RATE_LIMITED'
    );

    await assert.rejects(
      () =>
        generateNvidiaRecommendations({
          systemInstruction: 'sys',
          userPrompt: 'usr',
          openAiClientFactory: makeErrFactory(404),
        }),
      (err) => err.statusCode === 503 && err.code === 'AI_MODEL_UNAVAILABLE'
    );

    await assert.rejects(
      () =>
        generateNvidiaRecommendations({
          systemInstruction: 'sys',
          userPrompt: 'usr',
          openAiClientFactory: makeErrFactory(408, 'APIConnectionTimeoutError', 'Request timed out.'),
        }),
      (err) => err.statusCode === 504 && err.code === 'AI_TIMEOUT'
    );
  } finally {
    if (prevKey !== undefined) process.env.NVIDIA_API_KEY = prevKey;
    else delete process.env.NVIDIA_API_KEY;
    if (prevModel !== undefined) process.env.NVIDIA_MODEL = prevModel;
    else delete process.env.NVIDIA_MODEL;
  }
});

test('F4: Comparison queries boost named models in grounding candidates & end-to-end NVIDIA mock returns live status cleanly', async () => {
  const candidates = getGroundedCandidates('Compare Tata Nexon vs Maruti Suzuki Grand Vitara');
  const slugs = candidates.compactGroundingList.map((v) => v.slug);
  assert.ok(slugs.includes('tata-nexon'));
  assert.ok(slugs.includes('maruti-suzuki-grand-vitara'));

  const fakeSecret = 'nvapi-do-not-expose-in-status';
  const srv = await startTestServer({
    aiConfigReader: () => ({
      provider: 'nvidia',
      model: 'nvidia/nemotron-mock',
      apiKeyConfigured: true,
      modelConfigured: true,
      isConfigured: true,
      liveAvailable: true,
      apiKey: fakeSecret,
    }),
    aiGenerator: async ({ eligibleCompactVehicles }) => ({
      reply: `Comparing ${eligibleCompactVehicles.slice(0, 2).map((v) => v.name).join(' and ')} from AutoVerse catalog.`,
      clarifyingQuestion: null,
      recommendations: [
        { slug: 'tata-nexon', categoryLabel: 'Best budget fit', reason: 'Strong value compact SUV.' },
        { slug: 'maruti-suzuki-grand-vitara', categoryLabel: 'Best family fit', reason: 'Refined hybrid SUV.' },
      ],
    }),
  });

  try {
    const statusRes = await fetch(`${srv.baseUrl}/api/advisor/status`);
    assert.equal(statusRes.status, 200);
    const statusBody = await statusRes.text();
    assert.equal(statusBody.includes(fakeSecret), false);
    const statusJson = JSON.parse(statusBody);
    assert.equal(statusJson.provider, 'nvidia');
    assert.equal(statusJson.model, 'nvidia/nemotron-mock');
    assert.equal(statusJson.apiKeyConfigured, true);
    assert.equal(statusJson.liveAvailable, true);
    assert.equal(statusJson.mode, 'live');

    const chatRes = await fetch(`${srv.baseUrl}/api/advisor/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Compare Tata Nexon vs Maruti Suzuki Grand Vitara' }),
    });
    assert.equal(chatRes.status, 200);
    const chatJson = await chatRes.json();
    assert.equal(chatJson.mode, 'live');
    assert.equal(chatJson.isDemoFallback, false);
    assert.equal(chatJson.recommendations.length, 2);
  } finally {
    await srv.close();
  }
});

test('F5: generateAiRecommendations dispatches to NVIDIA provider when configured', async () => {
  const prevKey = process.env.NVIDIA_API_KEY;
  const prevModel = process.env.NVIDIA_MODEL;
  process.env.NVIDIA_API_KEY = 'nvapi-dummy';
  process.env.NVIDIA_MODEL = 'nvidia/test-model';

  try {
    const res = await generateAiRecommendations({
      message: 'Suggest a bike under 3 lakh',
      eligibleCompactVehicles: [],
      openAiClientFactory: () => ({
        chat: {
          completions: {
            create: async () => ({
              choices: [
                {
                  message: {
                    content: JSON.stringify({
                      reply: 'Grounded bike response',
                      clarifyingQuestion: null,
                      recommendations: [],
                    }),
                  },
                },
              ],
            }),
          },
        },
      }),
    });
    assert.equal(res.reply, 'Grounded bike response');
  } finally {
    if (prevKey !== undefined) process.env.NVIDIA_API_KEY = prevKey;
    else delete process.env.NVIDIA_API_KEY;
    if (prevModel !== undefined) process.env.NVIDIA_MODEL = prevModel;
    else delete process.env.NVIDIA_MODEL;
  }
});

test('F6: extractNvidiaCompletionContent handles missing/empty choices, null/empty content, reasoning-only outputs, HTTP 202, and provider errors cleanly', () => {
  assert.throws(
    () => extractNvidiaCompletionContent(null),
    (err) => err.statusCode === 502 && err.code === 'AI_MALFORMED_RESPONSE'
  );
  assert.throws(
    () => extractNvidiaCompletionContent({}),
    (err) => err.statusCode === 502 && err.code === 'AI_MALFORMED_RESPONSE'
  );
  assert.throws(
    () => extractNvidiaCompletionContent({ choices: [] }),
    (err) => err.statusCode === 502 && err.code === 'AI_MALFORMED_RESPONSE'
  );
  assert.throws(
    () => extractNvidiaCompletionContent({ choices: [{}] }),
    (err) => err.statusCode === 502 && err.code === 'AI_MALFORMED_RESPONSE'
  );
  assert.throws(
    () =>
      extractNvidiaCompletionContent({
        choices: [{ finish_reason: 'length', message: { role: 'assistant', content: null, reasoning_content: 'internal step 1' } }],
      }),
    (err) => err.statusCode === 502 && err.code === 'AI_MALFORMED_RESPONSE'
  );
  assert.throws(
    () =>
      extractNvidiaCompletionContent({
        choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: '   ', reasoning: 'only reasoning' } }],
      }),
    (err) => err.statusCode === 502 && err.code === 'AI_MALFORMED_RESPONSE'
  );
  assert.throws(
    () => extractNvidiaCompletionContent({ status: 'pending' }, 202),
    (err) => err.statusCode === 503 && err.code === 'AI_PENDING'
  );
  assert.throws(
    () => extractNvidiaCompletionContent({ error: { message: 'backend failure' } }, 200),
    (err) => err.statusCode === 503 && err.code === 'AI_UNAVAILABLE'
  );

  const ok = extractNvidiaCompletionContent({
    choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: '{"reply":"ok","clarifyingQuestion":null,"recommendations":[]}', reasoning_content: 'ignored reasoning' } }],
  });
  assert.equal(ok, '{"reply":"ok","clarifyingQuestion":null,"recommendations":[]}');
});

test('F7: generateNvidiaRecommendations sends stream:false, max_tokens:2048, temperature:0.6, and chat_template_kwargs.enable_thinking:false', async () => {
  const prevKey = process.env.NVIDIA_API_KEY;
  const prevModel = process.env.NVIDIA_MODEL;
  process.env.NVIDIA_API_KEY = 'nvapi-dummy';
  process.env.NVIDIA_MODEL = 'nvidia/nemotron-3.5-lightning-30b-a3b';
  let capturedPayload = null;

  try {
    const res = await generateNvidiaRecommendations({
      systemInstruction: 'sys',
      userPrompt: 'usr',
      openAiClientFactory: () => ({
        chat: {
          completions: {
            create: async (payload) => {
              capturedPayload = payload;
              return {
                choices: [
                  {
                    finish_reason: 'stop',
                    message: {
                      role: 'assistant',
                      content: '{"reply":"Hello from AutoVerse","clarifyingQuestion":null,"recommendations":[]}',
                    },
                  },
                ],
              };
            },
          },
        },
      }),
    });
    assert.equal(res.reply, 'Hello from AutoVerse');
    assert.equal(capturedPayload.stream, false);
    assert.equal(capturedPayload.max_tokens, 2048);
    assert.equal(capturedPayload.temperature, 0.6);
    assert.deepEqual(capturedPayload.chat_template_kwargs, { enable_thinking: false });
    assert.equal(capturedPayload.model, 'nvidia/nemotron-3.5-lightning-30b-a3b');
  } finally {
    if (prevKey !== undefined) process.env.NVIDIA_API_KEY = prevKey;
    else delete process.env.NVIDIA_API_KEY;
    if (prevModel !== undefined) process.env.NVIDIA_MODEL = prevModel;
    else delete process.env.NVIDIA_MODEL;
  }
});
