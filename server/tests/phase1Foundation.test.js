import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createFadeVariants,
  createScaleRevealVariants,
  createSlideVariants,
  MOTION_PRESETS,
} from '../../src/lib/motion/presets.js';
import {
  AV_REDUCED_TRANSITION,
  createStaggerTransition,
  createTransition,
} from '../../src/lib/motion/transitions.js';
import {
  AUDIO_PREFERENCES_STORAGE_KEY,
  computeEffectiveGain,
  DEFAULT_AUDIO_PREFERENCES,
  readAudioPreferences,
  SOUND_EFFECT_NAMES,
  writeAudioPreferences,
} from '../../src/lib/audio/audioConfig.js';
import { createAudioManager } from '../../src/lib/audio/audioManager.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');

function createMockStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

function createFakeHowlHarness() {
  const instances = [];
  const globalCalls = { volumes: [], mutes: [] };

  const howlFactory = (opts) => {
    let currentPlaying = false;
    let currentVol = opts.volume ?? 1;
    const calls = { plays: 0, pauses: 0, stops: 0, unloads: 0, fades: [] };
    const inst = {
      opts,
      calls,
      play: () => {
        calls.plays += 1;
        currentPlaying = true;
        return 1;
      },
      pause: () => {
        calls.pauses += 1;
        currentPlaying = false;
      },
      stop: () => {
        calls.stops += 1;
        currentPlaying = false;
      },
      unload: () => {
        calls.unloads += 1;
        currentPlaying = false;
      },
      playing: () => currentPlaying,
      volume: (v) => {
        if (v !== undefined) currentVol = v;
        return currentVol;
      },
      fade: (from, to, dur) => {
        calls.fades.push({ from, to, dur });
        currentVol = to;
      },
    };
    instances.push(inst);
    return inst;
  };

  const howlerGlobal = {
    volume: (v) => globalCalls.volumes.push(v),
    mute: (m) => globalCalls.mutes.push(m),
  };

  return { instances, globalCalls, howlFactory, howlerGlobal };
}

test('H1: Motion presets cover all required tokens and respect prefers-reduced-motion & mobile compact scale', () => {
  const expectedPresets = [
    'subtleFade',
    'slideUp',
    'slideLeft',
    'slideRight',
    'scaleReveal',
    'staggerChildren',
    'pageTransition',
  ];
  expectedPresets.forEach((key) => {
    assert.ok(MOTION_PRESETS[key], `Missing preset: ${key}`);
  });

  assert.deepEqual(createTransition({ reduced: true }), AV_REDUCED_TRANSITION);
  assert.deepEqual(createStaggerTransition({ reduced: true }), {
    staggerChildren: 0,
    delayChildren: 0,
  });

  const reducedSlide = createSlideVariants({
    direction: 'up',
    distance: 24,
    reduced: true,
  });
  assert.equal(reducedSlide.hidden.y, 0);
  assert.equal(reducedSlide.hidden.opacity, 1);

  const mobileSlide = createSlideVariants({
    direction: 'left',
    distance: 20,
    compact: true,
    reduced: false,
  });
  assert.equal(mobileSlide.hidden.x, 11);

  const reducedFade = createFadeVariants({ reduced: true });
  assert.equal(reducedFade.hidden.opacity, 1);

  const reducedScale = createScaleRevealVariants({ reduced: true });
  assert.equal(reducedScale.hidden.scale, 1);
});

test('H2: Audio preferences persist safely under autoverse_audio_preferences_v1 with music OFF by default', () => {
  assert.equal(AUDIO_PREFERENCES_STORAGE_KEY, 'autoverse_audio_preferences_v1');
  assert.equal(DEFAULT_AUDIO_PREFERENCES.musicEnabled, false);
  assert.equal(DEFAULT_AUDIO_PREFERENCES.effectsEnabled, true);

  // Safe SSR fallback when storage is null
  const ssrPrefs = readAudioPreferences(() => null);
  assert.deepEqual(ssrPrefs, DEFAULT_AUDIO_PREFERENCES);

  const storage = createMockStorage();
  writeAudioPreferences(
    {
      musicEnabled: true,
      effectsEnabled: false,
      musicVolume: 140,
      effectsVolume: -10,
      masterVolume: 60,
    },
    () => storage
  );

  const loaded = readAudioPreferences(() => storage);
  assert.equal(loaded.musicEnabled, true);
  assert.equal(loaded.effectsEnabled, false);
  assert.equal(loaded.musicVolume, 100);
  assert.equal(loaded.effectsVolume, 0);
  assert.equal(loaded.masterVolume, 60);

  assert.equal(computeEffectiveGain(50, 80), 0.4);

  const expectedEffects = [
    'uiClick',
    'uiHover',
    'cinematicWhoosh',
    'engineStart',
    'engineRev',
    'vehicleReveal',
    'wishlistSuccess',
    'notification',
  ];
  assert.deepEqual(SOUND_EFFECT_NAMES, expectedEffects);
});

test('H3: AudioManager gates autoplay before gesture, controls music/effects independently, throttles, handles visibility & errors cleanly', () => {
  const storage = createMockStorage();
  const harness = createFakeHowlHarness();
  let clock = 1000;

  const docListeners = new Map();
  const fakeDoc = {
    visibilityState: 'visible',
    addEventListener: (ev, fn) => docListeners.set(ev, fn),
    removeEventListener: (ev) => docListeners.delete(ev),
  };

  const fakeWin = {
    setTimeout: (fn) => {
      fn();
      return 1;
    },
    clearTimeout: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  const manager = createAudioManager({
    howlFactory: harness.howlFactory,
    howlerGlobal: harness.howlerGlobal,
    now: () => clock,
    win: fakeWin,
    doc: fakeDoc,
    storageProvider: () => storage,
    musicTrack: {
      id: 'testLoop',
      loop: true,
      fadeInMs: 400,
      fadeOutMs: 250,
      sources: ['/audio/music/test.mp3'],
    },
    effectsRegistry: {
      uiClick: {
        id: 'uiClick',
        baseVolume: 0.8,
        throttleMs: 100,
        preventOverlap: true,
        sources: ['/audio/effects/click.mp3'],
      },
      missingEffect: {
        id: 'missingEffect',
        baseVolume: 0.7,
        throttleMs: 50,
        preventOverlap: true,
        sources: [],
      },
    },
  });

  // Initial state: music OFF & not playing, no gesture yet -> playSound blocked
  assert.equal(manager.getSnapshot().musicPlaying, false);
  assert.equal(manager.getSnapshot().hasUserGesture, false);
  assert.equal(manager.playSound('uiClick'), false);

  // Explicit user gesture unlocks audio, without forcing music ON automatically
  manager.enableSound();
  assert.equal(manager.getSnapshot().hasUserGesture, true);
  assert.equal(manager.getSnapshot().musicPlaying, false);

  // Now UI effect plays once and throttles rapid duplicate calls
  assert.equal(manager.playSound('uiClick'), true);
  clock += 30;
  assert.equal(manager.playSound('uiClick'), false);
  clock += 120;
  assert.equal(manager.playSound('uiClick'), true);

  // Missing asset effect returns false gracefully without throwing
  assert.equal(manager.playSound('missingEffect'), false);

  // Music play, visibility pause/resume, and independent effects disable
  assert.equal(manager.playMusic(), true);
  assert.equal(manager.getSnapshot().musicPlaying, true);
  assert.equal(harness.instances[1].opts.loop, true);
  assert.ok(harness.instances[1].calls.fades.length >= 1);

  manager.setEffectsEnabled(false);
  clock += 200;
  assert.equal(manager.playSound('uiClick'), false);
  assert.equal(manager.getSnapshot().musicPlaying, true);

  // Tab hidden pauses music; visible resumes music
  fakeDoc.visibilityState = 'hidden';
  docListeners.get('visibilitychange')?.();
  assert.equal(manager.getSnapshot().musicPlaying, false);

  fakeDoc.visibilityState = 'visible';
  docListeners.get('visibilitychange')?.();
  assert.equal(manager.getSnapshot().musicPlaying, true);

  // Master volume affects both effective gains
  manager.setMasterVolume(50);
  manager.setMusicVolume(80);
  assert.equal(manager.getSnapshot().effectiveMusicVolume, 0.4);

  // Load error handler degrades cleanly without crashing
  harness.instances[1].opts.onloaderror();
  assert.equal(manager.getSnapshot().musicPlaying, false);

  // Cleanup destroys listeners & instances
  manager.destroy();
  assert.equal(docListeners.size, 0);
});

test('H4: AppProviders & MainLayout wire MotionProvider, AudioProvider, and AudioControls without modifying public/audio asset safety', async () => {
  const providersSrc = await fs.readFile(
    path.join(repoRoot, 'src/context/AppProviders.jsx'),
    'utf8'
  );
  const layoutSrc = await fs.readFile(
    path.join(repoRoot, 'src/layouts/MainLayout.jsx'),
    'utf8'
  );

  assert.equal(providersSrc.includes('<MotionProvider>'), true);
  assert.equal(providersSrc.includes('<AudioProvider>'), true);
  assert.equal(layoutSrc.includes('<AudioControls />'), true);

  // Confirm documented audio directories exist
  const musicDirStat = await fs.stat(path.join(repoRoot, 'public/audio/music'));
  const effectsDirStat = await fs.stat(path.join(repoRoot, 'public/audio/effects'));
  assert.equal(musicDirStat.isDirectory(), true);
  assert.equal(effectsDirStat.isDirectory(), true);
});
