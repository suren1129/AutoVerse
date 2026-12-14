import { Router } from 'express';
import { createAdvisorController } from '../controllers/advisorController.js';
import { createRateLimiter } from '../middleware/rateLimiter.js';

export function createAdvisorRouter({
  aiGenerator,
  aiConfigReader,
  supabaseClientOverride,
  rateLimitOptions,
} = {}) {
  const router = Router();
  const controller = createAdvisorController({
    aiGenerator,
    aiConfigReader,
    supabaseClientOverride,
  });
  const chatLimiter = createRateLimiter(rateLimitOptions);

  router.get('/status', controller.getStatus);
  router.post('/chat', chatLimiter, controller.handleChat);

  return router;
}
