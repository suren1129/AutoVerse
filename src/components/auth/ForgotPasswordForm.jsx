import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { isValidEmail } from '@/utils/authRedirect';

/**
 * Reusable password-reset email request form supporting both /forgot-password
 * route links and AuthModal navigation.
 */
export function ForgotPasswordForm({ onBackToLogin, loginTo = null }) {
  const { requestPasswordReset, isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sentEmail, setSentEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSentEmail('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
      setError('Please enter a valid account email address.');
      return;
    }

    setSubmitting(true);
    const res = await requestPasswordReset(trimmedEmail);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Unable to send password reset email.');
      return;
    }

    setSentEmail(trimmedEmail);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <p className="text-xs sm:text-sm text-[var(--av-text-secondary)] leading-relaxed">
        Enter the email address associated with your AutoVerse account and we will
        send a secure password recovery link.
      </p>

      <div>
        <label
          htmlFor="reset-email"
          className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5"
        >
          Email Address
        </label>
        <input
          id="reset-email"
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

      {error && (
        <p
          role="alert"
          className="rounded-[var(--av-radius-xs)] border border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] px-3 py-2 text-xs text-[#fecaca]"
        >
          {error}
        </p>
      )}

      {sentEmail && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-[var(--av-radius-xs)] border border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.09)] px-3 py-2.5 text-xs text-[#6ee7b7]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            Recovery link dispatched if an account exists for{' '}
            <strong>{sentEmail}</strong>. Check your inbox and spam folder.
          </p>
        </div>
      )}

      <Button
        type="submit"
        disabled={submitting || !isConfigured}
        variant="primary"
        className="w-full h-11"
      >
        <Mail className="h-4 w-4" aria-hidden="true" />
        <span>{submitting ? 'Sending Reset Link...' : 'Send Reset Link'}</span>
      </Button>

      <p className="text-center text-xs pt-1">
        {loginTo ? (
          <Link
            to={loginTo}
            className="text-[var(--av-accent-ice)] font-medium hover:underline"
          >
            Back to Sign In
          </Link>
        ) : (
          <button
            type="button"
            onClick={onBackToLogin}
            className="text-[var(--av-accent-ice)] font-medium hover:underline cursor-pointer"
          >
            Back to Sign In
          </button>
        )}
      </p>
    </form>
  );
}
