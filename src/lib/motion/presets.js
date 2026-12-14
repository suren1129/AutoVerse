import {
  createStaggerTransition,
  createTransition,
} from './transitions.js';

export function createFadeVariants({
  duration = 0.34,
  delay = 0,
  reduced = false,
} = {}) {
  return {
    hidden: { opacity: reduced ? 1 : 0 },
    visible: {
      opacity: 1,
      transition: createTransition({ duration, delay, reduced }),
    },
  };
}

export function createSlideVariants({
  direction = 'up',
  distance = 20,
  duration = 0.42,
  delay = 0,
  reduced = false,
  compact = false,
} = {}) {
  const effectiveDistance = reduced
    ? 0
    : compact
      ? Math.round(distance * 0.55)
      : distance;

  const axisOffset =
    direction === 'up'
      ? { x: 0, y: effectiveDistance }
      : direction === 'down'
        ? { x: 0, y: -effectiveDistance }
        : direction === 'left'
          ? { x: effectiveDistance, y: 0 }
          : { x: -effectiveDistance, y: 0 };

  return {
    hidden: {
      opacity: reduced ? 1 : 0,
      ...axisOffset,
    },
    visible: {
      opacity: 1,
      x: 0,
      y: 0,
      transition: createTransition({ duration, delay, reduced }),
    },
  };
}

export function createScaleRevealVariants({
  initialScale = 0.96,
  duration = 0.38,
  delay = 0,
  reduced = false,
} = {}) {
  return {
    hidden: {
      opacity: reduced ? 1 : 0,
      scale: reduced ? 1 : initialScale,
    },
    visible: {
      opacity: 1,
      scale: 1,
      transition: createTransition({ duration, delay, reduced }),
    },
  };
}

export function createStaggerContainerVariants({
  staggerChildren = 0.07,
  delayChildren = 0.04,
  reduced = false,
} = {}) {
  return {
    hidden: {},
    visible: {
      transition: createStaggerTransition({
        staggerChildren,
        delayChildren,
        reduced,
      }),
    },
  };
}

export const subtleFade = createFadeVariants();
export const slideUp = createSlideVariants({ direction: 'up', distance: 20 });
export const slideLeft = createSlideVariants({ direction: 'left', distance: 22 });
export const slideRight = createSlideVariants({ direction: 'right', distance: 22 });
export const scaleReveal = createScaleRevealVariants();
export const staggerChildren = createStaggerContainerVariants();

export const pageTransition = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: createTransition({ duration: 0.28 }),
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: createTransition({ duration: 0.2 }),
  },
};

export const MOTION_PRESETS = {
  subtleFade,
  slideUp,
  slideLeft,
  slideRight,
  scaleReveal,
  staggerChildren,
  pageTransition,
};
