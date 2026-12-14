import { Router } from 'express';
import { getSupabaseAdminClient } from '../config/supabaseAdmin.js';
import { createRateLimiter } from '../middleware/rateLimiter.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createPublicRouter({ supabaseClientOverride = null } = {}) {
  const router = Router();
  const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 30 });

  async function handleUnsubscribe(req, res, next) {
    try {
      const token = String(
        req.body?.token || req.query?.token || ''
      ).trim();

      if (!UUID_PATTERN.test(token)) {
        return res.status(400).json({
          error: {
            code: 'INVALID_UNSUBSCRIBE_TOKEN',
            message: 'A valid unsubscribe token is required.',
          },
        });
      }

      const supabase = supabaseClientOverride || getSupabaseAdminClient();
      if (!supabase) {
        return res.status(503).json({
          error: {
            code: 'SERVICE_UNAVAILABLE',
            message: 'Unable to process unsubscribe request right now.',
          },
        });
      }

      const { data: row, error: lookupErr } = await supabase
        .from('user_preferences')
        .select('id, marketing_opt_in, unsubscribed_at')
        .eq('unsubscribe_token', token)
        .maybeSingle();

      if (lookupErr) throw new Error(lookupErr.message);

      if (!row) {
        return res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: 'Unsubscribe link is invalid or no longer active.',
          },
        });
      }

      if (row.marketing_opt_in || !row.unsubscribed_at) {
        const { error: updateErr } = await supabase
          .from('user_preferences')
          .update({
            marketing_opt_in: false,
            unsubscribed_at: new Date().toISOString(),
          })
          .eq('id', row.id);

        if (updateErr) throw new Error(updateErr.message);
      }

      return res.json({
        unsubscribed: true,
        message: 'You have been unsubscribed from AutoVerse marketing communications.',
      });
    } catch (err) {
      return next(err);
    }
  }

  router.get('/unsubscribe', limiter, handleUnsubscribe);
  router.post('/unsubscribe', limiter, handleUnsubscribe);

  return router;
}
