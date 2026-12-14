import { validateAdvisorRequest } from '../utils/validateAdvisorRequest.js';
import {
  buildGroundedResponse,
  getGroundedCandidatesAsync,
} from '../services/recommendationService.js';
import {
  generateAiRecommendations,
  getAiConfig,
} from '../services/aiService.js';
import { validateServerSupabaseConfig } from '../config/supabaseAdmin.js';

export function createAdvisorController({
  aiGenerator = generateAiRecommendations,
  aiConfigReader = getAiConfig,
  supabaseClientOverride = null,
} = {}) {
  function getStatus(_req, res) {
    const config = aiConfigReader();
    const supabaseStatus = validateServerSupabaseConfig();
    const isConfigured = Boolean(config.isConfigured);

    return res.json({
      status: 'ok',
      provider: config.provider || 'nvidia',
      model: config.model || null,
      apiKeyConfigured: Boolean(config.apiKeyConfigured ?? isConfigured),
      modelConfigured: Boolean(config.modelConfigured ?? Boolean(config.model)),
      liveAvailable: isConfigured,
      mode: isConfigured ? 'live' : 'demo',
      supabaseConfigured: supabaseStatus.isConfigured,
    });
  }

  async function handleChat(req, res, next) {
    try {
      const validation = validateAdvisorRequest(req.body);
      if (!validation.isValid) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: validation.errors[0],
            details: validation.errors,
          },
        });
      }

      const { message, history, preferences } = validation.data;
      const groundingResult = await getGroundedCandidatesAsync(
        message,
        history,
        preferences,
        { supabaseClientOverride }
      );
      const aiConfig = aiConfigReader();

      // Clearly labeled local demonstration fallback mode when API key or model is not configured
      if (!aiConfig.isConfigured) {
        const demoResponse = buildGroundedResponse({
          mode: 'demo',
          aiPayload: null,
          groundingResult,
        });
        return res.json(demoResponse);
      }

      // Live AI path (NVIDIA Nemotron via provider-independent aiService) with strict dataset grounding
      const aiPayload = await aiGenerator({
        message,
        history,
        preferences,
        eligibleCompactVehicles: groundingResult.compactGroundingList,
      });

      const groundedResponse = buildGroundedResponse({
        mode: 'live',
        aiPayload,
        groundingResult,
      });

      return res.json(groundedResponse);
    } catch (err) {
      return next(err);
    }
  }

  return {
    getStatus,
    handleChat,
  };
}
