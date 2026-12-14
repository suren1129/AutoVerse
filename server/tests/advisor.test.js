import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import {
  getTrustedCatalog,
  loadActiveTrustedCatalog,
  toCompactGroundingVehicle,
} from '../src/services/datasetService.js';
import {
  resetSupabaseAdminClientForTests,
  validateServerSupabaseConfig,
} from '../src/config/supabaseAdmin.js';
import {
  buildGroundedResponse,
  getGroundedCandidates,
} from '../src/services/recommendationService.js';

function startTestServer(appOptions = {}) {
  const app = createApp(appOptions);
  const server = http.createServer(app);
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${port}`,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
}

// ============================================================================
// A. Recommendation Grounding Tests
// ============================================================================

test('A1: Car recommendation under ₹15 lakh enforces budget and car category', () => {
  const result = getGroundedCandidates('Suggest a comfortable SUV under ₹15 lakh for my family.');
  assert.ok(result.eligibleVehicles.length > 0);
  for (const v of result.eligibleVehicles) {
    assert.equal(v.vehicleType, 'car');
    assert.ok(v.price <= 1_500_000, `${v.name} exceeded ₹15L`);
  }
});

test('A2: Motorcycle recommendation returns only bikes', () => {
  const result = getGroundedCandidates('I need a fuel-efficient bike for daily office commuting.');
  assert.ok(result.eligibleVehicles.length > 0);
  for (const v of result.eligibleVehicles) {
    assert.equal(v.vehicleType, 'bike');
  }
});

test('A3: Rejects unknown/hallucinated vehicle identifiers from AI output', () => {
  const groundingResult = getGroundedCandidates('Suggest an SUV under ₹15 lakh');
  const validCar = groundingResult.eligibleVehicles[0];

  const response = buildGroundedResponse({
    mode: 'live',
    aiPayload: {
      reply: 'Test reply',
      recommendations: [
        { slug: 'hallucinated-super-suv-2099', categoryLabel: 'Best budget fit', reason: 'Fake car' },
        { slug: validCar.slug, categoryLabel: 'Best budget fit', reason: 'Fits budget' },
      ],
    },
    groundingResult,
  });

  assert.equal(response.rejectedIdentifiersCount, 1);
  assert.equal(response.recommendations.length, 1);
  assert.equal(response.recommendations[0].slug, validCar.slug);
});

test('A4: Rejects out-of-budget vehicle even if AI picks a real catalog slug', () => {
  const groundingResult = getGroundedCandidates('Suggest a car under ₹10 lakh');
  const response = buildGroundedResponse({
    mode: 'live',
    aiPayload: {
      reply: 'Test reply',
      recommendations: [
        { slug: 'porsche-911-carrera', categoryLabel: 'Best performance fit', reason: 'Expensive' },
      ],
    },
    groundingResult,
  });

  assert.ok(response.rejectedIdentifiersCount >= 1);
  for (const rec of response.recommendations) {
    assert.ok(rec.vehicle.price <= 1_000_000);
  }
});

test('A5: Returns zero recommendations when no vehicle matches strict budget', () => {
  const result = getGroundedCandidates('Suggest a car under ₹1 lakh');
  assert.equal(result.eligibleVehicles.length, 0);
  const response = buildGroundedResponse({
    mode: 'demo',
    aiPayload: null,
    groundingResult: result,
  });
  assert.equal(response.recommendations.length, 0);
  assert.match(response.reply, /No vehicles/i);
});

test('A6: Handles missing specifications without inventing fields', () => {
  const harrierEv = getTrustedCatalog().find((v) => v.slug === 'tata-harrier-ev');
  assert.ok(harrierEv);
  const compact = toCompactGroundingVehicle(harrierEv);
  assert.equal(compact.startingPriceInr, harrierEv.price);
  assert.equal(compact.isDemonstrationRecord, true);
});

// ============================================================================
// B. API Endpoint, Validation, Rate-Limit, Timeout & Security Tests
// ============================================================================

test('B1: Valid chat request in demo mode returns 200 and grounded vehicles', async () => {
  const srv = await startTestServer({
    aiConfigReader: () => ({ provider: 'nvidia', isConfigured: false, apiKeyConfigured: false, modelConfigured: false, apiKey: '', model: '', timeoutMs: 5000 }),
  });
  try {
    const res = await fetch(`${srv.baseUrl}/api/advisor/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Recommend an electric two-wheeler for city travel',
      }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.mode, 'demo');
    assert.equal(data.isDemoFallback, true);
    assert.ok(data.recommendations.length > 0);
    assert.equal(data.recommendations[0].vehicle.fuelType, 'Electric');
  } finally {
    await srv.close();
  }
});

test('B2: Rejects empty message with 400', async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/advisor/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '   ' }),
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.error.code, 'VALIDATION_ERROR');
  } finally {
    await srv.close();
  }
});

test('B3: Rejects excessively long message with 400', async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/advisor/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'a'.repeat(1200) }),
    });
    assert.equal(res.status, 400);
  } finally {
    await srv.close();
  }
});

test('B4: Rejects invalid preference fields with 400', async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/advisor/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Suggest a vehicle',
        preferences: { vehicleType: 'spaceship', minBudget: 500000, maxBudget: 100000 },
      }),
    });
    assert.equal(res.status, 400);
  } finally {
    await srv.close();
  }
});

test('B5: Rate limiter returns 429 after max requests', async () => {
  const srv = await startTestServer({
    aiConfigReader: () => ({ provider: 'nvidia', isConfigured: false, apiKeyConfigured: false, modelConfigured: false, apiKey: '', model: '', timeoutMs: 5000 }),
    rateLimitOptions: { windowMs: 60000, maxRequests: 2 },
  });
  try {
    for (let i = 0; i < 2; i += 1) {
      const okRes = await fetch(`${srv.baseUrl}/api/advisor/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Suggest a car under 15 lakh' }),
      });
      assert.equal(okRes.status, 200);
    }

    const limitedRes = await fetch(`${srv.baseUrl}/api/advisor/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Suggest a car under 15 lakh' }),
    });
    assert.equal(limitedRes.status, 429);
    const data = await limitedRes.json();
    assert.equal(data.error.code, 'RATE_LIMIT_EXCEEDED');
  } finally {
    await srv.close();
  }
});

test('B6: Handles AI provider unavailable (503) and never exposes API key', async () => {
  const fakeSecret = 'nvapi-SecretTestKeyDoNotExpose12345';
  const srv = await startTestServer({
    aiConfigReader: () => ({ provider: 'nvidia', isConfigured: true, apiKeyConfigured: true, modelConfigured: true, apiKey: fakeSecret, model: 'test/nemotron-model', timeoutMs: 5000 }),
    aiGenerator: async () => {
      const err = new Error('AI recommendation service is temporarily unavailable.');
      err.statusCode = 503;
      err.code = 'AI_UNAVAILABLE';
      throw err;
    },
  });
  try {
    const statusRes = await fetch(`${srv.baseUrl}/api/advisor/status`);
    const statusText = await statusRes.text();
    assert.equal(statusText.includes(fakeSecret), false);

    const chatRes = await fetch(`${srv.baseUrl}/api/advisor/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Suggest a car under 15 lakh' }),
    });
    assert.equal(chatRes.status, 503);
    const chatText = await chatRes.text();
    assert.equal(chatText.includes(fakeSecret), false);
  } finally {
    await srv.close();
  }
});

test('B7: Handles AI provider timeout with 504', async () => {
  const srv = await startTestServer({
    aiConfigReader: () => ({ provider: 'nvidia', isConfigured: true, apiKeyConfigured: true, modelConfigured: true, apiKey: 'test-key', model: 'test/nemotron-model', timeoutMs: 50 }),
    aiGenerator: async () => {
      const err = new Error('AI recommendation request timed out.');
      err.statusCode = 504;
      err.code = 'AI_TIMEOUT';
      throw err;
    },
  });
  try {
    const res = await fetch(`${srv.baseUrl}/api/advisor/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Suggest an adventure bike' }),
    });
    assert.equal(res.status, 504);
    const data = await res.json();
    assert.equal(data.error.code, 'AI_TIMEOUT');
  } finally {
    await srv.close();
  }
});

// ============================================================================
// C. Phase 7 Supabase Catalog Grounding & Config Validation Tests
// ============================================================================

test('C1: validateServerSupabaseConfig handles missing and invalid URLs safely', () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  try {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    resetSupabaseAdminClientForTests();

    const missing = validateServerSupabaseConfig();
    assert.equal(missing.isConfigured, false);
    assert.ok(missing.missingKeys.includes('SUPABASE_URL'));
    assert.ok(missing.missingKeys.includes('SUPABASE_SERVICE_ROLE_KEY'));

    process.env.SUPABASE_URL = 'not-a-valid-url';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'dummy-service-role';
    const invalid = validateServerSupabaseConfig();
    assert.equal(invalid.isConfigured, false);
    assert.ok(invalid.errors.length > 0);
  } finally {
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl;
    else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
    else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    resetSupabaseAdminClientForTests();
  }
});

test('C2: Advisor uses mocked Supabase active catalog when available and falls back on error', async () => {
  const mockSupabase = {
    from() {
      return {
        select() {
          return {
            eq: async () => ({
              data: [
                {
                  id: '00000000-0000-0000-0000-000000000001',
                  legacy_id: 'car-db-test-suv',
                  slug: 'db-test-suv',
                  name: 'DB Test Compact SUV',
                  model: 'Test SUV',
                  vehicle_type: 'car',
                  category: 'SUV',
                  variant: 'ZX',
                  fuel_type: 'Electric',
                  fuel_options: ['Electric'],
                  transmission: 'Automatic',
                  transmission_options: ['Automatic'],
                  seating_capacity: 5,
                  starting_price: 1250000,
                  image_url: '/images/car-ev-suv.jpg',
                  gallery: ['/images/car-ev-suv.jpg'],
                  specifications: { mileageOrRange: '450 km (Sample)' },
                  description: 'Mocked DB record',
                  keywords: ['suv', 'electric'],
                  is_featured: true,
                  is_new: true,
                  is_active: true,
                  is_demo_data: true,
                  manufacturers: { name: 'Tata', slug: 'tata' },
                },
              ],
              error: null,
            }),
          };
        },
      };
    },
  };

  const dbResult = await loadActiveTrustedCatalog({
    supabaseClientOverride: mockSupabase,
  });
  assert.equal(dbResult.catalogSource, 'supabase');
  assert.equal(dbResult.catalog.length, 1);
  assert.equal(dbResult.catalog[0].slug, 'db-test-suv');

  const failingSupabase = {
    from() {
      return {
        select() {
          return {
            eq: async () => ({ data: null, error: { message: 'Connection failed' } }),
          };
        },
      };
    },
  };

  const fallbackResult = await loadActiveTrustedCatalog({
    supabaseClientOverride: failingSupabase,
  });
  assert.equal(fallbackResult.catalogSource, 'local-fallback');
  assert.equal(fallbackResult.catalog.length, getTrustedCatalog().length);
});

test('C3: Advisor API never exposes SUPABASE_SERVICE_ROLE_KEY in /status or errors', async () => {
  const fakeServiceKey = 'sb_service_role_super_secret_do_not_leak';
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = fakeServiceKey;

  const srv = await startTestServer();
  try {
    const statusRes = await fetch(`${srv.baseUrl}/api/advisor/status`);
    const statusText = await statusRes.text();
    assert.equal(statusText.includes(fakeServiceKey), false);
  } finally {
    await srv.close();
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl;
    else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
    else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});
