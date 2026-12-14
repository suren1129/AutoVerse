import { m } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { useAudio } from '@/hooks/useAudio';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { AV_EASING } from '@/lib/motion/transitions';
import { cn } from '@/utils/cn';

export function AdvisorPromptChips({
  title,
  prompts = [],
  onSelect,
  disabled = false,
  className,
}) {
  const { playSound } = useAudio();
  const prefersReducedMotion = useReducedMotion();
  if (prompts.length === 0) return null;

  return (
    <div className={cn('space-y-2.5', className)}>
      {title && (
        <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
          <Sparkles className="h-3 w-3 text-[var(--av-accent-blue-bright)]" aria-hidden="true" />
          <span>{title}</span>
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {prompts.map((prompt, index) => (
          <m.button
            key={prompt}
            type="button"
            disabled={disabled}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.24,
              delay: prefersReducedMotion ? 0 : Math.min(index * 0.035, 0.18),
              ease: AV_EASING,
            }}
            onClick={() => {
              playSound('uiClick');
              onSelect(prompt);
            }}
            className="text-left px-3 py-2 rounded-[var(--av-radius-sm)] border border-[var(--av-border-default)] bg-[var(--av-bg-primary)] text-xs text-[var(--av-text-secondary)] hover:border-red-500/45 hover:text-[var(--av-text-primary)] hover:bg-[var(--av-bg-elevated)] hover:-translate-y-0.5 transition-all disabled:opacity-45 cursor-pointer"
          >
            {prompt}
          </m.button>
        ))}
      </div>
    </div>
  );
}
