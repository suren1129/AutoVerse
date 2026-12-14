import { m } from 'motion/react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export function AdvisorTypingIndicator() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-start gap-3 max-w-md"
    >
      <div className="rounded-[var(--av-radius-md)] border border-[var(--av-border-accent)] bg-[var(--av-bg-elevated)] px-4 py-3 shadow-[0_0_24px_rgba(37,99,235,0.08)]">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />
          <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--av-text-secondary)]">
            Evaluating AutoVerse Catalog
          </span>
          <span className="inline-flex items-center gap-1" aria-hidden="true">
            {[0, 1, 2].map((dot) => (
              <m.span
                key={dot}
                animate={prefersReducedMotion ? undefined : { opacity: [0.3, 1, 0.3] }}
                transition={
                  prefersReducedMotion
                    ? undefined
                    : {
                        duration: 1.05,
                        repeat: Infinity,
                        delay: dot * 0.18,
                      }
                }
                className="h-1.5 w-1.5 rounded-full bg-[var(--av-accent-blue-bright)]"
              />
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}
