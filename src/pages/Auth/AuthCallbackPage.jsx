import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AuthLoadingState, AuthShell } from '@/components/auth';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { ROUTES } from '@/constants/navigation';
import { supabase } from '@/lib/supabaseClient';
import { ensureUserProfile } from '@/services/profileService';
import {
  consumePostAuthRedirect,
  parseAuthCallbackParams,
} from '@/utils/authRedirect';

/**
 * Module-level deduplication cache prevents React StrictMode double-effects
 * from firing duplicate PKCE `exchangeCodeForSession` or `verifyOtp` requests
 * for the same callback parameters.
 */
const inFlightCallbacks = new Map();

function runDeduplicatedCallback(cacheKey, taskFn) {
  if (inFlightCallbacks.has(cacheKey)) {
    return inFlightCallbacks.get(cacheKey);
  }
  const promise = Promise.resolve()
    .then(taskFn)
    .finally(() => {
      inFlightCallbacks.delete(cacheKey);
    });
  inFlightCallbacks.set(cacheKey, promise);
  return promise;
}

function resolvePostCallbackDestination(parsed) {
  if (parsed.type === 'recovery' || parsed.type === 'invite') {
    return ROUTES.RESET_PASSWORD;
  }
  if (parsed.type === 'email_change') {
    return ROUTES.PROFILE;
  }
  return parsed.nextPath || consumePostAuthRedirect(ROUTES.HOME);
}

export function AuthCallbackPage() {
  useDocumentTitle('Verifying Account', {
    description: 'Completing AutoVerse email confirmation and session verification.',
    noindex: true,
    canonicalPath: ROUTES.AUTH_CALLBACK,
  });

  const location = useLocation();
  const navigate = useNavigate();
  const { isConfigured, refreshSession } = useAuth();

  const parsed = useMemo(
    () =>
      parseAuthCallbackParams({
        search: location.search,
        hash: location.hash,
      }),
    [location.search, location.hash]
  );

  const [status, setStatus] = useState('verifying'); // 'verifying' | 'verified' | 'error'
  const [errorMessage, setErrorMessage] = useState('');
  const [redirectTo, setRedirectTo] = useState(ROUTES.HOME);

  useEffect(() => {
    let active = true;
    let redirectTimer;

    async function completeVerification() {
      if (!isConfigured || !supabase) {
        if (!active) return;
        setStatus('error');
        setErrorMessage(
          'Authentication service is not configured on this environment.'
        );
        return;
      }

      if (parsed.hasAuthError) {
        if (!active) return;
        setStatus('error');
        setErrorMessage(parsed.friendlyErrorMessage);
        return;
      }

      try {
        // Await GoTrueClient initialization first (consumes implicit hash or PKCE URL once)
        const { data: initialData, error: initialError } =
          await supabase.auth.getSession();

        if (initialError) {
          throw new Error('Unable to restore verified session from link.');
        }

        let activeSession = initialData?.session ?? null;

        // Exchange PKCE code only if GoTrueClient did not already establish a session
        if (!activeSession && parsed.code) {
          const exchangeResult = await runDeduplicatedCallback(
            `code:${parsed.code}`,
            () => supabase.auth.exchangeCodeForSession(parsed.code)
          );
          if (exchangeResult?.error) {
            throw new Error(
              'This confirmation link is invalid, expired, or must be opened in the same browser used to register.'
            );
          }
          activeSession = exchangeResult?.data?.session ?? null;
        }

        // Verify token_hash OTP links when templates pass token_hash + type
        if (!activeSession && parsed.tokenHash && parsed.type) {
          const verifyResult = await runDeduplicatedCallback(
            `otp:${parsed.type}:${parsed.tokenHash}`,
            () =>
              supabase.auth.verifyOtp({
                token_hash: parsed.tokenHash,
                type: parsed.type,
              })
          );
          if (verifyResult?.error) {
            throw new Error(
              'This verification token has expired or has already been used.'
            );
          }
          activeSession = verifyResult?.data?.session ?? null;
        }

        if (!activeSession) {
          if (!active) return;
          setStatus('error');
          setErrorMessage(
            parsed.hasCallbackParams
              ? 'Verification did not return an active session. Please sign in or request a new confirmation email.'
              : 'Missing or invalid verification parameters. Please sign in or use the confirmation link from your email.'
          );
          return;
        }

        // Clean any sensitive URL tokens/codes from browser history before redirecting
        if (typeof window !== 'undefined' && window.history?.replaceState) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }

        await refreshSession();
        if (activeSession?.user) {
          await ensureUserProfile(activeSession.user).catch(() => {});
        }
        const target = resolvePostCallbackDestination(parsed);

        if (!active) return;
        setRedirectTo(target);
        setStatus('verified');

        redirectTimer = window.setTimeout(() => {
          navigate(target, { replace: true });
        }, 700);
      } catch (err) {
        if (!active) return;
        setStatus('error');
        setErrorMessage(
          err?.message ||
            'Unable to verify your email link. Please request a fresh confirmation email.'
        );
      }
    }

    completeVerification();

    return () => {
      active = false;
      if (redirectTimer) {
        window.clearTimeout(redirectTimer);
      }
    };
  }, [isConfigured, navigate, parsed, refreshSession]);

  return (
    <AuthShell
      eyebrow="Email Verification"
      headline="COMPLETING YOUR ACCESS."
      description="Confirming your AutoVerse account credentials securely so your saved vehicles, comparisons, and advisor profile stay in sync across devices."
      image="/images/car-electric-gt.jpg"
      imageAlt="Electric grand tourer studio profile illuminated against a dark backdrop"
      formBadge="Verification Callback"
      formTitle={
        status === 'verified'
          ? 'Email confirmed'
          : status === 'error'
            ? 'Verification issue'
            : 'Verifying your link'
      }
      formSubtitle={
        status === 'verified'
          ? 'Your session is active. Redirecting you into AutoVerse.'
          : status === 'error'
            ? 'We could not complete automatic verification for this link.'
            : 'Please wait a moment while we confirm your account.'
      }
    >
      {status === 'verifying' && (
        <AuthLoadingState label="Confirming verification & syncing session..." />
      )}

      {status === 'verified' && (
        <div
          role="status"
          className="space-y-4 rounded-[var(--av-radius-sm)] border border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.09)] p-4 text-xs text-[#6ee7b7]"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-medium text-sm">Your AutoVerse account is verified</p>
              <p className="mt-1 opacity-90">
                Taking you to {redirectTo === ROUTES.HOME ? 'the homepage' : redirectTo}...
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="primary"
            className="w-full h-10"
            onClick={() => navigate(redirectTo, { replace: true })}
          >
            Continue now
          </Button>
        </div>
      )}

      {status === 'error' && (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[var(--av-radius-sm)] border border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] p-4 text-xs text-[#fecaca]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p>{errorMessage}</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <Link to={ROUTES.LOGIN} className="flex-1">
              <Button variant="primary" className="w-full h-10">
                Go to Sign In
              </Button>
            </Link>
            <Link to={ROUTES.REGISTER} className="flex-1">
              <Button variant="secondary" className="w-full h-10">
                Create Account
              </Button>
            </Link>
          </div>

          <p className="text-center text-xs text-[var(--av-text-muted)]">
            <Link to={ROUTES.HOME} className="text-[var(--av-accent-ice)] hover:underline">
              Return to homepage
            </Link>
          </p>
        </div>
      )}
    </AuthShell>
  );
}

export default AuthCallbackPage;
