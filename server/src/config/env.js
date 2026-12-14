import { validateServerSupabaseConfig } from './supabaseAdmin.js';

const DEFAULT_DEV_ORIGINS = 'http://localhost:5173,http://localhost:5174';

/**
 * Parses and normalizes allowed CORS origins from CLIENT_ORIGIN.
 * Strips trailing slashes and rejects malformed non-HTTP(S) origin strings.
 */
export function parseAllowedOrigins(rawOriginString) {
  const source =
    typeof rawOriginString === 'string' && rawOriginString.trim()
      ? rawOriginString
      : DEFAULT_DEV_ORIGINS;

  const valid = [];
  const invalid = [];

  source
    .split(',')
    .map((entry) => entry.trim().replace(/\/+$/, ''))
    .filter(Boolean)
    .forEach((origin) => {
      try {
        const parsed = new URL(origin);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          if (!valid.includes(parsed.origin)) {
            valid.push(parsed.origin);
          }
        } else {
          invalid.push(origin);
        }
      } catch {
        invalid.push(origin);
      }
    });

  return { valid, invalid };
}

/**
 * Validates backend startup environment variables without ever printing or
 * returning secret values.
 */
export function validateServerEnvironment() {
  const isProduction = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT || 5001);
  const timeoutMs = Number(process.env.REQUEST_TIMEOUT_MS || 20000);
  const rateWindowMs = Number(process.env.RATE_LIMIT_WINDOW_MS || 60000);
  const rateMaxRequests = Number(process.env.RATE_LIMIT_MAX_REQUESTS || 25);

  const errors = [];
  const warnings = [];

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    errors.push('PORT must be a valid integer between 1 and 65535.');
  }
  if (!Number.isFinite(timeoutMs) || timeoutMs < 1000) {
    warnings.push('REQUEST_TIMEOUT_MS is below 1000ms or invalid; defaulting safely.');
  }
  if (!Number.isFinite(rateWindowMs) || rateWindowMs < 1000) {
    warnings.push('RATE_LIMIT_WINDOW_MS is invalid; verify rate limiting settings.');
  }
  if (!Number.isFinite(rateMaxRequests) || rateMaxRequests < 1) {
    warnings.push('RATE_LIMIT_MAX_REQUESTS is invalid; verify rate limiting settings.');
  }

  const supabaseStatus = validateServerSupabaseConfig();
  if (!supabaseStatus.isConfigured) {
    warnings.push(
      `Supabase admin catalog grounding not fully configured (missing: ${
        supabaseStatus.missingKeys.join(', ') || 'none'
      }). Advisor will fall back to local catalog if DB is unreachable.`
    );
  }
  if (supabaseStatus.errors.length > 0) {
    errors.push(...supabaseStatus.errors);
  }

  const aiProvider = (process.env.AI_PROVIDER?.trim() || 'nvidia').toLowerCase();
  const nvidiaKeyConfigured = Boolean(process.env.NVIDIA_API_KEY?.trim());
  const nvidiaModel = process.env.NVIDIA_MODEL?.trim() || '';
  const nvidiaBaseUrl =
    process.env.NVIDIA_BASE_URL?.trim() || 'https://integrate.api.nvidia.com/v1';

  try {
    const parsedAiUrl = new URL(nvidiaBaseUrl);
    if (parsedAiUrl.protocol !== 'https:' && parsedAiUrl.protocol !== 'http:') {
      errors.push('NVIDIA_BASE_URL must use http or https protocol.');
    }
  } catch {
    errors.push('NVIDIA_BASE_URL is not a valid URL.');
  }

  if (!nvidiaKeyConfigured || !nvidiaModel) {
    warnings.push(
      'NVIDIA_API_KEY or NVIDIA_MODEL is unset; AI Advisor will operate in deterministic demo fallback mode.'
    );
  }

  const resendConfigured = Boolean(process.env.RESEND_API_KEY?.trim());

  const { valid: allowedOrigins, invalid: invalidOrigins } = parseAllowedOrigins(
    process.env.CLIENT_ORIGIN
  );
  if (invalidOrigins.length > 0) {
    warnings.push(
      `Ignored ${invalidOrigins.length} malformed CLIENT_ORIGIN entr${
        invalidOrigins.length === 1 ? 'y' : 'ies'
      }.`
    );
  }

  if (isProduction) {
    if (!process.env.CLIENT_ORIGIN?.trim()) {
      warnings.push(
        'NODE_ENV=production without CLIENT_ORIGIN set; only default localhost origins are allowed.'
      );
    } else if (
      allowedOrigins.every(
        (origin) =>
          origin.includes('localhost') || origin.includes('127.0.0.1')
      )
    ) {
      warnings.push(
        'NODE_ENV=production currently allows only localhost origins in CLIENT_ORIGIN.'
      );
    }
  }

  return {
    ok: errors.length === 0,
    isProduction,
    port: Number.isInteger(port) && port >= 1 && port <= 65535 ? port : 5001,
    supabaseConfigured: supabaseStatus.isConfigured,
    aiProvider,
    aiConfigured: nvidiaKeyConfigured && Boolean(nvidiaModel),
    aiModel: nvidiaModel || null,
    resendConfigured,
    allowedOrigins,
    errors,
    warnings,
  };
}
