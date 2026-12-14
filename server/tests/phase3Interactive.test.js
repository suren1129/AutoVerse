import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAX_COMPARE_ITEMS } from '../../src/context/contextInstances.js';
import { calculateEmi } from '../../src/utils/calculators/emiCalculator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');

test('P3-1: Preserves localStorage keys autoverse_compare_v1 & autoverse_wishlist_v1 and 3-vehicle compare limit', async () => {
  assert.equal(MAX_COMPARE_ITEMS, 3);

  const compareSrc = await fs.readFile(
    path.join(repoRoot, 'src/context/CompareContext.jsx'),
    'utf8'
  );
  const wishlistSrc = await fs.readFile(
    path.join(repoRoot, 'src/context/WishlistContext.jsx'),
    'utf8'
  );

  assert.equal(compareSrc.includes("'autoverse_compare_v1'"), true);
  assert.equal(wishlistSrc.includes("'autoverse_wishlist_v1'"), true);
});

test('P3-2: VehicleCard & usePointerTilt restrict 3D tilt/spotlight to fine desktop pointers and trigger cues only on deliberate actions', async () => {
  const tiltSrc = await fs.readFile(
    path.join(repoRoot, 'src/hooks/usePointerTilt.js'),
    'utf8'
  );
  const cardSrc = await fs.readFile(
    path.join(repoRoot, 'src/components/vehicles/VehicleCard.jsx'),
    'utf8'
  );

  assert.equal(tiltSrc.includes('(hover: hover) and (pointer: fine)'), true);
  assert.equal(tiltSrc.includes('prefersReducedMotion'), true);
  assert.equal(cardSrc.includes("playSound(saved ? 'uiClick' : 'wishlistSuccess')"), true);
  assert.equal(cardSrc.includes("playSound('uiClick')"), true);
  // Ensure pointermove never invokes playSound
  assert.equal(tiltSrc.includes('playSound'), false);
});

test('P3-3: VehicleGallery & VehicleDetailsPage wire AnimatePresence, AnimatedCounter, real calculateEmi, and licensed-only engine preview guard', async () => {
  const gallerySrc = await fs.readFile(
    path.join(repoRoot, 'src/components/vehicles/VehicleGallery.jsx'),
    'utf8'
  );
  const detailsSrc = await fs.readFile(
    path.join(repoRoot, 'src/pages/VehicleDetails/VehicleDetailsPage.jsx'),
    'utf8'
  );

  assert.equal(gallerySrc.includes('AnimatePresence'), true);
  assert.equal(gallerySrc.includes("playSound('cinematicWhoosh')"), true);
  assert.equal(detailsSrc.includes('AnimatedCounter'), true);
  assert.equal(detailsSrc.includes('calculateEmi'), true);
  assert.equal(detailsSrc.includes("playSound('vehicleReveal')"), true);
  assert.equal(detailsSrc.includes('SOUND_EFFECTS_REGISTRY.engineStart?.sources'), true);

  // Verify calculateEmi returns consistent non-NaN numbers for sample vehicle price
  const sampleEmi = calculateEmi({
    vehicleType: 'car',
    vehiclePrice: 1200000,
    downPayment: 240000,
    annualInterestRate: 9.2,
    tenureValue: 5,
    tenureUnit: 'years',
  });
  assert.equal(sampleEmi.principal, 960000);
  assert.ok(sampleEmi.monthlyEmi > 19000 && sampleEmi.monthlyEmi < 21000);
});

test('P3-4: ComparePage, PriceComparison, and WishlistPage enhance transitions cleanly without mutating persistence', async () => {
  const comparePageSrc = await fs.readFile(
    path.join(repoRoot, 'src/pages/Compare/ComparePage.jsx'),
    'utf8'
  );
  const priceCompSrc = await fs.readFile(
    path.join(repoRoot, 'src/components/compare/PriceComparison.jsx'),
    'utf8'
  );
  const wishlistPageSrc = await fs.readFile(
    path.join(repoRoot, 'src/pages/Wishlist/WishlistPage.jsx'),
    'utf8'
  );

  assert.equal(comparePageSrc.includes('AnimatePresence'), true);
  assert.equal(priceCompSrc.includes('Lowest Entry Price'), true);
  assert.equal(priceCompSrc.includes('scaleX'), true);
  assert.equal(wishlistPageSrc.includes('AnimatedCounter'), true);
  assert.equal(wishlistPageSrc.includes('AnimatePresence'), true);
});

test('P3-5: AI Advisor components use motion/react, reduced-motion checks, and notification/action cues safely', async () => {
  const advisorPageSrc = await fs.readFile(
    path.join(repoRoot, 'src/pages/Advisor/AdvisorPage.jsx'),
    'utf8'
  );
  const typingSrc = await fs.readFile(
    path.join(repoRoot, 'src/components/advisor/AdvisorTypingIndicator.jsx'),
    'utf8'
  );
  const headerSrc = await fs.readFile(
    path.join(repoRoot, 'src/components/advisor/AdvisorConversationHeader.jsx'),
    'utf8'
  );
  const msgSrc = await fs.readFile(
    path.join(repoRoot, 'src/components/advisor/AdvisorMessage.jsx'),
    'utf8'
  );
  const advCardSrc = await fs.readFile(
    path.join(repoRoot, 'src/components/advisor/AdvisorVehicleCard.jsx'),
    'utf8'
  );

  assert.equal(advisorPageSrc.includes("playSound('notification')"), true);
  assert.equal(typingSrc.includes('prefersReducedMotion'), true);
  assert.equal(headerSrc.includes('prefersReducedMotion'), true);
  assert.equal(msgSrc.includes('m.div'), true);
  assert.equal(advCardSrc.includes("playSound(saved ? 'uiClick' : 'wishlistSuccess')"), true);
});
