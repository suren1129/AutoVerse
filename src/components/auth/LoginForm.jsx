import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  Mail,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { isValidEmail } from '@/utils/authRedirect';
import { cn } from '@/utils/cn';

/**
 * Reusable sign-in form supporting both standard Password login and
 * passwordless Magic Link + 6-digit OTP verification.
 */
export function LoginForm({
  onSuccess,
  onSwitchToRegister,
  onForgotPassword,
  registerTo = null,
  forgotPasswordTo = null,
  statusNotice = '',
  redirectPath = null,
}) {
  const {
    signInWithEmail,
    signInWithMagicLink,
    verifyEmailOtp,
    isConfigured,
    getAuthPersistenceMode,
    setAuthPersistenceMode,
  } = useAuth();

  const [authMethod, setAuthMethod] = useState('password'); // 'password' | 'otp'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(
    () => getAuthPersistenceMode?.() !== 'session'
  );

  const [otpSentEmail, setOtpSentEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRememberToggle = (checked) => {
    setRememberMe(checked);
    setAuthPersistenceMode?.(checked ? 'local' : 'session');
  };

  const handleMethodSwitch = (nextMethod) => {
    setAuthMethod(nextMethod);
    setError('');
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    const res = await signInWithEmail({
      email: trimmedEmail,
      password,
      rememberMe,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Unable to sign in.');
      return;
    }

    if (onSuccess) onSuccess(res);
  };

  const handleSendMagicLink = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    const res = await signInWithMagicLink(trimmedEmail, redirectPath, rememberMe);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Unable to send sign-in link.');
      return;
    }

    setOtpSentEmail(trimmedEmail);
    setOtpCode('');
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const cleanCode = otpCode.trim();
    if (!/^\d{6,8}$/.test(cleanCode)) {
      setError('Please enter the 6-digit verification code from your email.');
      return;
    }

    setSubmitting(true);
    const res = await verifyEmailOtp({
      email: otpSentEmail || email.trim(),
      token: cleanCode,
      rememberMe,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Invalid or expired code.');
      return;
    }

    if (onSuccess) onSuccess(res);
  };

  return (
    <div className="space-y-4">
      {statusNotice && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-[var(--av-radius-xs)] border border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.09)] px-3 py-2.5 text-xs text-[#6ee7b7]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p>{statusNotice}</p>
        </div>
      )}

      {/* Auth Method Selector */}
      <div
        role="tablist"
        aria-label="Sign-in method"
        className="grid grid-cols-2 gap-1.5 rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={authMethod === 'password'}
          onClick={() => handleMethodSwitch('password')}
          className={cn(
            'h-8 rounded-[var(--av-radius-xs)] font-mono text-[11px] uppercase tracking-[0.06em] transition-colors cursor-pointer',
            authMethod === 'password'
              ? 'bg-[var(--av-accent-blue-soft)] text-[var(--av-accent-ice)] border border-[var(--av-border-accent)] font-medium'
              : 'text-[var(--av-text-muted)] hover:text-[var(--av-text-primary)]'
          )}
        >
          Password
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={authMethod === 'otp'}
          onClick={() => handleMethodSwitch('otp')}
          className={cn(
            'inline-flex items-center justify-center gap-1.5 h-8 rounded-[var(--av-radius-xs)] font-mono text-[11px] uppercase tracking-[0.06em] transition-colors cursor-pointer',
            authMethod === 'otp'
              ? 'bg-[var(--av-accent-blue-soft)] text-[var(--av-accent-ice)] border border-[var(--av-border-accent)] font-medium'
              : 'text-[var(--av-text-muted)] hover:text-[var(--av-text-primary)]'
          )}
        >
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          <span>Magic Link / OTP</span>
        </button>
      </div>

      {authMethod === 'password' ? (
        <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5"
            >
              Email Address
            </label>
            <input
              id="login-email"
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

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-[var(--av-text-primary)]"
              >
                Password
              </label>
              {forgotPasswordTo ? (
                <Link
                  to={forgotPasswordTo}
                  className="text-xs text-[var(--av-accent-ice)] hover:underline"
                >
                  Forgot password?
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={onForgotPassword}
                  className="text-xs text-[var(--av-accent-ice)] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>

            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                disabled={submitting}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] pl-3.5 pr-11 text-sm text-[var(--av-text-primary)] placeholder:text-[var(--av-text-muted)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className={cn(
                  'absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-xs)]',
                  'text-[var(--av-text-muted)] hover:text-[var(--av-text-primary)] hover:bg-white/[0.05] cursor-pointer'
                )}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-0.5">
            <label
              htmlFor="login-remember-me"
              className="inline-flex items-center gap-2.5 text-xs text-[var(--av-text-secondary)] cursor-pointer select-none"
            >
              <input
                id="login-remember-me"
                type="checkbox"
                checked={rememberMe}
                disabled={submitting}
                onChange={(e) => handleRememberToggle(e.target.checked)}
                className="h-4 w-4 rounded border border-[var(--av-border-default)] bg-[var(--av-bg-primary)] accent-[var(--av-accent-blue-bright)] cursor-pointer"
              />
              <span>Remember me on this device</span>
            </label>
            <span className="font-mono text-[10px] text-[var(--av-text-muted)]">
              {rememberMe ? 'Persistent' : 'Session only'}
            </span>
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
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
          </Button>
        </form>
      ) : (
        <div className="space-y-4">
          <form onSubmit={handleSendMagicLink} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-otp-email"
                className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="login-otp-email"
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

            {!otpSentEmail && (
              <Button
                type="submit"
                disabled={submitting || !isConfigured}
                variant="primary"
                className="w-full h-11"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>
                  {submitting ? 'Sending Link & Code...' : 'Send Sign-In Link & Code'}
                </span>
              </Button>
            )}
          </form>

          {otpSentEmail && (
            <form onSubmit={handleVerifyOtp} className="space-y-3.5" noValidate>
              <div
                role="status"
                className="flex items-start gap-2 rounded-[var(--av-radius-xs)] border border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.09)] px-3 py-2.5 text-xs text-[#6ee7b7]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  Sign-in link and 6-digit code sent to <strong>{otpSentEmail}</strong>.
                  Click the link in email or enter the code below.
                </p>
              </div>

              <div>
                <label
                  htmlFor="login-otp-code"
                  className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5"
                >
                  6-Digit One-Time Code
                </label>
                <input
                  id="login-otp-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={8}
                  disabled={submitting}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter code from email"
                  className="h-11 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3.5 font-mono text-sm tracking-[0.2em] text-[var(--av-text-primary)] placeholder:tracking-normal placeholder:font-sans placeholder:text-[var(--av-text-muted)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none disabled:opacity-60"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  type="submit"
                  disabled={submitting || !isConfigured}
                  variant="primary"
                  className="flex-1 h-11"
                >
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                  <span>{submitting ? 'Verifying...' : 'Verify Code & Sign In'}</span>
                </Button>
                <button
                  type="button"
                  onClick={handleSendMagicLink}
                  disabled={submitting}
                  className="h-11 px-3 rounded-[var(--av-radius-sm)] border border-[var(--av-border-default)] font-mono text-[11px] text-[var(--av-text-secondary)] hover:text-white cursor-pointer"
                >
                  Resend
                </button>
              </div>
            </form>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-[var(--av-radius-xs)] border border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] px-3 py-2 text-xs text-[#fecaca]"
            >
              {error}
            </p>
          )}
        </div>
      )}

      <p className="text-center text-xs text-[var(--av-text-secondary)] pt-1">
        New to AutoVerse?{' '}
        {registerTo ? (
          <Link
            to={registerTo}
            className="text-[var(--av-accent-ice)] font-medium hover:underline"
          >
            Create an account
          </Link>
        ) : (
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="text-[var(--av-accent-ice)] font-medium hover:underline cursor-pointer"
          >
            Create an account
          </button>
        )}
      </p>
    </div>
  );
}
