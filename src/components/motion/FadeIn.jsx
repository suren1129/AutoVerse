import { useMemo } from 'react';
import { m } from 'motion/react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { createFadeVariants } from '@/lib/motion/presets';
import { AV_VIEWPORT } from '@/lib/motion/transitions';

export function FadeIn({
  children,
  delay = 0,
  duration = 0.34,
  inView = true,
  once = true,
  amount = AV_VIEWPORT.amount,
  className = '',
  as = 'div',
}) {
  const prefersReducedMotion = useReducedMotion();
  const variants = useMemo(
    () =>
      createFadeVariants({
        delay,
        duration,
        reduced: prefersReducedMotion,
      }),
    [delay, duration, prefersReducedMotion]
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
