import 'dotenv/config';
import { createApp } from './app.js';
import { validateServerEnvironment } from './config/env.js';

const envSummary = validateServerEnvironment();

if (!envSummary.ok) {
  console.error(
    `[AutoVerse Advisor API] Startup configuration error: ${envSummary.errors.join(' | ')}`
  );
  process.exit(1);
}

for (const warning of envSummary.warnings) {
  console.warn(`[AutoVerse Advisor API] Config notice: ${warning}`);
}

const app = createApp();

const server = app.listen(envSummary.port, () => {
  console.log(
    `[AutoVerse Advisor API] Listening on port ${envSummary.port} (env: ${
      envSummary.isProduction ? 'production' : 'development'
    }, advisor: ${
      envSummary.aiConfigured
        ? `live/${envSummary.aiProvider}/${envSummary.aiModel}`
        : 'demo'
    }, supabaseCatalog: ${envSummary.supabaseConfigured ? 'enabled' : 'local-fallback'}, allowedOrigins: ${
      envSummary.allowedOrigins.length
    })`
  );
});

function shutdown(signal) {
  console.log(`[AutoVerse Advisor API] Received ${signal}; closing server gracefully.`);
  server.close(() => {
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
