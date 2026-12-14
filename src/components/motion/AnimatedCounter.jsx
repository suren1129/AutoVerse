import { useEffect, useRef, useState } from 'react';
import { animate, useInView } from 'motion/react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * Smooth viewport-triggered numeric counter that skips motion immediately
 * when `prefers-reduced-motion` is active and cleans up animations on unmount.
 */
export function AnimatedCounter({
  value = 0,
  from = 0,
  duration = 0.85,
  delay = 0,
  once = true,
  formatValue = (n) => Math.round(n).toLocaleString('en-IN'),
  className = '',
}) {
  const numericTarget = Number(value) || 0;
  const numericStart = Number(from) || 0;
  const ref = useRef(null);
  const isInView = useInView(ref, { once, amount: 0.3 });
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(
    prefersReducedMotion ? numericTarget : numericStart
  );

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayValue(numericTarget);
      return undefined;
    }

    if (!isInView) {
      return undefined;
    }

    const controls = animate(numericStart, numericTarget, {
      duration: Math.max(0.1, Math.min(2.5, Number(duration) || 0.85)),
      delay: Math.max(0, Number(delay) || 0),
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplayValue(latest);
      },
    });

    return () => {
      controls?.stop?.();
    };
  }, [isInView, numericStart, numericTarget, duration, delay, prefersReducedMotion]);

  return (
    <span ref={ref} className={className}>
      {formatValue(displayValue)}
    </span>
  );
}
