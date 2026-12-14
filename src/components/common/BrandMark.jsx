import { Link } from 'react-router-dom';
import { ROUTES } from '@/constants/navigation';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/utils/cn';

/**
 * AutoVerse architectural wordmark + geometric vector mark.
 * Routes to Cars Discovery when authenticated, or Home when logged out.
 */
export function BrandMark({ className, showTag = false }) {
  const { isAuthenticated } = useAuth();
  const targetRoute = isAuthenticated ? ROUTES.CARS : ROUTES.HOME;

  return (
    <Link
      to={targetRoute}
      className={cn(
        'inline-flex items-center gap-3 group focus-visible:outline-none',
        className
      )}
      aria-label={isAuthenticated ? 'AutoVerse Cars' : 'AutoVerse Home'}
    >
      <span className="relative flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-sm)] bg-[var(--av-bg-elevated)] border border-[var(--av-border-default)] group-hover:border-[var(--av-border-accent)] transition-colors">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 3.5L20 20.5H16.5L14.7 16.5H9.3L7.5 20.5H4L12 3.5ZM10.4 13.7H13.6L12 9.9L10.4 13.7Z"
            fill="currentColor"
            className="text-[var(--av-text-primary)]"
          />
          <path
            d="M7 21.5H17"
            stroke="#3b82f6"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      </span>

      <span className="flex flex-col leading-none">
        <span className="font-display text-[15px] font-semibold tracking-[0.06em] uppercase text-[var(--av-text-primary)]">
          Auto<span className="text-[var(--av-accent-blue-bright)]">Verse</span>
        </span>
        {showTag && (
          <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--av-text-muted)]">
            India · Automotive Intelligence
          </span>
        )}
      </span>
    </Link>
  );
}
