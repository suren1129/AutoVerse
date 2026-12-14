import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { useAudio } from '@/hooks/useAudio';
import { CINEMATIC_ASSETS } from '@/lib/home/cinematicAssets';
import { AV_EASING } from '@/lib/motion/transitions';

const SCENE_AUDIO_MAP = {
  1: 'cinematicWhoosh',
  2: 'engineStart',
  3: 'vehicleReveal',
  4: 'engineRev',
};

function IntroVehicleImage({ primarySrc, fallbackSrc, alt, className }) {
  const [src, setSrc] = useState(primarySrc);
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        aria-hidden="true"
        className="h-full w-full bg-[radial-gradient(ellipse_75%_55%_at_50%_55%,rgba(220,38,38,0.16),rgba(14,17,24,0.96)_65%,#06070a)]"
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="eager"
      decoding="sync"
      onError={() => {
        if (fallbackSrc && src !== fallbackSrc) {
          setSrc(fallbackSrc);
        } else {
          setFailed(true);
        }
      }}
      className={className}
    />
  );
}

/**
 * Optional 5-scene cinematic introduction:
 * 1. Darkness & AutoVerse metallic brand reveal
 * 2. Ignition & headlight bloom
 * 3. Flagship car reveal with restrained horizontal streaks
 * 4. Superbike distinct entrance
 * 5. Smooth dissolve into Hero landing
 */
export function CinematicIntro({
  active = false,
  scene = 5,
  runId = 1,
  compact = false,
  onSkip,
}) {
  const { playSound } = useAudio();
  const playedCueKeysRef = useRef(new Set());
  const skipButtonRef = useRef(null);

  // Sync optional Phase 1 sound cues cleanly once per scene per runId
  useEffect(() => {
    if (!active) return;
    const soundName = SCENE_AUDIO_MAP[scene];
    if (!soundName) return;

    const cueKey = `${runId}:${scene}:${soundName}`;
    if (playedCueKeysRef.current.has(cueKey)) return;
    playedCueKeysRef.current.add(cueKey);
    playSound(soundName);
  }, [active, scene, runId, playSound]);

  // Allow Escape key to skip intro immediately
  useEffect(() => {
    if (!active) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onSkip?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, onSkip]);

  return (
    <AnimatePresence>
      {active && (
        <m.div
          role="dialog"
          aria-modal="true"
          aria-label="AutoVerse cinematic introduction"
          initial={{ opacity: 1 }}
          animate={{ opacity: scene >= 5 ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: compact ? 0.3 : 0.42, ease: AV_EASING }}
          className="fixed inset-0 z-50 overflow-hidden bg-[#06070a] select-none"
        >
          {/* Ambient Crimson & Deep Studio Backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                scene === 2
                  ? 'radial-gradient(ellipse 68% 48% at 50% 54%, rgba(220, 38, 38, 0.24), rgba(6, 7, 10, 0.96) 72%)'
                  : 'radial-gradient(ellipse 60% 45% at 50% 48%, rgba(220, 38, 38, 0.14), rgba(6, 7, 10, 0.98) 74%)',
            }}
          />

          {/* Top Skip Control & Scene Progress */}
          <div className="relative z-20 mx-auto flex max-w-[1440px] items-center justify-between px-4 sm:px-8 pt-5 sm:pt-7">
            <div className="flex items-center gap-2" aria-hidden="true">
              {[1, 2, 3, 4].map((step) => (
                <span
                  key={step}
                  className={`h-1 rounded-full transition-all duration-300 ${
                    scene >= step
                      ? 'w-7 bg-red-500'
                      : 'w-3.5 bg-white/15'
                  }`}
                />
              ))}
            </div>

            <button
              ref={skipButtonRef}
              type="button"
              onClick={() => {
                playSound('uiClick');
                onSkip?.();
              }}
              aria-label="Skip cinematic introduction"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-4 font-mono text-[11px] uppercase tracking-[0.12em] text-white/90 backdrop-blur-md transition-colors hover:border-red-500/60 hover:bg-black/80 hover:text-white cursor-pointer"
            >
              <span>Skip Intro</span>
              <ArrowRight className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
            </button>
          </div>

          {/* Scene Stage */}
          <div className="relative z-10 flex h-[calc(100svh-5rem)] items-center justify-center px-4 sm:px-8">
            <AnimatePresence mode="wait">
              {scene === 1 && (
                <m.div
                  key="scene-darkness"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.03 }}
                  transition={{ duration: 0.45, ease: AV_EASING }}
                  className="relative flex flex-col items-center text-center"
                >
                  <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl border border-red-500/35 bg-[#0e1118]/90 shadow-[0_0_32px_rgba(220,38,38,0.22)]">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M12 3.5L20 20.5H16.5L14.7 16.5H9.3L7.5 20.5H4L12 3.5ZM10.4 13.7H13.6L12 9.9L10.4 13.7Z"
                        fill="#f4f6fb"
                      />
                      <path
                        d="M7 21.5H17"
                        stroke="#ef4444"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>

                  <div className="relative overflow-hidden px-3 py-1">
                    <p className="font-display text-3xl sm:text-5xl font-semibold tracking-[0.18em] uppercase text-white">
                      AUTO<span className="text-red-500">VERSE</span>
                    </p>
                    <m.span
                      aria-hidden="true"
                      initial={{ x: '-120%' }}
                      animate={{ x: '220%' }}
                      transition={{ duration: 0.9, delay: 0.15, ease: AV_EASING }}
                      className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent -skew-x-12"
                    />
                  </div>
                  <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--av-text-muted)]">
                    Precision Showroom · India
                  </p>
                </m.div>
              )}

              {scene === 2 && (
                <m.div
                  key="scene-ignition"
                  initial={{ opacity: 0, scale: 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, ease: AV_EASING }}
                  className="relative w-full max-w-5xl overflow-hidden rounded-[var(--av-radius-md)] border border-red-500/25 aspect-[16/9] max-h-[68svh] bg-[#06070a]"
                >
                  <m.div
                    initial={{ opacity: 0.12, scale: 1.06 }}
                    animate={{ opacity: 0.9, scale: 1 }}
                    transition={{ duration: 0.65, ease: AV_EASING }}
                    className="h-full w-full"
                  >
                    <IntroVehicleImage
                      primarySrc={CINEMATIC_ASSETS.ignition.src}
                      fallbackSrc={CINEMATIC_ASSETS.ignition.fallbackSrc}
                      alt={CINEMATIC_ASSETS.ignition.alt}
                      className="h-full w-full object-cover object-center brightness-90 contrast-125"
                    />
                  </m.div>

                  {/* Twin LED Headlight & Red Bloom Overlay */}
                  <m.div
                    aria-hidden="true"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.45 }}
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at 36% 58%, rgba(255,255,255,0.28), transparent 22%), radial-gradient(circle at 64% 58%, rgba(255,255,255,0.24), transparent 22%), linear-gradient(180deg, rgba(6,7,10,0.65) 0%, rgba(6,7,10,0.18) 52%, rgba(6,7,10,0.88) 100%)',
                    }}
                  />

                  <div className="absolute bottom-6 left-6 sm:left-8">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-red-400">
                      02 · Ignition Sequence
                    </p>
                    <p className="mt-1 font-display text-lg sm:text-2xl font-medium text-white">
                      Awaken the machine
                    </p>
                  </div>
                </m.div>
              )}

              {scene === 3 && (
                <m.div
                  key="scene-car"
                  initial={{
                    opacity: 0,
                    x: compact ? 24 : 56,
                    scale: 0.96,
                  }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: compact ? -18 : -32 }}
                  transition={{ duration: compact ? 0.45 : 0.62, ease: AV_EASING }}
                  className="relative w-full max-w-5xl overflow-hidden rounded-[var(--av-radius-md)] border border-white/12 aspect-[16/9] max-h-[68svh] bg-[#090b10]"
                >
                  <IntroVehicleImage
                    primarySrc={CINEMATIC_ASSETS.carReveal.src}
                    fallbackSrc={CINEMATIC_ASSETS.carReveal.fallbackSrc}
                    alt={CINEMATIC_ASSETS.carReveal.alt}
                    className="h-full w-full object-cover object-center"
                  />

                  {/* Controlled horizontal light streaks */}
                  <m.div
                    aria-hidden="true"
                    initial={{ x: '-30%', opacity: 0.55 }}
                    animate={{ x: '45%', opacity: 0 }}
                    transition={{ duration: 0.95, ease: AV_EASING }}
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-red-500/20 to-transparent -skew-x-12"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06070a]/90 via-transparent to-[#06070a]/30"
                  />

                  <div className="absolute bottom-6 left-6 sm:left-8">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-red-400">
                      03 · Four-Wheel Architecture
                    </p>
                    <p className="mt-1 font-display text-xl sm:text-3xl font-semibold text-white">
                      Sculpted Performance
                    </p>
                  </div>
                </m.div>
              )}

              {scene === 4 && (
                <m.div
                  key="scene-bike"
                  initial={{
                    opacity: 0,
                    y: compact ? 18 : 30,
                    scale: 0.97,
                  }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.02 }}
                  transition={{ duration: compact ? 0.45 : 0.6, ease: AV_EASING }}
                  className="relative w-full max-w-5xl overflow-hidden rounded-[var(--av-radius-md)] border border-white/12 aspect-[16/9] max-h-[68svh] bg-[#090b10]"
                >
                  <IntroVehicleImage
                    primarySrc={CINEMATIC_ASSETS.bikeReveal.src}
                    fallbackSrc={CINEMATIC_ASSETS.bikeReveal.fallbackSrc}
                    alt={CINEMATIC_ASSETS.bikeReveal.alt}
                    className="h-full w-full object-cover object-center"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06070a]/90 via-transparent to-[#06070a]/30"
                  />

                  <div className="absolute bottom-6 left-6 sm:left-8">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-red-400">
                      04 · Two-Wheel Precision
                    </p>
                    <p className="mt-1 font-display text-xl sm:text-3xl font-semibold text-white">
                      Pure Rider Engagement
                    </p>
                  </div>
                </m.div>
              )}
            </AnimatePresence>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
