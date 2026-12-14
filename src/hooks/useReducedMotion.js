import { useEffect, useState } from 'react';
import { useReducedMotion as useMotionReduced } from 'motion/react';

/**
 * Returns whether reduced motion is preferred via Motion's system observer
 * with safe SSR/browser fallback.
 */
export function useReducedMotion() {
  const prefers = useMotionReduced();
  return Boolean(prefers);
}

/**
 * Provides reduced-motion and compact-viewport flags for restrained animations
 * on smaller screens.
 */
export function useMotionPreferences() {
  const prefersReducedMotion = useReducedMotion();
  const [isCompactViewport, setIsCompactViewport] = useState(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return false;
    }
    return window.matchMedia('(max-width: 767px)').matches;
  });

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return undefined;
    }

    const mediaQuery = window.matchMedia('(max-width: 767px)');
    const update = () => setIsCompactViewport(mediaQuery.matches);
    update();

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', update);
      return () => mediaQuery.removeEventListener('change', update);
    }
    mediaQuery.addListener?.(update);
    return () => mediaQuery.removeListener?.(update);
  }, []);

  return {
    prefersReducedMotion,
    isCompactViewport,
    distanceScale: prefersReducedMotion ? 0 : isCompactViewport ? 0.55 : 1,
  };
}
