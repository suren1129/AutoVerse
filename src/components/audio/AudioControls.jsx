import { useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, m } from 'motion/react';
import {
  Music,
  Pause,
  Play,
  Rotate3d,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAudio } from '@/hooks/useAudio';
import { useAuth } from '@/hooks/useAuth';
import { useCompare } from '@/hooks/useCompare';
import { triggerShowroomExperience } from '@/hooks/useExperiencePopup';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { ROUTES } from '@/constants/navigation';
import { AV_EASING } from '@/lib/motion/transitions';
import { cn } from '@/utils/cn';
import { AudioEqualizer } from './AudioEqualizer';
import { SoundToggle } from './SoundToggle';
import { VolumeControl } from './VolumeControl';

/**
 * Floating AutoVerse Audio Controls panel accessible across main pages.
 * Automatically shifts clear of CompareTray when active so primary CTA buttons
 * are never obstructed on desktop or mobile viewports.
 */
export function AudioControls() {
  const {
    musicEnabled,
    effectsEnabled,
    musicVolume,
    effectsVolume,
    masterVolume,
    musicPlaying,
    hasUserGesture,
    hasMusicAsset,
    enableSound,
    playMusic,
    pauseMusic,
    playSound,
    setMusicEnabled,
    setEffectsEnabled,
    setMusicVolume,
    setEffectsVolume,
    setMasterVolume,
  } = useAudio();

  const { isAuthenticated } = useAuth();
  const { compareCount, compareFeedback } = useCompare();
  const { pathname } = useLocation();
  const prefersReducedMotion = useReducedMotion();

  const [open, setOpen] = useState(false);
  const panelId = useId();
  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  const isCompareDockVisible =
    isAuthenticated &&
    ((compareCount > 0 && pathname !== ROUTES.COMPARE) ||
      Boolean(compareFeedback));

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handlePointerDown = (e) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [open]);

  const handleToggleOpen = () => {
    enableSound();
    playSound('uiClick');
    setOpen((prev) => !prev);
  };

  const handleEnableSound = () => {
    enableSound();
    playSound('uiClick');
  };

  const handleMusicPlayPause = () => {
    enableSound();
    if (musicPlaying) {
      pauseMusic();
    } else {
      playMusic();
    }
  };

  const isAudible = masterVolume > 0 && (musicEnabled || effectsEnabled);

  return (
    <div
      ref={containerRef}
      className={cn(
        'fixed right-4 sm:right-6 z-40 flex flex-col items-end gap-2.5 transition-[bottom] duration-200',
        isCompareDockVisible ? 'bottom-24 sm:bottom-20' : 'bottom-4 sm:bottom-6'
      )}
    >
      <AnimatePresence>
        {open && (
          <m.section
            id={panelId}
            aria-label="AutoVerse audio settings"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.22, ease: AV_EASING }}
            className="w-[min(21rem,calc(100vw-2rem))] rounded-[var(--av-radius-md)] border border-[var(--av-border-default)] bg-[rgba(11,13,20,0.92)] p-4 shadow-[var(--av-shadow-lg)] backdrop-blur-xl space-y-4"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--av-border-subtle)]">
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    musicPlaying
                      ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.85)]'
                      : 'bg-[var(--av-text-muted)]'
                  )}
                />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-red-400">
                    Sound System
                  </p>
                  <p className="text-xs font-semibold text-white">
                    Showroom Audio
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                aria-label="Close audio controls"
                className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--av-radius-xs)] border border-[var(--av-border-subtle)] text-[var(--av-text-muted)] hover:text-white hover:bg-white/[0.06] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Explicit gesture activation prompt when browser audio isn't unlocked yet */}
            {!hasUserGesture && (
              <button
                type="button"
                onClick={handleEnableSound}
                className="w-full flex items-center justify-center gap-2 h-9 rounded-[var(--av-radius-sm)] border border-red-500/45 bg-red-500/15 px-3 font-mono text-[11px] uppercase tracking-[0.08em] text-red-200 hover:bg-red-500/25 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
                <span>Enable Sound</span>
              </button>
            )}

            {/* Background Music */}
            <div className="space-y-2.5 rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)]/70 p-3">
              <SoundToggle
                id="audio-music-toggle"
                label="Background Music"
                description={musicPlaying ? 'Playing showroom loop' : 'Paused'}
                icon={Music}
                enabled={musicEnabled}
                onToggle={(next) => {
                  enableSound();
                  setMusicEnabled(next);
                }}
              />

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={handleMusicPlayPause}
                  aria-label={musicPlaying ? 'Pause background music' : 'Play background music'}
                  className="inline-flex h-7 items-center gap-1.5 rounded-[var(--av-radius-xs)] border border-[var(--av-border-default)] bg-[var(--av-bg-elevated)] px-2.5 text-[11px] text-[var(--av-text-primary)] hover:border-red-500/40 cursor-pointer"
                >
                  {musicPlaying ? (
                    <>
                      <Pause className="h-3 w-3 text-red-400" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3 text-red-400" aria-hidden="true" />
                      <span>Play</span>
                    </>
                  )}
                </button>
                <AudioEqualizer active={musicPlaying} />
              </div>

              <VolumeControl
                id="audio-music-volume"
                label="Music Volume"
                value={musicVolume}
                disabled={!musicEnabled}
                onChange={setMusicVolume}
              />
            </div>

            {/* UI Sound Effects */}
            <div className="space-y-2.5 rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)]/70 p-3">
              <SoundToggle
                id="audio-effects-toggle"
                label="Sound Effects"
                description="Subtle UI & showroom feedback"
                icon={SlidersHorizontal}
                enabled={effectsEnabled}
                onToggle={(next) => {
                  enableSound();
                  setEffectsEnabled(next);
                }}
              />

              <VolumeControl
                id="audio-effects-volume"
                label="Effects Volume"
                value={effectsVolume}
                disabled={!effectsEnabled}
                onChange={setEffectsVolume}
              />
            </div>

            {/* Master Volume */}
            <div className="pt-0.5">
              <VolumeControl
                id="audio-master-volume"
                label="Master Volume"
                value={masterVolume}
                onChange={(val) => {
                  enableSound();
                  setMasterVolume(val);
                }}
              />
            </div>

            {!hasMusicAsset && (
              <p className="text-[10px] leading-relaxed text-[var(--av-text-muted)]">
                Audio engine ready in silent standby until licensed files are added to{' '}
                <code className="text-[var(--av-text-secondary)]">public/audio/</code>.
              </p>
            )}
          </m.section>
        )}
      </AnimatePresence>

      {/* Compact Floating Trigger Pills */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            playSound('uiClick');
            triggerShowroomExperience({
              vehicleType: pathname.startsWith('/bikes') ? 'bike' : 'car',
            });
          }}
          aria-label="Open 360 degree car and bike ignition experience"
          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--av-border-default)] bg-[rgba(11,13,20,0.85)] px-3 text-[var(--av-text-secondary)] hover:text-white hover:border-red-500/45 shadow-[var(--av-shadow-md)] backdrop-blur-xl transition-colors cursor-pointer"
        >
          <Rotate3d className="h-4 w-4 text-red-400 shrink-0" aria-hidden="true" />
          <span className="font-mono text-[11px] uppercase tracking-[0.08em]">
            360°
          </span>
        </button>

        <button
          ref={triggerRef}
          type="button"
          onClick={handleToggleOpen}
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={open ? 'Hide audio controls' : 'Open audio controls'}
          className={cn(
            'inline-flex h-10 items-center gap-2.5 rounded-full border px-3.5 shadow-[var(--av-shadow-md)] backdrop-blur-xl transition-colors cursor-pointer',
            open || musicPlaying
              ? 'border-red-500/45 bg-[rgba(16,18,27,0.92)] text-white'
              : 'border-[var(--av-border-default)] bg-[rgba(11,13,20,0.85)] text-[var(--av-text-secondary)] hover:text-white hover:border-[var(--av-border-strong)]'
          )}
        >
          {isAudible ? (
            <Volume2 className="h-4 w-4 text-red-400 shrink-0" aria-hidden="true" />
          ) : (
            <VolumeX className="h-4 w-4 text-[var(--av-text-muted)] shrink-0" aria-hidden="true" />
          )}
          <AudioEqualizer active={musicPlaying} />
          <span className="font-mono text-[11px] uppercase tracking-[0.08em]">
            Audio
          </span>
        </button>
      </div>
    </div>
  );
}
