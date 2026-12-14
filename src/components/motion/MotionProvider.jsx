import { MotionConfig as FramerMotionConfig } from 'framer-motion';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { AV_EASING } from '@/lib/motion/transitions';

/**
 * Global motion foundation combining `motion/react` (`LazyMotion` + `MotionConfig`)
 * with existing `framer-motion` `reducedMotion="user"` support so legacy and new
 * motion components share user accessibility preferences consistently.
 */
export function MotionProvider({ children }) {
  const transition = { duration: 0.32, ease: AV_EASING };

  return (
    <FramerMotionConfig reducedMotion="user" transition={transition}>
      <MotionConfig reducedMotion="user" transition={transition}>
        <LazyMotion features={domAnimation}>{children}</LazyMotion>
      </MotionConfig>
    </FramerMotionConfig>
  );
}
