import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, RefreshCw, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { evaluatePasswordStrength, isValidEmail } from '@/utils/authRedirect';
import { cn } from '@/utils/cn';

const STRENGTH_BAR_COLORS = [
  'bg-white/10',
  'bg-rose-500',
  'bg-amber-400',
  'bg-[var(--av-accent-blue-bright)]',
  'bg-emerald-400',
];

/**
 * Reusable registration form backed by Supabase Auth signup & profile trigger.
 * Supports password visibility controls, live strength indicator, duplicate checks,
 * email verification notice, and resend verification helper.
 */
export function RegisterForm({
  onSuccess,
  onSwitchToLogin,
  loginTo = null,
  redirectPath = null,
}) {
  const {
    signUpWithEmail,
    resendVerificationEmail,
    isConfigured,
  } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [verificationEmail, setVerificationEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(
    () => evaluatePasswordStrength(password),
    [password]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setVerificationEmail('');
    setResendMessage('');

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();

    if (cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!cleanEmail || !isValidEmail(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const res = await signUpWithEmail({
      email: cleanEmail,
      password,
      fullName: cleanName,
      redirectPath,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Unable to create account.');
      return;
    }

    if (res.needsEmailVerification) {
      setVerificationEmail(cleanEmail);
      return;
    }

    if (onSuccess) onSuccess(res);
  };

  const handleResend = async () => {
    if (!verificationEmail || resending) return;
    setResending(true);
    setResendMessage('');
    const res = await resendVerificationEmail(verificationEmail);
    setResending(false);
    setResendMessage(
      res.ok
        ? 'A fresh verification email has been sent.'
        : res.error || 'Unable to resend confirmation email.'
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label
          htmlFor="register-name"
          className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5"
        >
          Full Name
        </label>
        <input
          id="register-name"
          type="text"
          autoComplete="name"
          required
          disabled={submitting}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Aarav Sharma"
          className="h-11 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3.5 text-sm text-[var(--av-text-primary)] placeholder:text-[var(--av-text-muted)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none disabled:opacity-60"
        />
      </div>

      <div>
        <label
          htmlFor="register-email"
          className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5"
        >
          Email Address
        </label>
        <input
          id="register-email"
          type="email"
          autoComplete="email"
          required
          disabled={submitting}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="h-11 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3.5 text-sm text-[var(--av-text-primary)] placeholder:text-[var(--av-text-muted)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none disabled:opacity-60"
        />
      </div>

      <div className="space-y-3">
        <div>
          <label
            htmlFor="register-password"
            className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={8}
              disabled={submitting}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="h-11 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] pl-3.5 pr-11 text-sm text-[var(--av-text-primary)] placeholder:text-[var(--av-text-muted)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-xs)] text-[var(--av-text-muted)] hover:text-[var(--av-text-primary)] hover:bg-white/[0.05] cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {password && (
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
            htmlFor="register-confirm"
            className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5"
          >
            Confirm Password
          </label>
          <div className="relative">
            <input
              id="register-confirm"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              required
              disabled={submitting}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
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
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-[var(--av-radius-xs)] border border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] px-3 py-2 text-xs text-[#fecaca]"
        >
          {error}
        </p>
      )}

      {verificationEmail && (
        <div
          role="status"
          className="rounded-[var(--av-radius-xs)] border border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.09)] px-3.5 py-3 text-xs text-[#6ee7b7] space-y-2"
        >
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              Account created. Check <strong>{verificationEmail}</strong> for your
              confirmation link before signing in.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pl-6">
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#a7f3d0] hover:underline cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={cn('h-3 w-3', resending && 'animate-spin')}
                aria-hidden="true"
              />
              <span>{resending ? 'Sending...' : 'Resend confirmation'}</span>
            </button>
            {resendMessage && (
              <span className="text-[11px] text-[#d1fae5]">{resendMessage}</span>
            )}
          </div>
        </div>
      )}

      <Button
        type="submit"
        disabled={submitting || !isConfigured}
        variant="primary"
        className="w-full h-11"
      >
        <UserPlus className="h-4 w-4" aria-hidden="true" />
        <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
      </Button>

      <p className="text-center text-xs text-[var(--av-text-secondary)] pt-1">
        Already have an account?{' '}
        {loginTo ? (
          <Link
            to={loginTo}
            className="text-[var(--av-accent-ice)] font-medium hover:underline"
          >
            Sign in
          </Link>
        ) : (
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-[var(--av-accent-ice)] font-medium hover:underline cursor-pointer"
          >
            Sign in
          </button>
        )}
      </p>
    </form>
  );
}
