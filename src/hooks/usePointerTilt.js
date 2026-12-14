import { useCallback, useEffect, useState } from 'react';
import { useMotionValue, useSpring, useTransform } from 'motion/react';
import { useMotionPreferences } from '@/hooks/useReducedMotion';

/**
 * Desktop-only GPU 3D tilt + spotlight CSS variable updater.
 * Automatically disabled on touch devices (`pointer: coarse`) and when
 * `prefers-reduced-motion` is active; produces zero React state updates on move.
 */
export function usePointerTilt({ maxTilt = 4.5 } = {}) {
  const { prefersReducedMotion, isCompactViewport } = useMotionPreferences();
  const [hasFinePointer, setHasFinePointer] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setHasFinePointer(mq.matches);
    sync();

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', sync);
      return () => mq.removeEventListener('change', sync);
    }
    mq.addListener?.(sync);
    return () => mq.removeListener?.(sync);
  }, []);

  const enabled = !prefersReducedMotion && !isCompactViewport && hasFinePointer;

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const smoothX = useSpring(rawX, { stiffness: 260, damping: 24, mass: 0.6 });
  const smoothY = useSpring(rawY, { stiffness: 260, damping: 24, mass: 0.6 });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [maxTilt, -maxTilt]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-maxTilt, maxTilt]);

  const handlePointerMove = useCallback(
    (e) => {
      if (!enabled) return;
      const target = e.currentTarget;
      const rect = target.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const relX = (e.clientX - rect.left) / rect.width;
      const relY = (e.clientY - rect.top) / rect.height;

      rawX.set(Math.max(-0.5, Math.min(0.5, relX - 0.5)));
      rawY.set(Math.max(-0.5, Math.min(0.5, relY - 0.5)));
      target.style.setProperty('--av-spot-x', `${Math.round(relX * 100)}%`);
      target.style.setProperty('--av-spot-y', `${Math.round(relY * 100)}%`);
    },
    [enabled, rawX, rawY]
  );

  const handlePointerLeave = useCallback(
    (e) => {
      rawX.set(0);
      rawY.set(0);
      if (e?.currentTarget?.style) {
        e.currentTarget.style.setProperty('--av-spot-x', '50%');
        e.currentTarget.style.setProperty('--av-spot-y', '50%');
      }
    },
    [rawX, rawY]
  );

  return {
    enabled,
    tiltStyle: enabled
      ? {
          rotateX,
          rotateY,
          transformPerspective: 920,
        }
      : undefined,
    handlers: enabled
      ? {
          onPointerMove: handlePointerMove,
          onPointerLeave: handlePointerLeave,
        }
      : {},
  };
}
