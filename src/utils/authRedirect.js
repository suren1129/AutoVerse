const AUTH_ROUTE_PREFIXES = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/auth/callback',
];

const POST_AUTH_REDIRECT_KEY = 'av_post_auth_redirect';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Validates that a redirect target is a safe in-app relative path, blocking
 * open redirects (`https://...`, `//evil.com`, `javascript:`, backslashes) and
 * preventing redirect loops back onto authentication pages.
 */
function hasControlChars(str) {
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

export function sanitizeRedirectPath(rawPath, fallback = '/cars') {
  const safeFallback =
    typeof fallback === 'string' && fallback.startsWith('/') ? fallback : '/cars';

  if (typeof rawPath !== 'string') return safeFallback;

  const trimmed = rawPath.trim();
  if (!trimmed || !trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return safeFallback;
  }

  if (trimmed.includes('\\') || hasControlChars(trimmed)) {
    return safeFallback;
  }

  try {
    const parsed = new URL(trimmed, 'https://autoverse.local');
    if (parsed.origin !== 'https://autoverse.local') {
      return safeFallback;
    }

    const cleanPath = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    const isAuthLoop = AUTH_ROUTE_PREFIXES.some(
      (prefix) =>
        parsed.pathname === prefix || parsed.pathname.startsWith(`${prefix}/`)
    );
    if (isAuthLoop) {
      return safeFallback;
    }

    return cleanPath;
  } catch {
    return safeFallback;
  }
}

/**
 * Extracts and sanitizes redirect target from router `location.search` (`?redirect=`)
 * or `location.state.from`.
 */
export function extractRedirectTarget(location, fallback = '/cars') {
  if (!location) return fallback;
  const searchParams = new URLSearchParams(location.search || '');
  const queryTarget = searchParams.get('redirect');
  const stateTarget =
    typeof location.state?.from === 'string'
      ? location.state.from
      : location.state?.from?.pathname
        ? `${location.state.from.pathname}${location.state.from.search || ''}`
        : '';

  return sanitizeRedirectPath(queryTarget || stateTarget, fallback);
}

export function isValidEmail(email) {
  return EMAIL_PATTERN.test(String(email || '').trim());
}

/**
 * Evaluates password strength cleanly for registration and password reset feedback.
 */
export function evaluatePasswordStrength(password = '') {
  const value = String(password || '');
  const checks = {
    minLength: value.length >= 8,
    mixedCase: /[a-z]/.test(value) && /[A-Z]/.test(value),
    hasNumber: /\d/.test(value),
    hasSymbol: /[^A-Za-z0-9]/.test(value),
  };

  if (!value) {
    return { score: 0, label: 'Enter password', checks };
  }
  if (!checks.minLength) {
    return { score: 1, label: 'Too short (min 8 chars)', checks };
  }

  let score = 1;
  if (checks.mixedCase) score += 1;
  if (checks.hasNumber) score += 1;
  if (checks.hasSymbol || value.length >= 12) score += 1;

  const labels = {
    1: 'Weak',
    2: 'Fair',
    3: 'Strong',
    4: 'Very strong',
  };

  return {
    score,
    label: labels[score] || 'Fair',
    checks,
  };
}

/**
 * Persists an in-app protected destination across email confirmation callbacks
 * without placing raw query strings onto `emailRedirectTo`.
 */
export function savePostAuthRedirect(rawPath) {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    if (typeof rawPath !== 'string' || !rawPath.trim()) {
      window.sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
      return;
    }
    const safePath = sanitizeRedirectPath(rawPath, '/');
    window.sessionStorage.setItem(POST_AUTH_REDIRECT_KEY, safePath);
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

export function clearPostAuthRedirect() {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    window.sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
  } catch {
    // Ignore restricted storage contexts
  }
}

export function consumePostAuthRedirect(fallback = '/') {
  const safeFallback = sanitizeRedirectPath(fallback, '/');
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) {
      return safeFallback;
    }
    const stored = window.sessionStorage.getItem(POST_AUTH_REDIRECT_KEY);
    window.sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
    return stored ? sanitizeRedirectPath(stored, safeFallback) : safeFallback;
  } catch {
    return safeFallback;
  }
}

function mapCallbackErrorMessage(errorCode, errorParam) {
  const codeLower = String(errorCode || '').toLowerCase();
  const errLower = String(errorParam || '').toLowerCase();

  if (codeLower === 'otp_expired' || errLower.includes('expired')) {
    return 'This verification link has expired or has already been used. Please sign in or request a new link.';
  }
  if (codeLower === 'access_denied' || errLower === 'access_denied') {
    return 'Sign-in or verification was cancelled or declined. You can try again or use email sign-in.';
  }
  return 'We could not complete authentication from this callback link. It may be invalid, cancelled, or already used.';
}

/**
 * Inspects `/auth/callback` search & hash parameters cleanly without returning
 * raw access/refresh tokens so callers never expose secrets in UI or logs.
 */
export function parseAuthCallbackParams(locationLike = {}) {
  const searchParams = new URLSearchParams(locationLike.search || '');
  const hashRaw = String(locationLike.hash || '').replace(/^#/, '');
  const hashParams = new URLSearchParams(hashRaw);

  const errorCode =
    hashParams.get('error_code') || searchParams.get('error_code') || '';
  const errorParam =
    hashParams.get('error') || searchParams.get('error') || '';
  const errorDescription =
    hashParams.get('error_description') ||
    searchParams.get('error_description') ||
    '';

  const code = searchParams.get('code') || '';
  const tokenHash = searchParams.get('token_hash') || '';
  const type = hashParams.get('type') || searchParams.get('type') || '';
  const hasImplicitSessionParams = Boolean(
    hashParams.get('access_token') || hashParams.get('refresh_token')
  );

  const rawNext = searchParams.get('next') || searchParams.get('redirect');
  const nextPath = rawNext ? sanitizeRedirectPath(rawNext, '/') : '';

  const hasAuthError = Boolean(errorCode || errorParam || errorDescription);
  const hasCallbackParams = Boolean(
    code || (tokenHash && type) || hasImplicitSessionParams
  );

  return {
    hasAuthError,
    errorCode,
    friendlyErrorMessage: hasAuthError
      ? mapCallbackErrorMessage(errorCode, errorParam)
      : '',
    code,
    tokenHash,
    type,
    hasImplicitSessionParams,
    hasCallbackParams,
    nextPath,
  };
}
