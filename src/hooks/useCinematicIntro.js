import { useCallback, useEffect, useRef, useState } from 'react';
import { useMotionPreferences } from '@/hooks/useReducedMotion';
import {
  INTRO_TIMELINE_DESKTOP_MS,
  INTRO_TIMELINE_MOBILE_MS,
} from '@/lib/home/cinematicAssets';
import {
  getShouldPlayIntroOnMount,
  markHomeIntroSeen,
} from '@/lib/home/introState';

/**
 * Coordinates the optional 5-scene homepage cinematic introduction:
 * - Plays once per browser session on desktop/mobile unless reduced motion is set.
 * - Supports instant skip (`Skip Intro` or `Escape`) and manual replay (`Replay Intro`).
 * - Cleans up all scheduled timers safely on unmount.
 */
export function useCinematicIntro({ disabled = false } = {}) {
  const { prefersReducedMotion, isCompactViewport } = useMotionPreferences();
  const [introActive, setIntroActive] = useState(() =>
    !disabled && getShouldPlayIntroOnMount({ prefersReducedMotion })
  );
  const [scene, setScene] = useState(() =>
    !disabled && getShouldPlayIntroOnMount({ prefersReducedMotion }) ? 1 : 5
  );
  const [runId, setRunId] = useState(1);
  const timersRef = useRef([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const skipIntro = useCallback(() => {
    clearTimers();
    markHomeIntroSeen();
    setScene(5);
    setIntroActive(false);
  }, [clearTimers]);

  const replayIntro = useCallback(() => {
    if (prefersReducedMotion) return;
    clearTimers();
    setScene(1);
    setIntroActive(true);
    setRunId((id) => id + 1);
  }, [clearTimers, prefersReducedMotion]);

  // Immediately exit intro if OS reduced-motion preference turns on or disabled
  useEffect(() => {
    if ((prefersReducedMotion || disabled) && introActive) {
      clearTimers();
      setScene(5);
      setIntroActive(false);
    }
  }, [prefersReducedMotion, disabled, introActive, clearTimers]);

  useEffect(() => {
    if (disabled || !introActive || prefersReducedMotion) {
      return undefined;
    }

    markHomeIntroSeen();
    clearTimers();

    const timeline = isCompactViewport
      ? INTRO_TIMELINE_MOBILE_MS
      : INTRO_TIMELINE_DESKTOP_MS;

    const schedule = [
      [timeline.scene2Ignition, () => setScene(2)],
      [timeline.scene3CarReveal, () => setScene(3)],
      [timeline.scene4BikeReveal, () => setScene(4)],
      [timeline.scene5HeroLanding, () => setScene(5)],
      [timeline.completeMs, () => setIntroActive(false)],
    ];

    timersRef.current = schedule.map(([ms, fn]) => window.setTimeout(fn, ms));

    return () => {
      clearTimers();
    };
  }, [disabled, introActive, runId, isCompactViewport, prefersReducedMotion, clearTimers]);

  return {
    introActive,
    scene,
    runId,
    isCompactViewport,
    prefersReducedMotion,
    skipIntro,
    replayIntro,
  };
}
