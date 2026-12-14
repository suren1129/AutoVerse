const SAFE_SERVER_ERROR_MESSAGES = {
  AI_NOT_CONFIGURED:
    'AI recommendation service is not configured on the server.',
  AI_UNAVAILABLE:
    'AI recommendation service is temporarily unavailable. Please retry shortly.',
  AI_TIMEOUT: 'AI recommendation request timed out. Please try again.',
  AI_AUTH_ERROR:
    'AI provider authentication failed. Please verify server configuration.',
  AI_RATE_LIMITED:
    'AI provider rate limit reached. Please try again in a moment.',
  AI_MODEL_UNAVAILABLE:
    'Configured AI model is currently unavailable on the provider.',
  AI_MALFORMED_RESPONSE:
    'AI provider returned an unexpected response format. Please try again.',
  AI_PENDING:
    'AI provider response is still processing (HTTP 202). Please retry shortly.',
  INTERNAL_ERROR:
    'An unexpected server error occurred. Please try again later.',
};

/**
 * Central Express error handler.
 * Never exposes stack traces, upstream exception strings on 5xx, environment
 * variables, or API credentials.
 */
export function errorHandler(err, _req, res, _next) {
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request payload exceeds the maximum allowed size.',
      },
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON in request body.',
      },
    });
  }

  const statusCode =
    Number.isInteger(err?.statusCode) && err.statusCode >= 400 && err.statusCode < 600
      ? err.statusCode
      : 500;

  const code =
    typeof err?.code === 'string' && err.code.trim()
      ? err.code.trim()
      : statusCode >= 500
        ? 'INTERNAL_ERROR'
        : 'REQUEST_ERROR';

  // Never reflect raw err.message on 5xx responses to guarantee secrets/URLs cannot leak
  const message =
    statusCode >= 500
      ? SAFE_SERVER_ERROR_MESSAGES[code] ||
        SAFE_SERVER_ERROR_MESSAGES.INTERNAL_ERROR
      : err?.message || 'Unable to process advisor request.';

  return res.status(statusCode).json({
    error: {
      code,
      message,
    },
  });
}
