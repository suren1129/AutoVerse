import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
} from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/Button';
import { AuthLoadingState, AuthShell } from '@/components/auth';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { evaluatePasswordStrength } from '@/utils/authRedirect';
import { ROUTES } from '@/constants/navigation';
import { cn } from '@/utils/cn';

const STRENGTH_BAR_COLORS = [
  'bg-white/10',
  'bg-rose-500',
  'bg-amber-400',
  'bg-[var(--av-accent-blue-bright)]',
  'bg-emerald-400',
];

function extractRecoveryUrlState(location) {
  const hashRaw = String(location.hash || '').replace(/^#/, '');
  const hashParams = new URLSearchParams(hashRaw);
  const searchParams = new URLSearchParams(location.search || '');

  const errorCode =
    hashParams.get('error_code') || searchParams.get('error_code') || '';
  const errorParam =
    hashParams.get('error') || searchParams.get('error') || '';

  const type = hashParams.get('type') || searchParams.get('type') || '';
  const hasRecoveryParams =
    type === 'recovery' ||
    type === 'invite' ||
    Boolean(hashParams.get('access_token')) ||
    Boolean(searchParams.get('code'));

  return {
    hasUrlError: Boolean(errorCode || errorParam),
    isExpired: errorCode === 'otp_expired',
    hasRecoveryParams,
    isInviteParam: type === 'invite',
  };
}

export function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    isConfigured,
    isAuthenticated,
    authLoading,
    passwordRecoveryMode,
    inviteSetupMode,
    updatePassword,
    signOut,
  } = useAuth();

  const urlState = useMemo(() => extractRecoveryUrlState(location), [location]);
  const isInviteFlow = inviteSetupMode || urlState.isInviteParam;

  useDocumentTitle(isInviteFlow ? 'Accept Invitation' : 'Reset Password', {
    description: isInviteFlow
      ? 'Set a password to activate your invited AutoVerse account.'
      : 'Set a new password for your AutoVerse account.',
    noindex: true,
    canonicalPath: ROUTES.RESET_PASSWORD,
  });

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  const strength = useMemo(
    () => evaluatePasswordStrength(newPassword),
    [newPassword]
  );

  // Redirect cleanly after password setup/reset finishes
  useEffect(() => {
    if (!completed) return undefined;
    const timer = window.setTimeout(() => {
      navigate(
        isInviteFlow ? ROUTES.CARS : `${ROUTES.LOGIN}?reset=success`,
        { replace: true }
      );
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [completed, isInviteFlow, navigate]);

  const hasValidContext =
    !urlState.hasUrlError &&
    (passwordRecoveryMode ||
      inviteSetupMode ||
      (isAuthenticated && urlState.hasRecoveryParams));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || completed) return;
    setError('');

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const res = await updatePassword(newPassword);
    if (!res.ok) {
      setSubmitting(false);
      setError(res.error || 'Unable to update password.');
      return;
    }

    if (!isInviteFlow) {
      await signOut();
    }
    setSubmitting(false);
    setNewPassword('');
    setConfirmPassword('');
    setCompleted(true);
  };

  if (authLoading) {
    return (
      <Container className="py-20 max-w-xl">
        <AuthLoadingState
          label={isInviteFlow ? 'Verifying invitation...' : 'Verifying recovery link...'}
        />
      </Container>
    );
  }

  return (
    <AuthShell
      eyebrow={isInviteFlow ? 'Invitation Access' : 'Credential Update'}
      headline={isInviteFlow ? 'ACTIVATE YOUR GARAGE.' : 'SET YOUR NEW PASSWORD.'}
      description={
        isInviteFlow
          ? 'Complete your AutoVerse invitation by choosing a secure account password.'
          : 'Choose a strong password for your AutoVerse account. Once updated, you will be redirected to sign in cleanly.'
      }
      image="/images/bike-electric-sport.jpg"
      imageAlt="Electric performance motorcycle photographed in dark charcoal studio"
      formBadge={isInviteFlow ? 'Account Activation' : 'Password Reset'}
      formTitle={isInviteFlow ? 'Set your account password' : 'Choose a new password'}
      formSubtitle="Minimum 8 characters. Avoid reusing passwords from other services."
    >
      {completed ? (
        <div className="space-y-4">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[var(--av-radius-sm)] border border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.09)] p-4 text-xs sm:text-sm text-[#6ee7b7]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              {isInviteFlow
                ? 'Account activated successfully. Redirecting you to AutoVerse...'
                : 'Password updated successfully. Redirecting you to the Sign In page...'}
            </p>
          </div>
          <Button
            to={isInviteFlow ? ROUTES.CARS : `${ROUTES.LOGIN}?reset=success`}
            variant="primary"
            className="w-full h-11"
          >
            {isInviteFlow ? 'Enter AutoVerse' : 'Continue to Sign In'}
          </Button>
        </div>
      ) : !hasValidContext ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[var(--av-radius-sm)] border border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] p-4 text-xs sm:text-sm text-[#fecaca]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-medium">
                {urlState.isExpired
                  ? 'Link Expired'
                  : 'Invalid or Missing Verification Link'}
              </p>
              <p className="mt-1 opacity-90 leading-relaxed">
                {urlState.isExpired
                  ? 'This verification link has expired or was already used. Request a fresh link to continue.'
                  : 'No active recovery or invitation session was found. Open this page from the link sent to your email or request a new reset email.'}
              </p>
            </div>
          </div>

          <Button to={ROUTES.FORGOT_PASSWORD} variant="primary" className="w-full h-11">
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span>Request New Reset Link</span>
          </Button>

          <p className="text-center text-xs pt-1">
            <Link
              to={ROUTES.LOGIN}
              className="text-[var(--av-accent-ice)] hover:underline"
            >
              Return to Sign In
            </Link>
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="reset-new-password"
              className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5"
            >
              New Password
            </label>
            <div className="relative">
              <input
                id="reset-new-password"
                type={showNew ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={8}
                disabled={submitting}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="h-11 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] pl-3.5 pr-11 text-sm text-[var(--av-text-primary)] placeholder:text-[var(--av-text-muted)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowNew((prev) => !prev)}
                aria-label={showNew ? 'Hide new password' : 'Show new password'}
                aria-pressed={showNew}
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-xs)] text-[var(--av-text-muted)] hover:text-[var(--av-text-primary)] hover:bg-white/[0.05] cursor-pointer"
              >
                {showNew ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {newPassword && (
              <div className="mt-2 space-y-1.5">
                <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4].map((step) => (
                    <span
                      key={step}
                      className={cn(
                        'h-1 rounded-full transition-colors',
                        strength.score >= step
                          ? STRENGTH_BAR_COLORS[strength.score]
                          : 'bg-white/10'
                      )}
                    />
                  ))}
                </div>
                <p className="font-mono text-[11px] text-[var(--av-text-muted)]">
                  Password strength:{' '}
                  <span className="text-[var(--av-text-secondary)]">
                    {strength.label}
                  </span>
                </p>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="reset-confirm-password"
              className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5"
            >
              Confirm New Password
            </label>
            <div className="relative">
              <input
                id="reset-confirm-password"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                required
                disabled={submitting}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="h-11 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] pl-3.5 pr-11 text-sm text-[var(--av-text-primary)] placeholder:text-[var(--av-text-muted)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={
                  showConfirm ? 'Hide confirm password' : 'Show confirm password'
                }
                aria-pressed={showConfirm}
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-xs)] text-[var(--av-text-muted)] hover:text-[var(--av-text-primary)] hover:bg-white/[0.05] cursor-pointer"
              >
                {showConfirm ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-[var(--av-radius-xs)] border border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] px-3 py-2 text-xs text-[#fecaca]"
            >
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={submitting || !isConfigured}
            variant="primary"
            className="w-full h-11"
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>
              {submitting
                ? 'Saving Password...'
                : isInviteFlow
                  ? 'Set Password & Continue'
                  : 'Update Password'}
            </span>
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export default ResetPasswordPage;
