import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  detectDeviceQualityTier,
  getVehicle3DAsset,
  THREE_CAMERA_PRESETS,
  THREE_QUALITY_PRESETS,
  VEHICLE_3D_MODELS,
} from '../../src/lib/three/threeConfig.js';
import {
  getVehiclePreviewTracks,
  MUSIC_TRACK_CONFIG,
  SOUND_EFFECTS_REGISTRY,
  SOUND_PREVIEW_TRACKS,
  SOUND_PREVIEW_TRACK_IDS,
} from '../../src/lib/audio/audioConfig.js';
import { createAudioManager } from '../../src/lib/audio/audioManager.js';
import {
  EXPERIENCE_POPUP_SESSION_KEY,
  shouldAutoOpenExperience,
} from '../../src/lib/intro/experienceState.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');

test('P4-1: Verified 3D registry starts empty without fabricated GLB URLs and resolves only valid assets', () => {
  assert.deepEqual(VEHICLE_3D_MODELS, {});
  assert.equal(getVehicle3DAsset('tata-nexon-ev'), null);
  assert.equal(getVehicle3DAsset({ slug: 'invalid', model3dUrl: 'https://example.com/fake.png' }), null);

  const customRegistry = {
    'sample-ev': {
      modelUrl: '/models/sample-ev.glb',
      attribution: 'Verified Studio GLB',
      targetScale: 3.6,
      supportedColors: [
        { id: 'obsidian', label: 'Obsidian', hex: '#14171d', targetMaterials: ['BodyPaint'] },
      ],
    },
  };
  const resolved = getVehicle3DAsset('sample-ev', customRegistry);
  assert.equal(resolved.slug, 'sample-ev');
  assert.equal(resolved.modelUrl, '/models/sample-ev.glb');
  assert.equal(resolved.supportedColors.length, 1);

  assert.deepEqual(Object.keys(THREE_CAMERA_PRESETS), ['overview', 'front', 'side', 'rear']);
  assert.deepEqual(Object.keys(THREE_QUALITY_PRESETS), ['high', 'balanced', 'low']);
});

test('P4-2: Device quality tier adapts safely for reduced motion, mobile viewports, and low-memory devices', () => {
  assert.equal(
    detectDeviceQualityTier({ prefersReducedMotion: true, viewportWidth: 1440, deviceMemory: 16 }),
    'low'
  );
  assert.equal(
    detectDeviceQualityTier({ prefersReducedMotion: false, viewportWidth: 1440, deviceMemory: 2 }),
    'low'
  );
  assert.equal(
    detectDeviceQualityTier({ prefersReducedMotion: false, viewportWidth: 390, deviceMemory: 8 }),
    'balanced'
  );
  assert.equal(
    detectDeviceQualityTier({ prefersReducedMotion: false, viewportWidth: 1440, deviceMemory: 8, hardwareConcurrency: 8 }),
    'high'
  );
});

test('P4-3: 3D viewer lazy-loads Canvas, uses frameloop=demand, frees GPU resources on unmount, and falls back to photography', async () => {
  const viewerSrc = await fs.readFile(path.join(repoRoot, 'src/components/three/Vehicle3DViewer.jsx'), 'utf8');
  const sceneSrc = await fs.readFile(path.join(repoRoot, 'src/components/three/VehicleScene.jsx'), 'utf8');
  const loaderSrc = await fs.readFile(path.join(repoRoot, 'src/components/three/ModelLoader.jsx'), 'utf8');
  const lightingSrc = await fs.readFile(path.join(repoRoot, 'src/components/three/VehicleLighting.jsx'), 'utf8');

  assert.equal(viewerSrc.includes("lazy(() => import('@/components/three/VehicleScene'))"), true);
  assert.equal(viewerSrc.includes('if (!has3DAsset || !webglSupported)'), true);
  assert.equal(viewerSrc.includes('supportedColors.length > 0'), true);
  assert.equal(sceneSrc.includes('frameloop="demand"'), true);
  assert.equal(sceneSrc.includes('webglcontextlost'), true);
  assert.equal(loaderSrc.includes('disposeObjectResources'), true);
  assert.equal(loaderSrc.includes('useGLTF.clear(modelUrl)'), true);
  // Zero external HDR presets
  assert.equal(lightingSrc.includes('Lightformer'), true);
  assert.equal(lightingSrc.includes('preset='), false);
});

test('P4-4: Vehicle Sound Preview Studio & global audio registry point to existing public/audio files and run via single Howler manager', async () => {
  assert.deepEqual(SOUND_PREVIEW_TRACK_IDS, [
    'engineIgnition',
    'engineIdle',
    'engineAcceleration',
    'motorcycleEngine',
    'exhaustNote',
  ]);

  // Verify every configured music, effect, and preview asset path exists on disk
  for (const srcPath of MUSIC_TRACK_CONFIG.sources) {
    await fs.access(path.join(repoRoot, 'public', srcPath.replace(/^\//, '')));
  }
  for (const effect of Object.values(SOUND_EFFECTS_REGISTRY)) {
    for (const srcPath of effect.sources) {
      await fs.access(path.join(repoRoot, 'public', srcPath.replace(/^\//, '')));
    }
  }
  for (const id of SOUND_PREVIEW_TRACK_IDS) {
    assert.ok(SOUND_PREVIEW_TRACKS[id].sources.length > 0);
    for (const srcPath of SOUND_PREVIEW_TRACKS[id].sources) {
      await fs.access(path.join(repoRoot, 'public', srcPath.replace(/^\//, '')));
    }
  }

  const carTracks = getVehiclePreviewTracks({ vehicleType: 'car', fuelType: 'Petrol' });
  assert.equal(carTracks.some((t) => t.id === 'motorcycleEngine'), false);
  assert.equal(carTracks.some((t) => t.id === 'exhaustNote'), true);

  const evCarTracks = getVehiclePreviewTracks({ vehicleType: 'car', fuelType: 'Electric' });
  assert.equal(evCarTracks.some((t) => t.id === 'exhaustNote'), false);
  assert.equal(evCarTracks.some((t) => t.id === 'engineAcceleration'), true);

  const bikeTracks = getVehiclePreviewTracks({ vehicleType: 'bike', fuelType: 'Petrol' });
  assert.equal(bikeTracks.some((t) => t.id === 'motorcycleEngine'), true);

  const events = [];
  const createMockHowl = (opts) => {
    const instance = {
      src: opts.src,
      play: () => {
        events.push(`play:${opts.src[0]}`);
        return 1;
      },
      pause: () => events.push(`pause:${opts.src[0]}`),
      stop: () => events.push(`stop:${opts.src[0]}`),
      unload: () => events.push(`unload:${opts.src[0]}`),
      volume: () => {},
      duration: () => 4,
      seek: () => 1,
    };
    return instance;
  };

  const memoryStorage = new Map();
  const mockStorage = () => ({
    getItem: (k) => memoryStorage.get(k) ?? null,
    setItem: (k, v) => memoryStorage.set(k, String(v)),
    removeItem: (k) => memoryStorage.delete(k),
  });

  const manager = createAudioManager({
    howlFactory: createMockHowl,
    howlerGlobal: { volume: () => {}, mute: () => {} },
    win: null,
    doc: null,
    storageProvider: mockStorage,
    previewRegistry: {
      engineIgnition: { id: 'engineIgnition', baseVolume: 0.9, sources: ['/audio/previews/test-ignition.mp3'] },
      exhaustNote: { id: 'exhaustNote', baseVolume: 0.9, sources: ['/audio/previews/test-exhaust.mp3'] },
      unloadedTrack: { id: 'unloadedTrack', baseVolume: 0.9, sources: [] },
    },
  });

  const missingResult = manager.playPreview('unloadedTrack');
  assert.equal(missingResult.started, false);
  assert.equal(missingResult.reason, 'asset-unavailable');

  const ignitionResult = manager.playPreview('engineIgnition');
  assert.equal(ignitionResult.started, true);
  assert.equal(manager.getSnapshot().previewPlaying, true);
  assert.equal(manager.getSnapshot().activePreviewId, 'engineIgnition');

  // Switching track must stop the previous track cleanly without overlap
  const exhaustResult = manager.playPreview('exhaustNote');
  assert.equal(exhaustResult.started, true);
  assert.equal(events.includes('stop:/audio/previews/test-ignition.mp3'), true);
  assert.equal(manager.getSnapshot().activePreviewId, 'exhaustNote');

  manager.pausePreview();
  assert.equal(manager.getSnapshot().previewPlaying, false);

  manager.stopPreview();
  assert.equal(manager.getSnapshot().previewProgress, 0);

  manager.destroy();
  assert.equal(events.includes('unload:/audio/previews/test-exhaust.mp3'), true);
});

test('P4-5: GSAP ScrollTrigger isolates storytelling cleanly without competing with Motion, and Vite isolates Three/GSAP chunks', async () => {
  const scrollSrc = await fs.readFile(path.join(repoRoot, 'src/lib/motion/scrollStories.js'), 'utf8');
  const homeSrc = await fs.readFile(path.join(repoRoot, 'src/pages/Home/HomePage.jsx'), 'utf8');
  const detailsSrc = await fs.readFile(path.join(repoRoot, 'src/pages/VehicleDetails/VehicleDetailsPage.jsx'), 'utf8');
  const viteSrc = await fs.readFile(path.join(repoRoot, 'vite.config.js'), 'utf8');

  assert.equal(scrollSrc.includes('gsap.matchMedia'), true);
  assert.equal(scrollSrc.includes('mm.revert()'), true);
  assert.equal(scrollSrc.includes('prefersReducedMotion'), true);
  assert.equal(homeSrc.includes('<ScrollShowcaseSection />'), true);
  assert.equal(detailsSrc.includes('<Vehicle3DViewer vehicle={vehicle} />'), true);
  assert.equal(detailsSrc.includes('<VehicleSoundStudio vehicle={vehicle} />'), true);
  assert.equal(viteSrc.includes("three: ['three', '@react-three/fiber', '@react-three/drei']"), true);
  assert.equal(viteSrc.includes("gsap: ['gsap']"), true);
});

test('P4-6: Per-vehicle admin soundPreviews override defaults cleanly and isolate cached Howl sources', () => {
  const carA = {
    vehicleType: 'car',
    fuelType: 'Petrol',
    name: 'Car Alpha',
    soundPreviews: {
      engineIgnition: 'https://cdn.example.com/car-a-ignition.mp3',
      exhaustNote: 'https://cdn.example.com/car-a-exhaust.mp3',
    },
  };
  const carB = {
    vehicleType: 'car',
    fuelType: 'Petrol',
    name: 'Car Beta',
    soundPreviews: {
      engineIgnition: 'https://cdn.example.com/car-b-ignition.mp3',
    },
  };

  const tracksA = getVehiclePreviewTracks(carA);
  const ignitionA = tracksA.find((t) => t.id === 'engineIgnition');
  assert.deepEqual(ignitionA.sources, ['https://cdn.example.com/car-a-ignition.mp3']);
  assert.equal(ignitionA.isCustomVehicleAudio, true);

  const createdSources = [];
  const manager = createAudioManager({
    howlFactory: (opts) => {
      createdSources.push(opts.src[0]);
      return {
        play: () => 1,
        pause: () => {},
        stop: () => {},
        unload: () => {},
        volume: () => {},
        duration: () => 5,
        seek: () => 0,
      };
    },
    howlerGlobal: { volume: () => {}, mute: () => {} },
    win: null,
    doc: null,
    storageProvider: () => null,
  });

  manager.playPreview('engineIgnition', { sources: ignitionA.sources });
  const tracksB = getVehiclePreviewTracks(carB);
  const ignitionB = tracksB.find((t) => t.id === 'engineIgnition');
  manager.playPreview('engineIgnition', { sources: ignitionB.sources });

  assert.deepEqual(createdSources, [
    'https://cdn.example.com/car-a-ignition.mp3',
    'https://cdn.example.com/car-b-ignition.mp3',
  ]);
  manager.destroy();
});

test('P4-7: 360° Car & Bike Ignition popup supports all 4 views, session rules, and smooth fade-out audio tail', async () => {
  const mem = new Map();
  const mockSession = () => ({
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
  });

  assert.equal(shouldAutoOpenExperience({ pathname: '/', storageProvider: mockSession }), true);
  assert.equal(shouldAutoOpenExperience({ pathname: '/cars', storageProvider: mockSession }), true);
  assert.equal(shouldAutoOpenExperience({ pathname: '/bikes', storageProvider: mockSession }), true);
  assert.equal(shouldAutoOpenExperience({ pathname: '/login', storageProvider: mockSession }), false);
  assert.equal(shouldAutoOpenExperience({ pathname: '/admin', storageProvider: mockSession }), false);
  assert.equal(
    shouldAutoOpenExperience({ pathname: '/', prefersReducedMotion: true, storageProvider: mockSession }),
    false
  );

  mem.set(EXPERIENCE_POPUP_SESSION_KEY, '1');
  assert.equal(shouldAutoOpenExperience({ pathname: '/', storageProvider: mockSession }), false);

  // Verify smooth audio fade-out instead of instantaneous abrupt cut-off
  const fades = [];
  let stoppedCount = 0;
  const fadeManager = createAudioManager({
    howlFactory: () => ({
      play: () => 1,
      pause: () => {},
      stop: () => {
        stoppedCount += 1;
      },
      unload: () => {},
      volume: () => {},
      fade: (from, to, dur) => fades.push({ from, to, dur }),
      duration: () => 5,
      seek: () => 1,
    }),
    howlerGlobal: { volume: () => {}, mute: () => {} },
    win: null,
    doc: null,
    storageProvider: () => null,
    previewRegistry: {
      engineIgnition: { id: 'engineIgnition', baseVolume: 0.9, sources: ['/audio/previews/engine-ignition.wav'] },
    },
  });

  fadeManager.playPreview('engineIgnition', { fadeInMs: 220 });
  assert.equal(fades[0].from, 0);
  assert.equal(fades[0].dur, 220);

  // Stopping with fadeOutMs fades smoothly to 0 first instead of hard-stopping synchronously
  fadeManager.stopPreview({ fadeOutMs: 650 });
  assert.equal(fades[1].to, 0);
  assert.equal(fades[1].dur, 650);
  assert.equal(stoppedCount, 0);
  fadeManager.destroy();

  const [stageSrc, modalSrc] = await Promise.all([
    fs.readFile(path.join(repoRoot, 'src/components/three/Experience3DStage.jsx'), 'utf8'),
    fs.readFile(path.join(repoRoot, 'src/components/intro/ShowroomExperienceModal.jsx'), 'utf8'),
  ]);

  assert.equal(stageSrc.includes('CarShowcaseMesh'), true);
  assert.equal(stageSrc.includes('BikeShowcaseMesh'), true);
  for (const angle of ['cabin', 'front', 'orbit360', 'rear']) {
    assert.equal(stageSrc.includes(`${angle}:`), true);
    assert.equal(modalSrc.includes(`id: '${angle}'`), true);
  }
  assert.equal(modalSrc.includes("lazy(() =>\n  import('@/components/three/Experience3DStage')"), true);
  assert.equal(modalSrc.includes('fadeOutMs: fadeMs'), true);
});
