export const AUDIO_PREFERENCES_STORAGE_KEY = 'autoverse_audio_preferences_v1';

export const DEFAULT_AUDIO_PREFERENCES = Object.freeze({
  musicEnabled: false,
  effectsEnabled: true,
  musicVolume: 45,
  effectsVolume: 65,
  masterVolume: 75,
});

export function clampVolumePercent(value, fallback = 50) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function normalizeAudioPreferences(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    musicEnabled:
      typeof source.musicEnabled === 'boolean'
        ? source.musicEnabled
        : DEFAULT_AUDIO_PREFERENCES.musicEnabled,
    effectsEnabled:
      typeof source.effectsEnabled === 'boolean'
        ? source.effectsEnabled
        : DEFAULT_AUDIO_PREFERENCES.effectsEnabled,
    musicVolume: clampVolumePercent(
      source.musicVolume,
      DEFAULT_AUDIO_PREFERENCES.musicVolume
    ),
    effectsVolume: clampVolumePercent(
      source.effectsVolume,
      DEFAULT_AUDIO_PREFERENCES.effectsVolume
    ),
    masterVolume: clampVolumePercent(
      source.masterVolume,
      DEFAULT_AUDIO_PREFERENCES.masterVolume
    ),
  };
}

export function readAudioPreferences(
  storageProvider = () =>
    typeof window !== 'undefined' ? window.localStorage : null
) {
  try {
    const storage =
      typeof storageProvider === 'function'
        ? storageProvider()
        : storageProvider;
    if (!storage) return { ...DEFAULT_AUDIO_PREFERENCES };
    const raw = storage.getItem(AUDIO_PREFERENCES_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_PREFERENCES };
    return normalizeAudioPreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_AUDIO_PREFERENCES };
  }
}

export function writeAudioPreferences(
  preferences,
  storageProvider = () =>
    typeof window !== 'undefined' ? window.localStorage : null
) {
  const normalized = normalizeAudioPreferences(preferences);
  try {
    const storage =
      typeof storageProvider === 'function'
        ? storageProvider()
        : storageProvider;
    if (storage) {
      storage.setItem(
        AUDIO_PREFERENCES_STORAGE_KEY,
        JSON.stringify(normalized)
      );
    }
  } catch {
    // Ignore storage quota or restricted private browser contexts
  }
  return normalized;
}

export function computeEffectiveGain(channelPercent, masterPercent) {
  const channel = clampVolumePercent(channelPercent, 0) / 100;
  const master = clampVolumePercent(masterPercent, 0) / 100;
  return Math.max(0, Math.min(1, Number((channel * master).toFixed(4))));
}

/**
 * Registry of AutoVerse music & named sound effects.
 * Points to original synthesized studio WAV assets inside `public/audio/`
 * (or custom licensed MP3/WAV replacements placed alongside them).
 */
export const MUSIC_TRACK_CONFIG = Object.freeze({
  id: 'ambientShowroom',
  label: 'Showroom Ambience',
  expectedPath: '/audio/music/ambient-showroom.wav',
  loop: true,
  fadeInMs: 480,
  fadeOutMs: 320,
  sources: ['/audio/music/ambient-showroom.wav'],
});

export const SOUND_EFFECTS_REGISTRY = Object.freeze({
  uiClick: {
    id: 'uiClick',
    label: 'UI Click',
    expectedPath: '/audio/effects/ui-click.wav',
    baseVolume: 0.7,
    throttleMs: 75,
    preventOverlap: true,
    sources: ['/audio/effects/ui-click.wav'],
  },
  uiHover: {
    id: 'uiHover',
    label: 'UI Hover',
    expectedPath: '/audio/effects/ui-hover.wav',
    baseVolume: 0.4,
    throttleMs: 140,
    preventOverlap: true,
    sources: ['/audio/effects/ui-hover.wav'],
  },
  cinematicWhoosh: {
    id: 'cinematicWhoosh',
    label: 'Cinematic Whoosh',
    expectedPath: '/audio/effects/cinematic-whoosh.wav',
    baseVolume: 0.75,
    throttleMs: 250,
    preventOverlap: true,
    sources: ['/audio/effects/cinematic-whoosh.wav'],
  },
  engineStart: {
    id: 'engineStart',
    label: 'Engine Start',
    expectedPath: '/audio/effects/engine-start.wav',
    baseVolume: 0.85,
    throttleMs: 600,
    preventOverlap: true,
    sources: ['/audio/effects/engine-start.wav'],
  },
  engineRev: {
    id: 'engineRev',
    label: 'Engine Rev',
    expectedPath: '/audio/effects/engine-rev.wav',
    baseVolume: 0.85,
    throttleMs: 450,
    preventOverlap: true,
    sources: ['/audio/effects/engine-rev.wav'],
  },
  vehicleReveal: {
    id: 'vehicleReveal',
    label: 'Vehicle Reveal',
    expectedPath: '/audio/effects/vehicle-reveal.wav',
    baseVolume: 0.75,
    throttleMs: 300,
    preventOverlap: true,
    sources: ['/audio/effects/vehicle-reveal.wav'],
  },
  wishlistSuccess: {
    id: 'wishlistSuccess',
    label: 'Wishlist Saved',
    expectedPath: '/audio/effects/wishlist-success.wav',
    baseVolume: 0.65,
    throttleMs: 200,
    preventOverlap: true,
    sources: ['/audio/effects/wishlist-success.wav'],
  },
  notification: {
    id: 'notification',
    label: 'Notification Alert',
    expectedPath: '/audio/effects/notification.wav',
    baseVolume: 0.65,
    throttleMs: 300,
    preventOverlap: true,
    sources: ['/audio/effects/notification.wav'],
  },
});

export const SOUND_EFFECT_NAMES = Object.freeze(
  Object.keys(SOUND_EFFECTS_REGISTRY)
);

/**
 * Vehicle Sound Preview Studio categories.
 * Populated with original synthesized studio acoustic cues in `public/audio/previews/`
 * until vehicle-specific licensed recordings are provided.
 */
export const SOUND_PREVIEW_TRACKS = Object.freeze({
  engineIgnition: Object.freeze({
    id: 'engineIgnition',
    label: 'Engine Ignition',
    description: 'Studio synthesized ignition acoustic cue',
    expectedPath: '/audio/previews/engine-ignition.wav',
    baseVolume: 0.9,
    vehicleTypes: Object.freeze(['car', 'bike']),
    requiresCombustion: false,
    sources: Object.freeze(['/audio/previews/engine-ignition.wav']),
  }),
  engineIdle: Object.freeze({
    id: 'engineIdle',
    label: 'Engine Idle',
    description: 'Studio synthesized warm idle resonance',
    expectedPath: '/audio/previews/engine-idle.wav',
    baseVolume: 0.8,
    vehicleTypes: Object.freeze(['car', 'bike']),
    requiresCombustion: true,
    sources: Object.freeze(['/audio/previews/engine-idle.wav']),
  }),
  engineAcceleration: Object.freeze({
    id: 'engineAcceleration',
    label: 'Acceleration Sweep',
    description: 'Studio synthesized progressive throttle sweep',
    expectedPath: '/audio/previews/engine-acceleration.wav',
    baseVolume: 0.85,
    vehicleTypes: Object.freeze(['car', 'bike']),
    requiresCombustion: false,
    sources: Object.freeze(['/audio/previews/engine-acceleration.wav']),
  }),
  motorcycleEngine: Object.freeze({
    id: 'motorcycleEngine',
    label: 'Motorcycle Engine',
    description: 'Studio synthesized two-wheeler rev cadence',
    expectedPath: '/audio/previews/motorcycle-engine.wav',
    baseVolume: 0.88,
    vehicleTypes: Object.freeze(['bike']),
    requiresCombustion: true,
    sources: Object.freeze(['/audio/previews/motorcycle-engine.wav']),
  }),
  exhaustNote: Object.freeze({
    id: 'exhaustNote',
    label: 'Exhaust Note',
    description: 'Studio synthesized exhaust overrun tone',
    expectedPath: '/audio/previews/exhaust-note.wav',
    baseVolume: 0.88,
    vehicleTypes: Object.freeze(['car', 'bike']),
    requiresCombustion: true,
    sources: Object.freeze(['/audio/previews/exhaust-note.wav']),
  }),
});

export const SOUND_PREVIEW_TRACK_IDS = Object.freeze(
  Object.keys(SOUND_PREVIEW_TRACKS)
);

export function getVehiclePreviewTracks(vehicle) {
  const vehicleType = vehicle?.vehicleType === 'bike' ? 'bike' : 'car';
  const fuel = String(vehicle?.fuelType ?? '').toLowerCase();
  const isElectric = fuel.includes('electric') || fuel === 'ev';
  const customMap =
    (vehicle?.soundPreviews && typeof vehicle.soundPreviews === 'object'
      ? vehicle.soundPreviews
      : null) ||
    (vehicle?.specifications?.soundPreviews &&
    typeof vehicle.specifications.soundPreviews === 'object'
      ? vehicle.specifications.soundPreviews
      : {});

  return SOUND_PREVIEW_TRACK_IDS.map((id) => SOUND_PREVIEW_TRACKS[id])
    .filter((track) => {
      const hasCustomOverride = Boolean(
        typeof customMap[track.id] === 'string' && customMap[track.id].trim()
      );
      if (hasCustomOverride) return true;
      if (!track.vehicleTypes.includes(vehicleType)) return false;
      if (isElectric && track.requiresCombustion) return false;
      return true;
    })
    .map((track) => {
      const customUrl =
        typeof customMap[track.id] === 'string' ? customMap[track.id].trim() : '';
      if (!customUrl) {
        return {
          ...track,
          isCustomVehicleAudio: false,
        };
      }
      return {
        ...track,
        description: `Custom uploaded audio for ${vehicle?.name || 'this vehicle'}`,
        sources: [customUrl],
        isCustomVehicleAudio: true,
      };
    });
}
