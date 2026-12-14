import { useMemo } from 'react';
import { m } from 'motion/react';
import { useMotionPreferences } from '@/hooks/useReducedMotion';
import {
  createFadeVariants,
  createScaleRevealVariants,
  createSlideVariants,
  createStaggerContainerVariants,
} from '@/lib/motion/presets';
import { AV_VIEWPORT } from '@/lib/motion/transitions';

export function RevealOnScroll({
  children,
  preset = 'slideUp',
  delay = 0,
  duration = 0.4,
  distance = 20,
  once = true,
  amount = AV_VIEWPORT.amount,
  className = '',
  as = 'div',
}) {
  const { prefersReducedMotion, isCompactViewport } = useMotionPreferences();

  const variants = useMemo(() => {
    switch (preset) {
      case 'subtleFade':
        return createFadeVariants({ delay, duration, reduced: prefersReducedMotion });
      case 'slideLeft':
        return createSlideVariants({
          direction: 'left',
          distance,
          delay,
          duration,
          reduced: prefersReducedMotion,
          compact: isCompactViewport,
        });
      case 'slideRight':
        return createSlideVariants({
          direction: 'right',
          distance,
          delay,
          duration,
          reduced: prefersReducedMotion,
          compact: isCompactViewport,
        });
      case 'scaleReveal':
        return createScaleRevealVariants({
          delay,
          duration,
          reduced: prefersReducedMotion,
        });
      case 'staggerChildren':
        return createStaggerContainerVariants({
          delayChildren: delay,
          reduced: prefersReducedMotion,
        });
      case 'slideUp':
      default:
        return createSlideVariants({
          direction: 'up',
          distance,
          delay,
          duration,
          reduced: prefersReducedMotion,
          compact: isCompactViewport,
        });
    }
  }, [preset, delay, duration, distance, prefersReducedMotion, isCompactViewport]);

  const Component = m[as] || m.div;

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
