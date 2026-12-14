import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CINEMATIC_ASSETS,
  INTRO_TIMELINE_DESKTOP_MS,
  INTRO_TIMELINE_MOBILE_MS,
} from '../../src/lib/home/cinematicAssets.js';
import {
  clearHomeIntroSeen,
  getShouldPlayIntroOnMount,
  hasSeenHomeIntro,
  HOME_INTRO_SESSION_KEY,
  markHomeIntroSeen,
} from '../../src/lib/home/introState.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');

function createMockSessionStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('P2-1: Intro state plays once per session, skips on repeat visits and reduced motion, and resets cleanly', () => {
  assert.equal(HOME_INTRO_SESSION_KEY, 'autoverse_home_intro_seen_v1');

  const storage = createMockSessionStorage();
  assert.equal(hasSeenHomeIntro(() => storage), false);
  assert.equal(
    getShouldPlayIntroOnMount({ prefersReducedMotion: false, storageProvider: () => storage }),
    true
  );

  // Reduced motion always suppresses intro
  assert.equal(
    getShouldPlayIntroOnMount({ prefersReducedMotion: true, storageProvider: () => storage }),
    false
  );

  // After being marked seen, subsequent homepage visits do not replay automatically
  markHomeIntroSeen(() => storage);
  assert.equal(hasSeenHomeIntro(() => storage), true);
  assert.equal(
    getShouldPlayIntroOnMount({ prefersReducedMotion: false, storageProvider: () => storage }),
    false
  );

  // Clearing state allows replay/reset cleanly
  clearHomeIntroSeen(() => storage);
  assert.equal(hasSeenHomeIntro(() => storage), false);

  // Safe SSR when storage unavailable
  assert.equal(hasSeenHomeIntro(() => null), false);
});

test('P2-2: Every cinematic hero & intro asset resolves to an existing public/images file and mobile timeline is shortened', async () => {
  for (const [key, entry] of Object.entries(CINEMATIC_ASSETS)) {
    const primaryDiskPath = path.join(repoRoot, 'public', entry.src.replace(/^\//, ''));
    const fallbackDiskPath = path.join(repoRoot, 'public', entry.fallbackSrc.replace(/^\//, ''));
    const statPrimary = await fs.stat(primaryDiskPath);
    const statFallback = await fs.stat(fallbackDiskPath);
    assert.ok(statPrimary.isFile(), `Missing primary asset for ${key}: ${entry.src}`);
    assert.ok(statFallback.isFile(), `Missing fallback asset for ${key}: ${entry.fallbackSrc}`);
  }

  assert.ok(
    INTRO_TIMELINE_DESKTOP_MS.completeMs >= 4000 && INTRO_TIMELINE_DESKTOP_MS.completeMs <= 5500
  );
  assert.ok(INTRO_TIMELINE_MOBILE_MS.completeMs < INTRO_TIMELINE_DESKTOP_MS.completeMs);
});

test('P2-3: HeroSection, CinematicIntro, HomePage, and index.html satisfy Phase 2 structure & audio integration contracts', async () => {
  const homeVehiclesSrc = await fs.readFile(
    path.join(repoRoot, 'src/data/homeVehicles.js'),
    'utf8'
  );
  assert.equal(homeVehiclesSrc.includes("heading: 'DRIVE BEYOND ORDINARY.'"), true);
  assert.equal(
    homeVehiclesSrc.includes('Discover. Compare. Experience. Your next machine starts here.'),
    true
  );
  assert.equal(homeVehiclesSrc.includes("label: 'Explore Cars'"), true);
  assert.equal(homeVehiclesSrc.includes("label: 'Explore Bikes'"), true);
  assert.equal(homeVehiclesSrc.includes("label: 'Discover Your Machine'"), true);

  const introSrc = await fs.readFile(
    path.join(repoRoot, 'src/components/home/CinematicIntro.jsx'),
    'utf8'
  );
  for (const cue of ['cinematicWhoosh', 'engineStart', 'vehicleReveal', 'engineRev']) {
    assert.equal(introSrc.includes(cue), true, `Missing sound cue ${cue} in CinematicIntro`);
  }
  assert.equal(introSrc.includes('Skip Intro'), true);
  assert.equal(introSrc.includes('onError'), true);

  const heroSrc = await fs.readFile(
    path.join(repoRoot, 'src/components/home/HeroSection.jsx'),
    'utf8'
  );
  assert.equal(heroSrc.includes('Replay Intro'), true);
  assert.equal(heroSrc.includes('onError'), true);
  assert.equal(heroSrc.includes("playSound('uiClick')"), true);

  const homeSrc = await fs.readFile(
    path.join(repoRoot, 'src/pages/Home/HomePage.jsx'),
    'utf8'
  );
  for (const section of [
    'DiscoverySection',
    'FeaturedVehiclesSection',
    'TrendingSection',
    'CompareShowcase',
    'AdvisorSection',
    'ToolsSection',
    'FinalCTASection',
  ]) {
    assert.equal(homeSrc.includes(section), true, `Missing preserved section ${section}`);
  }

  const indexHtml = await fs.readFile(path.join(repoRoot, 'index.html'), 'utf8');
  const preloadMatches = indexHtml.match(/rel="preload"[^>]*as="image"/g) || [];
  assert.equal(preloadMatches.length, 1);
  assert.equal(indexHtml.includes('href="/images/hero-supercar.jpg"'), true);
});
