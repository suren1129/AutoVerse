import { Howl, Howler } from 'howler';
import {
  clampVolumePercent,
  computeEffectiveGain,
  DEFAULT_AUDIO_PREFERENCES,
  MUSIC_TRACK_CONFIG,
  readAudioPreferences,
  SOUND_EFFECTS_REGISTRY,
  SOUND_PREVIEW_TRACKS,
  writeAudioPreferences,
} from './audioConfig.js';

function defaultHowlFactory(options) {
  return new Howl(options);
}

/**
 * Centralized Howler.js audio engine supporting independent background music,
 * throttled/non-overlapping sound effects, master scaling, browser autoplay
 * gating, tab visibility pause/resume, and full cleanup.
 */
export function createAudioManager({
  howlFactory = defaultHowlFactory,
  howlerGlobal = Howler,
  now = () => Date.now(),
  win = typeof window !== 'undefined' ? window : null,
  doc = typeof document !== 'undefined' ? document : null,
  storageProvider = () => (win?.localStorage ? win.localStorage : null),
  musicTrack = MUSIC_TRACK_CONFIG,
  effectsRegistry = SOUND_EFFECTS_REGISTRY,
  previewRegistry = SOUND_PREVIEW_TRACKS,
} = {}) {
  let preferences = readAudioPreferences(storageProvider);
  let hasUserGesture = false;
  let musicPlaying = false;
  let pausedByVisibility = false;
  let musicLoadFailed = false;
  let musicHowl = null;
  let musicSoundId = null;
  let pauseTimer = null;

  let activePreviewId = null;
  let activePreviewKey = null;
  let previewPlaying = false;
  let previewProgress = 0;
  let previewDuration = 0;
  let previewTimer = null;
  let previewFadeTimer = null;

  const effectHowls = new Map();
  const activeEffectPlayId = new Map();
  const lastEffectTimestamp = new Map();
  const failedEffects = new Set();
  const previewHowls = new Map();
  const failedPreviews = new Set();
  const listeners = new Set();

  function clearPreviewFadeTimer() {
    if (previewFadeTimer !== null && win?.clearTimeout) {
      win.clearTimeout(previewFadeTimer);
      previewFadeTimer = null;
    } else if (previewFadeTimer !== null) {
      clearTimeout(previewFadeTimer);
      previewFadeTimer = null;
    }
  }

  function clearPreviewTimer() {
    if (previewTimer !== null && win?.clearInterval) {
      win.clearInterval(previewTimer);
      previewTimer = null;
    } else if (previewTimer !== null) {
      clearInterval(previewTimer);
      previewTimer = null;
    }
  }

  function clearPauseTimer() {
    if (pauseTimer !== null && win?.clearTimeout) {
      win.clearTimeout(pauseTimer);
      pauseTimer = null;
    } else if (pauseTimer !== null) {
      clearTimeout(pauseTimer);
      pauseTimer = null;
    }
  }

  function hasMusicAsset() {
    return Array.isArray(musicTrack?.sources) && musicTrack.sources.length > 0 && !musicLoadFailed;
  }

  function getAvailablePreviewAssets() {
    return Object.keys(previewRegistry).filter((id) => {
      const def = previewRegistry[id];
      return Array.isArray(def?.sources) && def.sources.length > 0 && !failedPreviews.has(id);
    });
  }

  function getSnapshot() {
    return {
      preferences: { ...preferences },
      hasUserGesture,
      musicPlaying,
      hasMusicAsset: hasMusicAsset(),
      effectiveMusicVolume: computeEffectiveGain(
        preferences.musicVolume,
        preferences.masterVolume
      ),
      effectiveEffectsVolume: computeEffectiveGain(
        preferences.effectsVolume,
        preferences.masterVolume
      ),
      registeredEffects: Object.keys(effectsRegistry),
      activePreviewId,
      previewPlaying,
      previewProgress,
      previewDuration,
      availablePreviewAssets: getAvailablePreviewAssets(),
    };
  }

  function notify() {
    const snap = getSnapshot();
    listeners.forEach((listener) => {
      try {
        listener(snap);
      } catch {
        // Isolate subscriber errors
      }
    });
  }

  function persistAndNotify() {
    preferences = writeAudioPreferences(preferences, storageProvider);
    syncVolumes();
    notify();
  }

  function syncVolumes() {
    const masterGain = clampVolumePercent(preferences.masterVolume, 0) / 100;
    try {
      if (howlerGlobal && typeof howlerGlobal.volume === 'function') {
        howlerGlobal.volume(masterGain);
      }
      if (howlerGlobal && typeof howlerGlobal.mute === 'function') {
        howlerGlobal.mute(preferences.masterVolume === 0);
      }
    } catch {
      // Ignore Howler global state errors in non-audio contexts
    }

    const musicGain = computeEffectiveGain(
      preferences.musicVolume,
      preferences.masterVolume
    );
    if (musicHowl && typeof musicHowl.volume === 'function') {
      try {
        musicHowl.volume(musicGain);
      } catch {
        // Ignore inactive instance errors
      }
    }

    const effectsGain = computeEffectiveGain(
      preferences.effectsVolume,
      preferences.masterVolume
    );
    effectHowls.forEach((howl, name) => {
      const def = effectsRegistry[name];
      const scaled = effectsGain * (def?.baseVolume ?? 1);
      if (howl && typeof howl.volume === 'function') {
        try {
          howl.volume(Math.max(0, Math.min(1, scaled)));
        } catch {
          // Ignore inactive instance errors
        }
      }
    });

    if (activePreviewKey) {
      const previewHowl = previewHowls.get(activePreviewKey);
      const previewDef = previewRegistry[activePreviewId];
      const previewGain =
        (clampVolumePercent(preferences.masterVolume, 0) / 100) *
        (previewDef?.baseVolume ?? 0.9);
      if (previewHowl && typeof previewHowl.volume === 'function') {
        try {
          previewHowl.volume(Math.max(0, Math.min(1, previewGain)));
        } catch {
          // Ignore inactive preview instance errors
        }
      }
    }
  }

  function ensureMusicHowl() {
    if (!hasMusicAsset()) return null;
    if (musicHowl) return musicHowl;

    try {
      const targetVol = computeEffectiveGain(
        preferences.musicVolume,
        preferences.masterVolume
      );
      musicHowl = howlFactory({
        src: musicTrack.sources,
        loop: musicTrack.loop !== false,
        volume: 0,
        preload: true,
        onloaderror: () => {
          musicLoadFailed = true;
          musicPlaying = false;
          if (musicHowl?.unload) {
            try {
              musicHowl.unload();
            } catch {
              // Ignore cleanup errors
            }
          }
          musicHowl = null;
          notify();
        },
        onplayerror: () => {
          musicPlaying = false;
          notify();
        },
        onend: () => {
          if (musicTrack.loop === false) {
            musicPlaying = false;
            notify();
          }
        },
      });
      if (musicHowl && typeof musicHowl.volume === 'function') {
        musicHowl.volume(targetVol);
      }
      return musicHowl;
    } catch {
      musicLoadFailed = true;
      musicHowl = null;
      return null;
    }
  }

  function ensureEffectHowl(effectName) {
    const def = effectsRegistry[effectName];
    if (!def || !Array.isArray(def.sources) || def.sources.length === 0) {
      return null;
    }
    if (failedEffects.has(effectName)) {
      return null;
    }
    if (effectHowls.has(effectName)) {
      return effectHowls.get(effectName);
    }

    try {
      const effectsGain = computeEffectiveGain(
        preferences.effectsVolume,
        preferences.masterVolume
      );
      const howl = howlFactory({
        src: def.sources,
        loop: false,
        volume: Math.max(0, Math.min(1, effectsGain * (def.baseVolume ?? 1))),
        preload: true,
        onloaderror: () => {
          failedEffects.add(effectName);
          effectHowls.delete(effectName);
          activeEffectPlayId.delete(effectName);
        },
        onplayerror: () => {
          activeEffectPlayId.delete(effectName);
        },
      });
      effectHowls.set(effectName, howl);
      return howl;
    } catch {
      failedEffects.add(effectName);
      return null;
    }
  }

  function unlockGesture() {
    try {
      if (howlerGlobal?.ctx?.state === 'suspended' && typeof howlerGlobal.ctx.resume === 'function') {
        howlerGlobal.ctx.resume().catch(() => {});
      }
    } catch {
      // Ignore Web Audio resume errors in non-browser tests
    }
    if (!hasUserGesture) {
      hasUserGesture = true;
      notify();
    }
  }

  function playMusic({ fadeInMs } = {}) {
    unlockGesture();
    clearPauseTimer();
    pausedByVisibility = false;

    if (!preferences.musicEnabled) {
      preferences = { ...preferences, musicEnabled: true };
      preferences = writeAudioPreferences(preferences, storageProvider);
    }

    const howl = ensureMusicHowl();
    const targetGain = computeEffectiveGain(
      preferences.musicVolume,
      preferences.masterVolume
    );

    if (howl) {
      try {
        if (!howl.playing?.(musicSoundId)) {
          musicSoundId = howl.play();
        }
        const effectiveFadeIn = fadeInMs ?? musicTrack.fadeInMs ?? 450;
        if (typeof howl.fade === 'function' && effectiveFadeIn > 0) {
          howl.fade(0, targetGain, effectiveFadeIn, musicSoundId);
        } else if (typeof howl.volume === 'function') {
          howl.volume(targetGain, musicSoundId);
        }
      } catch {
        // Keep silent cleanly on playback failure
      }
    }

    musicPlaying = true;
    notify();
    return true;
  }

  function pauseMusic({ silentVisibilityPause = false, fadeOutMs } = {}) {
    clearPauseTimer();
    if (!silentVisibilityPause) {
      pausedByVisibility = false;
    }

    if (!musicPlaying && !musicHowl) {
      return false;
    }

    const effectiveFadeOut = fadeOutMs ?? musicTrack.fadeOutMs ?? 300;
    const howl = musicHowl;
    if (howl && typeof howl.playing === 'function' && howl.playing(musicSoundId)) {
      const currentGain = computeEffectiveGain(
        preferences.musicVolume,
        preferences.masterVolume
      );
      try {
        if (typeof howl.fade === 'function' && effectiveFadeOut > 0) {
          howl.fade(currentGain, 0, effectiveFadeOut, musicSoundId);
          const scheduleFn = win?.setTimeout || setTimeout;
          pauseTimer = scheduleFn(() => {
            try {
              howl.pause(musicSoundId);
            } catch {
              // Ignore pause errors
            }
          }, effectiveFadeOut);
        } else {
          howl.pause?.(musicSoundId);
        }
      } catch {
        // Ignore pause errors
      }
    }

    musicPlaying = false;
    notify();
    return true;
  }

  function resumeMusic() {
    if (!preferences.musicEnabled || !hasUserGesture) {
      return false;
    }
    return playMusic();
  }

  function toggleMusic() {
    if (musicPlaying) {
      pauseMusic();
      setMusicEnabled(false);
      return false;
    }
    setMusicEnabled(true);
    return playMusic();
  }

  function setMusicEnabled(enabled) {
    const next = Boolean(enabled);
    preferences = { ...preferences, musicEnabled: next };
    if (!next) {
      pauseMusic();
    } else if (hasUserGesture && !musicPlaying) {
      playMusic();
      return;
    }
    persistAndNotify();
  }

  function setEffectsEnabled(enabled) {
    preferences = { ...preferences, effectsEnabled: Boolean(enabled) };
    persistAndNotify();
  }

  function setMusicVolume(value) {
    preferences = {
      ...preferences,
      musicVolume: clampVolumePercent(value, preferences.musicVolume),
    };
    persistAndNotify();
  }

  function setEffectsVolume(value) {
    preferences = {
      ...preferences,
      effectsVolume: clampVolumePercent(value, preferences.effectsVolume),
    };
    persistAndNotify();
  }

  function setMasterVolume(value) {
    preferences = {
      ...preferences,
      masterVolume: clampVolumePercent(value, preferences.masterVolume),
    };
    persistAndNotify();
  }

  function enableSound() {
    unlockGesture();
    if (preferences.musicEnabled && !musicPlaying) {
      playMusic();
    } else {
      notify();
    }
    return true;
  }

  function playSound(effectName) {
    const def = effectsRegistry[effectName];
    if (!def) return false;
    if (!hasUserGesture) return false;
    if (!preferences.effectsEnabled) return false;
    if (preferences.masterVolume <= 0 || preferences.effectsVolume <= 0) {
      return false;
    }

    const currentMs = now();
    const lastMs = lastEffectTimestamp.get(effectName) ?? -Infinity;
    const throttleMs = def.throttleMs ?? 80;
    if (currentMs - lastMs < throttleMs) {
      return false;
    }
    lastEffectTimestamp.set(effectName, currentMs);

    const howl = ensureEffectHowl(effectName);
    if (!howl) {
      // No licensed audio asset configured yet -> functional silent no-op
      return false;
    }

    try {
      const priorId = activeEffectPlayId.get(effectName);
      if (def.preventOverlap && priorId !== undefined && howl.playing?.(priorId)) {
        howl.stop?.(priorId);
      }

      const effectsGain = computeEffectiveGain(
        preferences.effectsVolume,
        preferences.masterVolume
      );
      howl.volume?.(Math.max(0, Math.min(1, effectsGain * (def.baseVolume ?? 1))));
      const nextId = howl.play();
      activeEffectPlayId.set(effectName, nextId);
      return true;
    } catch {
      return false;
    }
  }

  function stopPreview({ silentNotify = false, fadeOutMs = 0 } = {}) {
    clearPreviewTimer();
    clearPreviewFadeTimer();
    if (activePreviewKey) {
      const current = previewHowls.get(activePreviewKey);
      const safeFade = Number(fadeOutMs) > 0 ? Number(fadeOutMs) : 0;
      if (current && safeFade > 0 && typeof current.fade === 'function') {
        const previewDef = previewRegistry[activePreviewId];
        const currentGain =
          (clampVolumePercent(preferences.masterVolume, 0) / 100) *
          (previewDef?.baseVolume ?? 0.9);
        try {
          current.fade(currentGain, 0, safeFade);
          const scheduleFn = win?.setTimeout || setTimeout;
          previewFadeTimer = scheduleFn(() => {
            try {
              current.stop?.();
            } catch {
              // Ignore stop errors
            }
          }, safeFade);
        } catch {
          try {
            current?.stop?.();
          } catch {
            // Ignore stop errors
          }
        }
      } else {
        try {
          current?.stop?.();
        } catch {
          // Ignore stop errors
        }
      }
    }
    previewPlaying = false;
    previewProgress = 0;
    if (!silentNotify) {
      notify();
    }
  }

  function pausePreview({ fadeOutMs = 0 } = {}) {
    clearPreviewTimer();
    clearPreviewFadeTimer();
    if (activePreviewKey) {
      const current = previewHowls.get(activePreviewKey);
      const safeFade = Number(fadeOutMs) > 0 ? Number(fadeOutMs) : 0;
      if (current && safeFade > 0 && typeof current.fade === 'function') {
        const previewDef = previewRegistry[activePreviewId];
        const currentGain =
          (clampVolumePercent(preferences.masterVolume, 0) / 100) *
          (previewDef?.baseVolume ?? 0.9);
        try {
          current.fade(currentGain, 0, safeFade);
          const scheduleFn = win?.setTimeout || setTimeout;
          previewFadeTimer = scheduleFn(() => {
            try {
              current.pause?.();
            } catch {
              // Ignore pause errors
            }
          }, safeFade);
        } catch {
          try {
            current?.pause?.();
          } catch {
            // Ignore pause errors
          }
        }
      } else {
        try {
          current?.pause?.();
        } catch {
          // Ignore pause errors
        }
      }
    }
    previewPlaying = false;
    notify();
  }

  function startPreviewProgressPolling(howl) {
    clearPreviewTimer();
    const setInt = win?.setInterval ? win.setInterval.bind(win) : setInterval;
    previewTimer = setInt(() => {
      if (!howl || !previewPlaying) return;
      try {
        const dur = Number(howl.duration?.() ?? 0);
        const pos = Number(howl.seek?.() ?? 0);
        if (dur > 0 && Number.isFinite(pos)) {
          previewDuration = dur;
          previewProgress = Math.max(0, Math.min(1, pos / dur));
          notify();
        }
      } catch {
        // Ignore seek read errors
      }
    }, 150);
  }

  function getPreviewCacheKey(trackId, overrideSources = null) {
    const def = previewRegistry[trackId];
    const sources =
      Array.isArray(overrideSources) && overrideSources.length > 0
        ? overrideSources
        : def?.sources;
    if (!Array.isArray(sources) || sources.length === 0) return null;
    return {
      key: `${trackId}::${sources.join('|')}`,
      sources,
    };
  }

  function ensurePreviewHowl(trackId, overrideSources = null) {
    const def = previewRegistry[trackId];
    if (!def && !Array.isArray(overrideSources)) return null;

    const resolved = getPreviewCacheKey(trackId, overrideSources);
    if (!resolved || failedPreviews.has(resolved.key)) {
      return null;
    }
    const { key: cacheKey, sources } = resolved;

    if (previewHowls.has(cacheKey)) {
      return { howl: previewHowls.get(cacheKey), cacheKey };
    }

    try {
      const previewGain =
        (clampVolumePercent(preferences.masterVolume, 0) / 100) *
        (def?.baseVolume ?? 0.9);
      const howl = howlFactory({
        src: sources,
        loop: false,
        preload: true,
        volume: Math.max(0, Math.min(1, previewGain)),
        onload: () => {
          const dur = Number(howl.duration?.() ?? 0);
          if (dur > 0 && activePreviewKey === cacheKey) {
            previewDuration = dur;
            notify();
          }
        },
        onend: () => {
          if (activePreviewKey === cacheKey) {
            clearPreviewTimer();
            previewPlaying = false;
            previewProgress = 1;
            notify();
          }
        },
        onplayerror: () => {
          if (activePreviewKey === cacheKey) {
            try {
              howl.once?.('unlock', () => {
                howl.play?.();
              });
            } catch {
              clearPreviewTimer();
              previewPlaying = false;
              notify();
            }
          }
        },
        onloaderror: () => {
          failedPreviews.add(cacheKey);
          previewHowls.delete(cacheKey);
          if (activePreviewKey === cacheKey) {
            clearPreviewTimer();
            previewPlaying = false;
            previewProgress = 0;
            notify();
          }
        },
      });
      previewHowls.set(cacheKey, howl);
      return { howl, cacheKey };
    } catch {
      failedPreviews.add(cacheKey);
      return null;
    }
  }

  function playPreview(trackId, { sources = null, fadeInMs = 0 } = {}) {
    unlockGesture();
    clearPreviewFadeTimer();
    const resolved = getPreviewCacheKey(trackId, sources);
    const nextCacheKey = resolved?.key || null;
    const isSameTrackPaused =
      activePreviewKey &&
      nextCacheKey &&
      activePreviewKey === nextCacheKey &&
      !previewPlaying &&
      previewProgress > 0 &&
      previewProgress < 1;

    if (!isSameTrackPaused) {
      stopPreview({ silentNotify: true });
    }

    activePreviewId = trackId;
    const entry = ensurePreviewHowl(trackId, sources);
    if (!entry?.howl) {
      activePreviewKey = null;
      previewPlaying = false;
      previewProgress = 0;
      previewDuration = 0;
      notify();
      return { started: false, reason: 'asset-unavailable' };
    }

    const { howl, cacheKey } = entry;
    activePreviewKey = cacheKey;

    try {
      const previewDef = previewRegistry[trackId];
      const previewGain = Math.max(
        0,
        Math.min(
          1,
          (clampVolumePercent(preferences.masterVolume, 0) / 100) *
            (previewDef?.baseVolume ?? 0.9)
        )
      );
      if (Number(fadeInMs) > 0 && typeof howl.fade === 'function') {
        howl.volume?.(0);
        howl.play();
        howl.fade(0, previewGain, Number(fadeInMs));
      } else {
        howl.volume?.(previewGain);
        howl.play();
      }
      previewPlaying = true;
      const dur = Number(howl.duration?.() ?? 0);
      previewDuration = dur > 0 ? dur : 0;
      startPreviewProgressPolling(howl);
      notify();
      return { started: true, reason: 'playing' };
    } catch {
      previewPlaying = false;
      notify();
      return { started: false, reason: 'playback-error' };
    }
  }

  function seekPreview(ratio) {
    if (!activePreviewKey) return false;
    const howl = previewHowls.get(activePreviewKey);
    if (!howl || typeof howl.duration !== 'function' || typeof howl.seek !== 'function') {
      return false;
    }
    const dur = Number(howl.duration() ?? 0);
    if (dur <= 0) return false;
    const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
    try {
      howl.seek(clamped * dur);
      previewProgress = clamped;
      notify();
      return true;
    } catch {
      return false;
    }
  }

  function resetPreferences() {
    pauseMusic();
    preferences = writeAudioPreferences(
      { ...DEFAULT_AUDIO_PREFERENCES },
      storageProvider
    );
    syncVolumes();
    notify();
  }

  function handleVisibilityChange() {
    if (!doc) return;
    if (doc.visibilityState === 'hidden') {
      if (musicPlaying) {
        pausedByVisibility = true;
        pauseMusic({ silentVisibilityPause: true });
      }
      if (previewPlaying) {
        pausePreview();
      }
    } else if (doc.visibilityState === 'visible') {
      if (pausedByVisibility && preferences.musicEnabled && hasUserGesture) {
        pausedByVisibility = false;
        playMusic();
      }
    }
  }

  function handleGestureEvent() {
    unlockGesture();
    removeGestureListeners();
  }

  const GESTURE_EVENTS = ['pointerdown', 'keydown', 'touchstart'];
  function attachListeners() {
    if (win && typeof win.addEventListener === 'function') {
      GESTURE_EVENTS.forEach((evt) => {
        win.addEventListener(evt, handleGestureEvent, { passive: true, once: true });
      });
    }
    if (doc && typeof doc.addEventListener === 'function') {
      doc.addEventListener('visibilitychange', handleVisibilityChange);
    }
  }

  function removeGestureListeners() {
    if (win && typeof win.removeEventListener === 'function') {
      GESTURE_EVENTS.forEach((evt) => {
        win.removeEventListener(evt, handleGestureEvent);
      });
    }
  }

  function destroy() {
    clearPauseTimer();
    clearPreviewTimer();
    clearPreviewFadeTimer();
    removeGestureListeners();
    if (doc && typeof doc.removeEventListener === 'function') {
      doc.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    if (musicHowl) {
      try {
        musicHowl.stop?.();
        musicHowl.unload?.();
      } catch {
        // Ignore cleanup errors
      }
      musicHowl = null;
    }
    effectHowls.forEach((howl) => {
      try {
        howl.stop?.();
        howl.unload?.();
      } catch {
        // Ignore cleanup errors
      }
    });
    previewHowls.forEach((howl) => {
      try {
        howl.stop?.();
        howl.unload?.();
      } catch {
        // Ignore cleanup errors
      }
    });
    effectHowls.clear();
    previewHowls.clear();
    activeEffectPlayId.clear();
    lastEffectTimestamp.clear();
    listeners.clear();
    musicPlaying = false;
    pausedByVisibility = false;
    previewPlaying = false;
    activePreviewId = null;
    activePreviewKey = null;
    previewProgress = 0;
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  attachListeners();
  syncVolumes();

  return {
    getSnapshot,
    subscribe,
    enableSound,
    playSound,
    playMusic,
    pauseMusic,
    resumeMusic,
    toggleMusic,
    setMusicEnabled,
    setEffectsEnabled,
    setMusicVolume,
    setEffectsVolume,
    setMasterVolume,
    resetPreferences,
    playPreview,
    pausePreview,
    stopPreview,
    seekPreview,
    destroy,
  };
}

export const audioManager = createAudioManager();
