export const AV_EASING = [0.22, 1, 0.36, 1];

export const AV_DEFAULT_DURATION = 0.36;
export const AV_REDUCED_TRANSITION = { duration: 0.01 };

export const AV_VIEWPORT = {
  once: true,
  amount: 0.16,
};

export function clampDuration(value, fallback = AV_DEFAULT_DURATION) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.min(2.5, num);
}

export function clampDelay(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(2, num);
}

/**
 * Checks whether the current viewport is compact (mobile-sized) so slide
 * offsets remain restrained on smaller screens.
 */
export function isCompactViewport() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(max-width: 767px)').matches;
}

export function createTransition({
  duration = AV_DEFAULT_DURATION,
  delay = 0,
  ease = AV_EASING,
  reduced = false,
} = {}) {
  if (reduced) {
    return AV_REDUCED_TRANSITION;
  }
  return {
    duration: clampDuration(duration),
    delay: clampDelay(delay),
    ease,
  };
}

export function createStaggerTransition({
  staggerChildren = 0.07,
  delayChildren = 0.04,
  reduced = false,
} = {}) {
  if (reduced) {
    return { staggerChildren: 0, delayChildren: 0 };
  }
  return {
    staggerChildren: Math.max(0, Math.min(0.4, Number(staggerChildren) || 0.07)),
    delayChildren: clampDelay(delayChildren),
  };
}

export function createSpringTransition({
  stiffness = 320,
  damping = 30,
  mass = 0.9,
  reduced = false,
} = {}) {
  if (reduced) {
    return AV_REDUCED_TRANSITION;
  }
  return {
    type: 'spring',
    stiffness,
    damping,
    mass,
  };
}
