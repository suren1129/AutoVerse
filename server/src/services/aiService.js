import {
  generateNvidiaRecommendations,
  getNvidiaConfig,
} from './ai/nvidiaProvider.js';

const SYSTEM_INSTRUCTION = `You are the AutoVerse AI Automotive Advisor for the Indian market.
Strict grounding rules:
1. You may ONLY recommend vehicles from the ELIGIBLE_VEHICLES JSON list supplied in the prompt. Use their exact "slug" values.
2. NEVER invent vehicle names, variants, prices, engine specs, mileage figures, electric range, safety ratings, or dealer availability.
3. If a field says "Not specified in the available AutoVerse dataset.", state that clearly if relevant—never guess or fill in missing figures.
4. Do NOT claim any model is "best in India" or "#1". Use transparent language like "Strong match for your stated budget" or "Matches your preference for electric vehicles".
5. Be transparent that AutoVerse's dataset contains sample demonstration records and does not cover every vehicle sold in India.
6. When the user asks to compare vehicles, compare the relevant candidates from ELIGIBLE_VEHICLES side by side clearly using verified prices, powertrains, mileage/range, seating/displacement, and key specs, and include their exact slugs in "recommendations".
7. If ELIGIBLE_VEHICLES is empty, recommend zero vehicles ("recommendations": []) and explain calmly how the user can widen their budget or preferences.
8. If the user's request is very broad, provide a helpful brief overview and include a concise "clarifyingQuestion".

Output strictly valid JSON matching this schema (no extra prose outside JSON):
{
  "reply": "string — concise, grounded consultation or comparison summary in plain English",
  "clarifyingQuestion": "string or null — optional follow-up question when requirements are broad",
  "recommendations": [
    {
      "slug": "exact slug from ELIGIBLE_VEHICLES",
      "categoryLabel": "one of: Best budget fit, Best daily commuter fit, Best family fit, Best touring fit, Best electric fit, Best performance fit",
      "reason": "1-2 sentence explanation referencing only verified dataset attributes"
    }
  ]
}`;

const PROVIDERS = {
  nvidia: {
    getConfig: getNvidiaConfig,
    generate: generateNvidiaRecommendations,
  },
};

export function getActiveAiProviderName() {
  const configured = String(process.env.AI_PROVIDER || 'nvidia')
    .trim()
    .toLowerCase();
  return PROVIDERS[configured] ? configured : 'nvidia';
}

export function getAiConfig() {
  const providerName = getActiveAiProviderName();
  const provider = PROVIDERS[providerName];
  const cfg = provider.getConfig();
  return {
    ...cfg,
    provider: providerName,
    liveAvailable: Boolean(cfg.isConfigured),
  };
}

export function buildGroundedAdvisorPrompt({
  message,
  history = [],
  preferences = {},
  eligibleCompactVehicles = [],
}) {
  const historyBlock =
    history.length > 0
      ? `CONVERSATION_HISTORY:\n${history
          .map((h) => `${h.role.toUpperCase()}: ${h.content}`)
          .join('\n')}\n\n`
      : '';

  return `${historyBlock}USER_PREFERENCES:
${JSON.stringify(preferences)}

CURRENT_USER_REQUEST:
${message}

ELIGIBLE_VEHICLES (Choose up to 3 exact slugs from this list only; return [] if empty):
${JSON.stringify(eligibleCompactVehicles)}`;
}

/**
 * Provider-independent AI recommendation dispatcher.
 * Defaults to NVIDIA Nemotron via OpenAI-compatible SDK (`AI_PROVIDER=nvidia`).
 */
export async function generateAiRecommendations({
  message,
  history = [],
  preferences = {},
  eligibleCompactVehicles = [],
  openAiClientFactory = null,
}) {
  const providerName = getActiveAiProviderName();
  const provider = PROVIDERS[providerName];
  const userPrompt = buildGroundedAdvisorPrompt({
    message,
    history,
    preferences,
    eligibleCompactVehicles,
  });

  return provider.generate({
    systemInstruction: SYSTEM_INSTRUCTION,
    userPrompt,
    openAiClientFactory,
  });
}
