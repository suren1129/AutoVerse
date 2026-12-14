/**
 * Three.js / React Three Fiber showroom configuration & verified 3D asset registry.
 *
 * Asset integrity policy:
 * `VEHICLE_3D_MODELS` intentionally remains empty until verified, properly
 * licensed `.glb` / `.gltf` assets exist inside `public/models/`.
 * Never invent model URLs or assume every catalog vehicle has a 3D model.
 */

export const THREE_CAMERA_PRESETS = Object.freeze({
  overview: Object.freeze({
    id: 'overview',
    label: '3/4 View',
    position: [4.2, 1.75, 4.4],
    target: [0, 0.45, 0],
  }),
  front: Object.freeze({
    id: 'front',
    label: 'Front',
    position: [0, 1.2, 5.1],
    target: [0, 0.45, 0],
  }),
  side: Object.freeze({
    id: 'side',
    label: 'Side',
    position: [5.3, 1.3, 0.1],
    target: [0, 0.45, 0],
  }),
  rear: Object.freeze({
    id: 'rear',
    label: 'Rear',
    position: [0, 1.3, -5.1],
    target: [0, 0.45, 0],
  }),
});

export const THREE_CAMERA_PRESET_IDS = Object.freeze(
  Object.keys(THREE_CAMERA_PRESETS)
);

export const THREE_QUALITY_PRESETS = Object.freeze({
  high: Object.freeze({
    tier: 'high',
    label: 'High Fidelity',
    dpr: [1, 2],
    shadows: true,
    contactShadows: true,
    antialias: true,
    enableRimLight: true,
    envResolution: 128,
  }),
  balanced: Object.freeze({
    tier: 'balanced',
    label: 'Balanced',
    dpr: [1, 1.5],
    shadows: true,
    contactShadows: false,
    antialias: true,
    enableRimLight: true,
    envResolution: 64,
  }),
  low: Object.freeze({
    tier: 'low',
    label: 'Battery Saver',
    dpr: [1, 1.25],
    shadows: false,
    contactShadows: false,
    antialias: false,
    enableRimLight: false,
    envResolution: 32,
  }),
});

/**
 * Map of verified vehicle slugs -> 3D asset metadata.
 * Format when populated:
 * {
 *   'vehicle-slug': {
 *     modelUrl: '/models/vehicle-slug.glb',
 *     attribution: 'Licensed studio asset',
 *     targetScale: 3.4,
 *     supportedColors: [
 *       { id: 'obsidian', label: 'Obsidian Black', hex: '#14171d', targetMaterials: ['CarPaint'] },
 *     ],
 *   }
 * }
 */
export const VEHICLE_3D_MODELS = Object.freeze({});

function isValidModelUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  return /\.(glb|gltf)(\?.*)?$/i.test(trimmed);
}

/**
 * Resolves a verified 3D asset record for a vehicle object or slug.
 * Returns `null` cleanly whenever no verified 3D model is supplied.
 */
export function getVehicle3DAsset(vehicleOrSlug, registry = VEHICLE_3D_MODELS) {
  const slug =
    typeof vehicleOrSlug === 'string'
      ? vehicleOrSlug.trim()
      : String(vehicleOrSlug?.slug ?? '').trim();

  const fromRegistry = slug && registry && Object.prototype.hasOwnProperty.call(registry, slug)
    ? registry[slug]
    : null;

  const explicitUrl =
    typeof vehicleOrSlug === 'object' && vehicleOrSlug !== null
      ? vehicleOrSlug.model3dUrl || vehicleOrSlug.modelUrl
      : null;

  const candidate = fromRegistry || (isValidModelUrl(explicitUrl) ? { modelUrl: explicitUrl } : null);
  if (!candidate || !isValidModelUrl(candidate.modelUrl)) {
    return null;
  }

  const supportedColors = Array.isArray(candidate.supportedColors)
    ? candidate.supportedColors.filter(
        (color) => color && typeof color.id === 'string' && typeof color.hex === 'string'
      )
    : [];

  return {
    slug: slug || 'vehicle-3d',
    modelUrl: candidate.modelUrl.trim(),
    attribution: candidate.attribution || 'Verified Studio 3D Asset',
    targetScale: Number.isFinite(Number(candidate.targetScale))
      ? Number(candidate.targetScale)
      : 3.4,
    supportedColors,
  };
}

export function supportsWebGL() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function detectDeviceQualityTier({
  prefersReducedMotion = false,
  viewportWidth,
  deviceMemory,
  hardwareConcurrency,
} = {}) {
  const width =
    viewportWidth ?? (typeof window !== 'undefined' ? window.innerWidth : 1280);
  const memory =
    deviceMemory ??
    (typeof navigator !== 'undefined' && 'deviceMemory' in navigator
      ? navigator.deviceMemory
      : undefined);
  const cores =
    hardwareConcurrency ??
    (typeof navigator !== 'undefined' && 'hardwareConcurrency' in navigator
      ? navigator.hardwareConcurrency
      : undefined);

  if (prefersReducedMotion) return 'low';
  if (typeof memory === 'number' && memory <= 2) return 'low';
  if (typeof cores === 'number' && cores <= 2) return 'low';
  if (width < 768) return 'balanced';
  if (typeof memory === 'number' && memory <= 4) return 'balanced';
  return 'high';
}
