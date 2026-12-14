import { m } from 'motion/react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { cn } from '@/utils/cn';

const BAR_HEIGHTS = [0.45, 0.9, 0.65, 0.8];

/**
 * Minimal 4-bar equalizer indicator. Animates via GPU `scaleY` only when
 * music playback is active and reduced motion is not requested.
 */
export function AudioEqualizer({ active = false, className = '' }) {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = active && !prefersReducedMotion;

  return (
    <span
      aria-hidden="true"
      className={cn('inline-flex h-3.5 items-end gap-[2.5px]', className)}
    >
      {BAR_HEIGHTS.map((peak, index) => {
        if (!shouldAnimate) {
          return (
            <span
              key={index}
              className={cn(
                'w-[2.5px] rounded-full transition-colors',
                active
                  ? 'h-3 bg-red-500'
                  : 'h-1.5 bg-[var(--av-text-muted)]/60'
              )}
            />
          );
        }

        return (
          <m.span
            key={index}
            className="w-[2.5px] h-3.5 origin-bottom rounded-full bg-red-500"
            initial={{ scaleY: 0.35 }}
            animate={{
              scaleY: [0.3, peak, 0.42, Math.min(1, peak + 0.12), 0.3],
            }}
            transition={{
              duration: 0.95 + index * 0.14,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: index * 0.08,
            }}
          />
        );
      })}
    </span>
  );
}
