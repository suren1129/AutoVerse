import express from 'express';
import cors from 'cors';
import { createAdvisorRouter } from './routes/advisorRoutes.js';
import { createAdminRouter } from './routes/adminRoutes.js';
import { createPublicRouter } from './routes/publicRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { parseAllowedOrigins } from './config/env.js';

export function createApp({
  aiGenerator,
  aiConfigReader,
  supabaseClientOverride,
  rateLimitOptions,
  allowedOriginsOverride,
  emailSender,
} = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', process.env.TRUST_PROXY === 'false' ? false : 1);

  const { valid: envOrigins } = parseAllowedOrigins(process.env.CLIENT_ORIGIN);
  const allowedOrigins = Array.isArray(allowedOriginsOverride)
    ? allowedOriginsOverride
    : envOrigins;

  // Baseline HTTP security headers for API responses
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=()'
    );
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          return callback(null, true);
        }
        const normalized = origin.trim().replace(/\/+$/, '');
        if (allowedOrigins.includes(normalized)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-File-Name',
        'X-Upload-Folder',
      ],
      maxAge: 600,
    })
  );

  // Skip JSON body parser on binary image upload route so express.raw('5mb') handles it cleanly
  const jsonParser = express.json({ limit: '64kb' });
  app.use((req, res, next) => {
    if (req.path === '/api/admin/uploads/vehicle-image' && req.method === 'POST') {
      return next();
    }
    return jsonParser(req, res, next);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'autoverse-advisor-api' });
  });

  app.use(
    '/api/advisor',
    createAdvisorRouter({
      aiGenerator,
      aiConfigReader,
      supabaseClientOverride,
      rateLimitOptions,
    })
  );

  app.use(
    '/api/admin',
    createAdminRouter({
      supabaseClientOverride,
      emailSender,
      rateLimitOptions,
    })
  );

  app.use(
    '/api/public',
    createPublicRouter({
      supabaseClientOverride,
    })
  );

  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Requested API endpoint does not exist.',
      },
    });
  });

  app.use(errorHandler);

  return app;
}
