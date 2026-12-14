import { useMemo } from 'react';
import { m } from 'motion/react';
import { useMotionPreferences } from '@/hooks/useReducedMotion';
import { createSlideVariants } from '@/lib/motion/presets';
import { AV_VIEWPORT } from '@/lib/motion/transitions';

export function SlideIn({
  children,
  direction = 'up',
  distance = 20,
  delay = 0,
  duration = 0.42,
  inView = true,
  once = true,
  amount = AV_VIEWPORT.amount,
  className = '',
  as = 'div',
}) {
  const { prefersReducedMotion, isCompactViewport } = useMotionPreferences();
  const variants = useMemo(
    () =>
      createSlideVariants({
        direction,
        distance,
        delay,
        duration,
        reduced: prefersReducedMotion,
        compact: isCompactViewport,
      }),
    [direction, distance, delay, duration, prefersReducedMotion, isCompactViewport]
  );

  const Component = m[as] || m.div;

  if (inView) {
    return (
      <Component
        variants={variants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once, amount }}
        className={className}
      >
        {children}
      </Component>
    );
  }

  return (
    <Component
      variants={variants}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </Component>
  );
}
