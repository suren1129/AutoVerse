/**
 * Lightweight in-memory sliding-window rate limiter per client IP.
 */
export function createRateLimiter({
  windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000,
  maxRequests = Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 25,
} = {}) {
  const hits = new Map();

  return function rateLimiter(req, res, next) {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const cutoff = now - windowMs;

    const existing = hits.get(key) ?? [];
    const recent = existing.filter((timestamp) => timestamp > cutoff);

    if (recent.length >= maxRequests) {
      const oldest = recent[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      res.set('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: `Too many advisor requests. Please wait ${retryAfterSec} seconds before trying again.`,
          retryAfterSeconds: retryAfterSec,
        },
      });
    }

    recent.push(now);
    hits.set(key, recent);

    if (hits.size > 5000) {
      for (const [ip, timestamps] of hits.entries()) {
        if (!timestamps.some((t) => t > cutoff)) {
          hits.delete(ip);
        }
      }
    }

    return next();
  };
}
