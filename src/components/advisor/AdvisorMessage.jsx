import { m } from 'motion/react';
import { HelpCircle } from 'lucide-react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { AV_EASING } from '@/lib/motion/transitions';
import { Badge } from '@/components/ui/Badge';
import { AdvisorRecommendation } from '@/components/advisor/AdvisorRecommendation';
import { cn } from '@/utils/cn';

export function AdvisorMessage({ message }) {
  const prefersReducedMotion = useReducedMotion();
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <m.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0.01 : 0.24, ease: AV_EASING }}
        className="flex justify-end"
      >
        <div className="max-w-xl rounded-[var(--av-radius-md)] border border-[var(--av-border-accent)] bg-[var(--av-accent-blue-soft)]/50 px-4 py-3 text-sm text-[var(--av-text-primary)] leading-relaxed">
          {message.content}
        </div>
      </m.div>
    );
  }

  return (
    <m.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0.01 : 0.3, ease: AV_EASING }}
      className="space-y-2"
    >
      <div
        className={cn(
          'rounded-[var(--av-radius-md)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-elevated)]/80 p-4 sm:p-5'
        )}
      >
        <div className="flex flex-wrap items-center gap-2 mb-2.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--av-accent-ice)]">
            AutoVerse Advisor
          </span>
          {message.isDemoFallback && (
            <Badge tone="violet">Local Demo Mode</Badge>
          )}
        </div>

        <p className="whitespace-pre-line text-sm text-[var(--av-text-primary)] leading-relaxed">
          {message.content}
        </p>

        {message.clarifyingQuestion && (
          <div className="mt-3.5 flex items-start gap-2 rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] px-3.5 py-2.5 text-xs text-[var(--av-text-secondary)]">
            <HelpCircle
              className="h-4 w-4 shrink-0 text-[var(--av-accent-violet-bright)] mt-0.5"
              aria-hidden="true"
            />
            <p>{message.clarifyingQuestion}</p>
          </div>
        )}

        <AdvisorRecommendation recommendations={message.recommendations} />

        {message.disclaimer && (
          <p className="mt-4 pt-3 border-t border-[var(--av-border-subtle)] font-mono text-[10px] text-[var(--av-text-muted)] leading-relaxed">
            {message.disclaimer}
          </p>
        )}
      </div>
    </m.div>
  );
}
