import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

/**
 * Branded "Continue with Google" OAuth button following AutoVerse dark styling.
 * Triggers Supabase OAuth on the shared client without embedding any secrets.
 */
export function GoogleAuthButton({
  onClick,
  loading = false,
  disabled = false,
  label = 'Continue with Google',
  className = '',
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading}
      className={cn(
        'inline-flex h-11 w-full items-center justify-center gap-3 rounded-[var(--av-radius-sm)]',
        'border border-[var(--av-border-default)] bg-white/[0.04] px-4 text-sm font-medium text-[var(--av-text-primary)]',
        'transition-all duration-150 hover:border-[var(--av-border-accent)] hover:bg-white/[0.08]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--av-accent-blue-bright)]',
        'disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer',
        className
      )}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin text-[var(--av-accent-ice)]" aria-hidden="true" />
      ) : (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#EA4335"
            d="M12 10.2v3.9h5.5c-.24 1.27-.96 2.35-2.04 3.07l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.07-1.42-.19-2.05H12Z"
          />
          <path
            fill="#4285F4"
            d="M12 22c2.75 0 5.06-.91 6.75-2.47l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.65 0-4.9-1.79-5.71-4.2H2.89v2.64A10 10 0 0 0 12 22Z"
          />
          <path
            fill="#FBBC05"
            d="M6.29 13.75A5.99 5.99 0 0 1 5.97 12c0-.61.11-1.2.32-1.75V7.61H2.89A10 10 0 0 0 2 12c0 1.61.39 3.14 1.09 4.39l3.2-2.64Z"
          />
          <path
            fill="#34A853"
            d="M12 6.05c1.5 0 2.84.51 3.9 1.52l2.92-2.92C17.05 2.99 14.74 2 12 2a10 10 0 0 0-9.11 5.61l3.4 2.64c.81-2.41 3.06-4.2 5.71-4.2Z"
          />
        </svg>
      )}
      <span>{loading ? 'Connecting to Google...' : label}</span>
    </button>
  );
}
