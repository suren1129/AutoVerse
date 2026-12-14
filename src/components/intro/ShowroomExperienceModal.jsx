import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  Bike,
  Car,
  Compass,
  Eye,
  Gauge,
  Power,
  Rotate3d,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAudio } from '@/hooks/useAudio';
import { SOUND_PREVIEW_TRACKS } from '@/lib/audio/audioConfig';
import { AV_EASING } from '@/lib/motion/transitions';
import { supportsWebGL } from '@/lib/three/threeConfig';

const LazyExperience3DStage = lazy(() =>
  import('@/components/three/Experience3DStage')
);

const ANGLE_OPTIONS = [
  { id: 'cabin', label: 'Inside Cabin', bikeLabel: 'Rider Cockpit', icon: Gauge },
  { id: 'front', label: 'Front', bikeLabel: 'Front', icon: Eye },
  { id: 'orbit360', label: '360° Outside', bikeLabel: '360° Outside', icon: Rotate3d },
  { id: 'rear', label: 'Backside', bikeLabel: 'Backside', icon: Compass },
];

const TOUR_STEPS = [
  { delayMs: 0, vehicleType: 'car', angle: 'cabin', audio: 'engineIgnition', peakRpm: 0.85 },
  { delayMs: 2100, vehicleType: 'car', angle: 'front', audio: null, peakRpm: 0.45 },
  { delayMs: 4100, vehicleType: 'car', angle: 'orbit360', audio: 'engineAcceleration', peakRpm: 0.72 },
  { delayMs: 6300, vehicleType: 'car', angle: 'rear', audio: 'exhaustNote', peakRpm: 0.65 },
  { delayMs: 8200, vehicleType: 'bike', angle: 'cabin', audio: 'motorcycleEngine', peakRpm: 0.9 },
  { delayMs: 10300, vehicleType: 'bike', angle: 'front', audio: null, peakRpm: 0.5 },
  { delayMs: 12200, vehicleType: 'bike', angle: 'orbit360', audio: 'engineAcceleration', peakRpm: 0.75 },
  { delayMs: 14400, vehicleType: 'bike', angle: 'rear', audio: 'exhaustNote', peakRpm: 0.6 },
];

/**
 * Interactive 360° Car & Bike Ignition Experience Modal.
 * Features Inside Cabin/Cockpit, Front, 360° Outside Orbit, and Backside views
 * with synchronized engine + background music playback and smooth fade-out exit.
 */
export function ShowroomExperienceModal({
  isOpen,
  initialVehicleType = 'car',
  prefersReducedMotion = false,
  onClose,
}) {
  const {
    masterVolume,
    musicEnabled,
    musicPlaying,
    playMusic,
    pauseMusic,
    setMusicEnabled,
    playPreview,
    stopPreview,
    setMasterVolume,
  } = useAudio();

  const [webglReady] = useState(() => supportsWebGL());
  const [vehicleType, setVehicleType] = useState(initialVehicleType);
  const [angleMode, setAngleMode] = useState('cabin');
  const [ignited, setIgnited] = useState(false);
  const [autoTour, setAutoTour] = useState(false);
  const [rpmRatio, setRpmRatio] = useState(0);
  const [mutedInPopup, setMutedInPopup] = useState(false);

  const timersRef = useRef([]);
  const startedTemporaryMusicRef = useRef(false);
  const prePopupMusicPrefRef = useRef(musicEnabled);
  const prePopupVolumeRef = useRef(masterVolume);
  const mutedInPopupRef = useRef(false);

  const clearTourTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const fadeOutAllPopupAudio = useCallback(
    (fadeMs = 750) => {
      stopPreview({ fadeOutMs: fadeMs });
      if (startedTemporaryMusicRef.current) {
        pauseMusic({ fadeOutMs: fadeMs + 150 });
        if (!prePopupMusicPrefRef.current) {
          setMusicEnabled(false);
        }
        startedTemporaryMusicRef.current = false;
      }
      if (mutedInPopup && prePopupVolumeRef.current > 0) {
        setMasterVolume(prePopupVolumeRef.current);
        setMutedInPopup(false);
      }
    },
    [mutedInPopup, pauseMusic, setMasterVolume, setMusicEnabled, stopPreview]
  );

  const latestMusicEnabledRef = useRef(musicEnabled);
  const latestMasterVolumeRef = useRef(masterVolume);
  const closeHandlerRef = useRef(null);

  useEffect(() => {
    latestMusicEnabledRef.current = musicEnabled;
    latestMasterVolumeRef.current = masterVolume;
  }, [musicEnabled, masterVolume]);

  const handleCloseSmooth = useCallback(() => {
    clearTourTimers();
    setAutoTour(false);
    setIgnited(false);
    setRpmRatio(0);
    fadeOutAllPopupAudio(700);
    onClose?.();
  }, [clearTourTimers, fadeOutAllPopupAudio, onClose]);

  useEffect(() => {
    closeHandlerRef.current = handleCloseSmooth;
  }, [handleCloseSmooth]);

  useEffect(() => {
    if (!isOpen) return undefined;
    setVehicleType(initialVehicleType);
    setAngleMode('cabin');
    setIgnited(false);
    setAutoTour(false);
    setRpmRatio(0);
    setMutedInPopup(false);
    mutedInPopupRef.current = false;
    prePopupMusicPrefRef.current = latestMusicEnabledRef.current;
    prePopupVolumeRef.current = latestMasterVolumeRef.current;
    startedTemporaryMusicRef.current = false;

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        closeHandlerRef.current?.();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      clearTourTimers();
    };
  }, [isOpen, initialVehicleType, clearTourTimers]);

  // Trigger RPM needle animation smoothly whenever ignition or tour step updates
  const triggerRpmPulse = useCallback((peak = 0.85) => {
    setRpmRatio(peak);
    const settleId = window.setTimeout(() => {
      setRpmRatio(0.22);
    }, 950);
    timersRef.current.push(settleId);
  }, []);

  const playStepAudio = useCallback(
    (trackId) => {
      if (!trackId || mutedInPopupRef.current) return;
      const track = SOUND_PREVIEW_TRACKS[trackId];
      if (!track?.sources?.length) return;
      playPreview(trackId, { sources: track.sources, fadeInMs: 220 });
    },
    [playPreview]
  );

  const handleStartIgnition = () => {
    clearTourTimers();
    setIgnited(true);
    setAutoTour(true);

    if (!mutedInPopupRef.current && !musicPlaying) {
      startedTemporaryMusicRef.current = true;
      playMusic({ fadeInMs: 650 });
    }

    const startFromBike = vehicleType === 'bike';
    const steps = startFromBike
      ? [...TOUR_STEPS.slice(4), ...TOUR_STEPS.slice(0, 4).map((s, idx) => ({ ...s, delayMs: 8200 + idx * 2050 }))]
      : TOUR_STEPS;

    const normalizedSteps = steps.map((step, idx) => ({
      ...step,
      delayMs: startFromBike && idx < 4 ? step.delayMs - 8200 : step.delayMs,
    }));

    normalizedSteps.forEach((step) => {
      const id = window.setTimeout(() => {
        setVehicleType(step.vehicleType);
        setAngleMode(step.angle);
        triggerRpmPulse(step.peakRpm);
        if (step.audio) playStepAudio(step.audio);
      }, step.delayMs);
      timersRef.current.push(id);
    });

    // Begin smooth fade-out tail at 16.0s and close cleanly at 16.9s
    const fadeStartId = window.setTimeout(() => {
      fadeOutAllPopupAudio(900);
    }, 16000);
    const finishId = window.setTimeout(() => {
      clearTourTimers();
      setAutoTour(false);
      onClose?.();
    }, 16950);
    timersRef.current.push(fadeStartId, finishId);
  };

  const handleSelectVehicle = (nextType) => {
    clearTourTimers();
    setAutoTour(false);
    setVehicleType(nextType);
    if (ignited) {
      triggerRpmPulse(0.75);
      playStepAudio(nextType === 'bike' ? 'motorcycleEngine' : 'engineIgnition');
    }
  };

  const handleSelectAngle = (nextAngle) => {
    clearTourTimers();
    setAutoTour(false);
    setAngleMode(nextAngle);
    if (ignited) {
      triggerRpmPulse(nextAngle === 'rear' ? 0.68 : 0.45);
      if (nextAngle === 'rear') {
        playStepAudio('exhaustNote');
      } else if (nextAngle === 'cabin') {
        playStepAudio(vehicleType === 'bike' ? 'motorcycleEngine' : 'engineIgnition');
      }
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !mutedInPopupRef.current;
    mutedInPopupRef.current = nextMuted;
    setMutedInPopup(nextMuted);

    if (nextMuted) {
      prePopupVolumeRef.current = masterVolume > 0 ? masterVolume : prePopupVolumeRef.current || 75;
      stopPreview({ fadeOutMs: 420 });
      pauseMusic({ fadeOutMs: 480 });
      if (startedTemporaryMusicRef.current && !prePopupMusicPrefRef.current) {
        setMusicEnabled(false);
      }
    } else {
      if (masterVolume === 0) {
        setMasterVolume(prePopupVolumeRef.current || 75);
      }
      if (ignited) {
        if (!musicPlaying) {
          startedTemporaryMusicRef.current = true;
          playMusic({ fadeInMs: 450 });
        }
        const activeTrackId =
          angleMode === 'rear'
            ? 'exhaustNote'
            : vehicleType === 'bike'
              ? 'motorcycleEngine'
              : 'engineIgnition';
        playStepAudio(activeTrackId);
      }
    }
  };

  const maxRpm = vehicleType === 'bike' ? 14000 : 9000;
  const displayRpm = ignited
    ? Math.round((0.12 + rpmRatio * 0.85) * maxRpm)
    : 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
          role="dialog"
          aria-modal="true"
          aria-label="AutoVerse 360° Vehicle Ignition Experience"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.45, ease: AV_EASING }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040509]/92 p-3 sm:p-6 backdrop-blur-xl"
        >
          <m.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.38, ease: AV_EASING }}
            className="relative flex w-full max-w-6xl flex-col overflow-hidden rounded-[var(--av-radius-lg)] border border-white/15 bg-[#07090f] shadow-[0_28px_100px_rgba(0,0,0,0.85)]"
          >
            {/* Top Bar Controls */}
            <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/65 px-4 py-3 backdrop-blur-md">
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-[0.18em] text-red-400 mr-1">
                  AutoVerse 360°
                </span>

                <div className="inline-flex rounded-[var(--av-radius-xs)] border border-white/10 bg-white/[0.04] p-0.5">
                  <button
                    type="button"
                    onClick={() => handleSelectVehicle('car')}
                    aria-pressed={vehicleType === 'car'}
                    className={`inline-flex items-center gap-1.5 rounded-[4px] px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      vehicleType === 'car'
                        ? 'bg-red-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Car className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Car</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectVehicle('bike')}
                    aria-pressed={vehicleType === 'bike'}
                    className={`inline-flex items-center gap-1.5 rounded-[4px] px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      vehicleType === 'bike'
                        ? 'bg-red-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Bike className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Bike</span>
                  </button>
                </div>
              </div>

              {/* Camera View Pills */}
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="360 Camera Angles">
                {ANGLE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = angleMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectAngle(opt.id)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 rounded-[var(--av-radius-xs)] border px-2.5 py-1.5 font-mono text-[11px] cursor-pointer transition-colors ${
                        active
                          ? 'border-red-500/70 bg-red-500/20 text-white'
                          : 'border-white/10 bg-white/[0.03] text-slate-300 hover:text-white'
                      }`}
                    >
                      <Icon className="h-3 w-3 text-red-400" aria-hidden="true" />
                      <span>{vehicleType === 'bike' ? opt.bikeLabel : opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Sound & Skip */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={mutedInPopup ? 'Unmute experience audio' : 'Mute experience audio'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-xs)] border border-white/12 bg-white/[0.04] text-slate-200 hover:border-red-500/50 cursor-pointer"
                >
                  {mutedInPopup ? (
                    <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-red-400" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleCloseSmooth}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[var(--av-radius-xs)] border border-white/15 bg-white/[0.06] px-3 text-xs font-medium text-white hover:border-red-500/55 cursor-pointer"
                >
                  <span>{ignited ? 'Enter Site' : 'Skip'}</span>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* 3D Viewport & Cockpit Overlay */}
            <div className="relative h-[58vh] min-h-[340px] max-h-[620px] w-full overflow-hidden bg-[#06080d]">
              {webglReady ? (
                <Suspense
                  fallback={
                    <div className="flex h-full w-full items-center justify-center bg-[#06080d]">
                      <div className="h-9 w-9 animate-spin rounded-full border-2 border-red-500 border-t-transparent" />
                    </div>
                  }
                >
                  <LazyExperience3DStage
                    vehicleType={vehicleType}
                    angleMode={angleMode}
                    ignited={ignited}
                    rpmRatio={rpmRatio}
                    prefersReducedMotion={prefersReducedMotion}
                  />
                </Suspense>
              ) : (
                <img
                  src={vehicleType === 'bike' ? '/images/bike-electric-sport.jpg' : '/images/hero-supercar.jpg'}
                  alt="AutoVerse dark showroom preview"
                  className="h-full w-full object-cover"
                />
              )}

              {/* Bottom-Left Digital Cockpit Telemetry HUD */}
              <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-4">
                <div className="rounded-[var(--av-radius-md)] border border-white/12 bg-black/70 px-4 py-3 backdrop-blur-md min-w-[230px]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-red-400">
                      {vehicleType === 'bike' ? 'Superbike Telemetry' : 'Supercar Cabin HUD'}
                    </span>
                    <span
                      className={`font-mono text-[10px] uppercase ${
                        ignited ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {ignited ? (autoTour ? 'Auto 360° Tour' : 'Engine On') : 'Standby'}
                    </span>
                  </div>

                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-mono text-2xl font-semibold tabular-nums text-white">
                      {displayRpm.toLocaleString('en-IN')}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-slate-400">RPM</span>
                  </div>

                  {/* Digital RPM / Shift Light Bar */}
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${ignited ? Math.max(14, Math.round(rpmRatio * 100)) : 4}%`,
                        background:
                          'linear-gradient(90deg, #38bdf8 0%, #f59e0b 65%, #ef4444 100%)',
                      }}
                    />
                  </div>
                </div>

                {/* Drag Hint */}
                <div className="hidden sm:block rounded-full border border-white/10 bg-black/60 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-300 backdrop-blur-sm">
                  Drag Anywhere to Orbit 360° · Scroll to Zoom
                </div>
              </div>

              {/* Center Glowing START ENGINE Trigger Before Ignition */}
              {!ignited && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/25 backdrop-blur-[1px]">
                  <button
                    type="button"
                    onClick={handleStartIgnition}
                    className="group relative flex h-28 w-28 flex-col items-center justify-center rounded-full border-2 border-red-500/80 bg-gradient-to-b from-[#1d0c10] to-[#0b0d13] text-white shadow-[0_0_45px_rgba(220,38,38,0.45)] transition-transform hover:scale-105 cursor-pointer"
                  >
                    <span className="pointer-events-none absolute -inset-2 rounded-full border border-red-500/35 animate-ping" />
                    <Power className="h-7 w-7 text-red-400 group-hover:text-red-300" aria-hidden="true" />
                    <span className="mt-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em]">
                      Start
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-red-300">
                      Engine
                    </span>
                  </button>

                  <p className="mt-4 rounded-full border border-white/12 bg-black/70 px-4 py-1.5 text-xs text-slate-200 backdrop-blur-md">
                    Tap to unlock 360° Cabin, Front, Outside &amp; Rear tour with engine &amp; background sound
                  </p>
                </div>
              )}
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
