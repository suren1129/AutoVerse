import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import {
  sanitizeSoundPreviews,
  validateEmailCampaignPayload,
  validateManufacturerPayload,
  validateUploadedAudio,
  validateUploadedImage,
  validateVehiclePayload,
} from '../src/utils/adminValidators.js';
import {
  executeEmailCampaign,
  renderEmailHtml,
  resolveEligibleRecipients,
} from '../src/services/resendService.js';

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

function createMockSupabase({
  tokenUsers = {},
  adminRoles = {},
  tables = {},
} = {}) {
  return {
    auth: {
      admin: {
        listUsers: async () => ({
          data: { users: Object.values(tokenUsers) },
          error: null,
        }),
        getUserById: async (id) => ({
          data: {
            user: Object.values(tokenUsers).find((u) => u.id === id) || null,
          },
          error: null,
        }),
        updateUserById: async (id, patch) => ({
          data: { user: { id, ...patch } },
          error: null,
        }),
        deleteUser: async (id) => {
          const entry = Object.entries(tokenUsers).find(([, u]) => u.id === id);
          if (!entry) {
            return { data: null, error: { message: 'User not found' } };
          }
          delete tokenUsers[entry[0]];
          return { data: { user: null }, error: null };
        },
      },
      getUser: async (jwt) => {
        const user = tokenUsers[jwt] || null;
        return user
          ? { data: { user }, error: null }
          : { data: { user: null }, error: { message: 'Invalid JWT' } };
      },
    },
    storage: {
      listBuckets: async () => ({ data: [{ id: 'vehicle-images', name: 'vehicle-images' }], error: null }),
    },
    from(tableName) {
      const rows = tables[tableName] || [];
      const state = { filters: [], limitVal: null };

      const execute = async () => {
        let out = [...rows];
        for (const f of state.filters) {
          out = out.filter((r) => f(r));
        }
        if (state.limitVal) out = out.slice(0, state.limitVal);
        return { data: out, count: out.length, error: null };
      };

      const chain = {
        select: () => chain,
        eq: (col, val) => {
          state.filters.push((r) => r[col] === val);
          return chain;
        },
        neq: (col, val) => {
          state.filters.push((r) => r[col] !== val);
          return chain;
        },
        or: () => chain,
        ilike: () => chain,
        order: () => chain,
        range: () => chain,
        limit: (n) => {
          state.limitVal = n;
          return chain;
        },
        maybeSingle: async () => {
          if (tableName === 'admin_roles') {
            const matchFilter = state.filters[0];
            const found = Object.values(adminRoles).find((r) =>
              matchFilter ? matchFilter(r) : false
            );
            return { data: found || null, error: null };
          }
          const res = await execute();
          return { data: res.data[0] || null, error: null };
        },
        single: async () => {
          const res = await execute();
          return { data: res.data[0] || null, error: null };
        },
        insert: (payload) => ({
          select: () => ({
            single: async () => {
              const row = { id: 'generated-uuid-1', ...payload };
              rows.push(row);
              return { data: row, error: null };
            },
          }),
          then: (fn) => {
            rows.push(payload);
            return Promise.resolve({ data: [payload], error: null }).then(fn);
          },
        }),
        update: (patch) => ({
          eq: async (col, val) => {
            rows.forEach((r) => {
              if (r[col] === val) Object.assign(r, patch);
            });
            return { data: null, error: null };
          },
        }),
        delete: () => ({
          eq: async () => ({ data: null, error: null }),
        }),
        then: (resolve, reject) => execute().then(resolve, reject),
      };
      return chain;
    },
  };
}

test('E1: Admin endpoints reject unauthenticated requests with 401', async () => {
  const mockSb = createMockSupabase();
  const srv = await startTestServer({ supabaseClientOverride: mockSb });
  try {
    const res = await fetch(`${srv.baseUrl}/api/admin/dashboard`);
    assert.equal(res.status, 401);
  } finally {
    await srv.close();
  }
});

test('E2: Non-admin customer tokens are rejected with 403 even with spoofed headers/body', async () => {
  const mockSb = createMockSupabase({
    tokenUsers: {
      'cust-jwt': {
        id: '11111111-1111-1111-1111-111111111111',
        email: 'customer@example.com',
        app_metadata: { role: 'customer' },
        user_metadata: { role: 'admin', full_name: 'Sneaky Customer' },
      },
    },
  });
  const srv = await startTestServer({ supabaseClientOverride: mockSb });
  try {
    const res = await fetch(`${srv.baseUrl}/api/admin/vehicles`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer cust-jwt',
        'Content-Type': 'application/json',
        'X-Admin-Role': 'admin',
      },
      body: JSON.stringify({ role: 'admin', name: 'Fake Car' }),
    });
    assert.equal(res.status, 403);
  } finally {
    await srv.close();
  }
});

test('E3: Verified admin JWT grants access to /api/admin/me and /api/admin/dashboard', async () => {
  const adminId = '22222222-2222-2222-2222-222222222222';
  const mockSb = createMockSupabase({
    tokenUsers: {
      'admin-jwt': {
        id: adminId,
        email: 'admin@example.com',
        email_confirmed_at: '2026-01-01T00:00:00Z',
        created_at: '2026-01-01T00:00:00Z',
        app_metadata: { role: 'admin' },
        user_metadata: { full_name: 'Admin User' },
      },
    },
    adminRoles: {
      [adminId]: { user_id: adminId, role: 'admin', is_active: true },
    },
    tables: {
      vehicles: [
        { id: 'v1', vehicle_type: 'car', category: 'SUV', is_active: true, status: 'published' },
        { id: 'v2', vehicle_type: 'bike', category: 'Sport', is_active: false, status: 'draft' },
      ],
      manufacturers: [{ id: 'm1', name: 'Tata', slug: 'tata' }],
      admin_audit_logs: [],
    },
  });

  const srv = await startTestServer({ supabaseClientOverride: mockSb });
  try {
    const meRes = await fetch(`${srv.baseUrl}/api/admin/me`, {
      headers: { Authorization: 'Bearer admin-jwt' },
    });
    assert.equal(meRes.status, 200);
    const meData = await meRes.json();
    assert.equal(meData.isAdmin, true);

    const dashRes = await fetch(`${srv.baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: 'Bearer admin-jwt' },
    });
    assert.equal(dashRes.status, 200);
    const dashData = await dashRes.json();
    assert.equal(dashData.stats.totalVehicles, 2);
    assert.equal(dashData.stats.publishedVehicles, 1);
    assert.equal(dashData.stats.draftVehicles, 1);
  } finally {
    await srv.close();
  }
});

test('E4: Deleting a vehicle referenced by wishlists or comparisons returns 409 conflict', async () => {
  const adminId = '22222222-2222-2222-2222-222222222222';
  const vehId = '33333333-3333-3333-3333-333333333333';
  const mockSb = createMockSupabase({
    tokenUsers: {
      'admin-jwt': {
        id: adminId,
        email: 'admin@example.com',
        app_metadata: { role: 'admin' },
      },
    },
    adminRoles: {
      [adminId]: { user_id: adminId, role: 'admin', is_active: true },
    },
    tables: {
      vehicles: [{ id: vehId, name: 'Tata Nexon', slug: 'tata-nexon' }],
      wishlists: [{ id: 'w1', vehicle_id: vehId }],
      saved_comparison_vehicles: [],
    },
  });

  const srv = await startTestServer({ supabaseClientOverride: mockSb });
  try {
    const res = await fetch(`${srv.baseUrl}/api/admin/vehicles/${vehId}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer admin-jwt' },
    });
    assert.equal(res.status, 409);
    const data = await res.json();
    assert.equal(data.error.code, 'VEHICLE_REFERENCED');
  } finally {
    await srv.close();
  }
});

test('E5: Deleting a manufacturer with associated vehicles returns 409 conflict', async () => {
  const adminId = '22222222-2222-2222-2222-222222222222';
  const mfgId = '44444444-4444-4444-4444-444444444444';
  const mockSb = createMockSupabase({
    tokenUsers: {
      'admin-jwt': {
        id: adminId,
        email: 'admin@example.com',
        app_metadata: { role: 'admin' },
      },
    },
    adminRoles: {
      [adminId]: { user_id: adminId, role: 'admin', is_active: true },
    },
    tables: {
      manufacturers: [{ id: mfgId, name: 'Tata', slug: 'tata' }],
      vehicles: [{ id: 'v1', manufacturer_id: mfgId }],
    },
  });

  const srv = await startTestServer({ supabaseClientOverride: mockSb });
  try {
    const res = await fetch(`${srv.baseUrl}/api/admin/manufacturers/${mfgId}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer admin-jwt' },
    });
    assert.equal(res.status, 409);
    const data = await res.json();
    assert.equal(data.error.code, 'MANUFACTURER_HAS_VEHICLES');
  } finally {
    await srv.close();
  }
});

test('E6: Validators check vehicle, manufacturer, email payloads and image magic bytes', () => {
  const validVeh = validateVehiclePayload({
    name: 'Test SUV',
    manufacturerId: '44444444-4444-4444-4444-444444444444',
    vehicleType: 'car',
    category: 'SUV',
    fuelType: 'Petrol',
    startingPrice: 950000,
    status: 'draft',
  });
  assert.equal(validVeh.isValid, true);
  assert.equal(validVeh.data.is_active, false);

  const badMfg = validateManufacturerPayload({ name: '' });
  assert.equal(badMfg.isValid, false);

  const spoofedImg = validateUploadedImage(
    Buffer.from('<script>alert(1)</script>'),
    'image/png',
    'evil.png'
  );
  assert.equal(spoofedImg.isValid, false);

  const validPng = validateUploadedImage(
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    'image/png',
    'nexon.png'
  );
  assert.equal(validPng.isValid, true);
  assert.equal(validPng.extension, 'png');

  const badEmail = validateEmailCampaignPayload({
    subject: 'Promo',
    templateKey: 'new_vehicle',
    campaignType: 'transactional',
    audienceType: 'opted_in_all',
    bodyText: 'Hello',
  });
  assert.equal(badEmail.isValid, false);
});

test('E7: Email campaign strictly enforces marketing consent, renders unsubscribe URL, and supports Resend', async () => {
  const optedInId = '55555555-5555-5555-5555-555555555555';
  const optedOutId = '66666666-6666-6666-6666-666666666666';

  const mockSb = createMockSupabase({
    tokenUsers: {
      t1: { id: optedInId, email: 'optedin@example.com' },
      t2: { id: optedOutId, email: 'optedout@example.com' },
    },
    tables: {
      user_preferences: [
        {
          id: 'p1',
          user_id: optedInId,
          marketing_opt_in: true,
          communication_topics: ['new_vehicles'],
          unsubscribe_token: '77777777-7777-7777-7777-777777777777',
          unsubscribed_at: null,
        },
        {
          id: 'p2',
          user_id: optedOutId,
          marketing_opt_in: false,
          communication_topics: ['new_vehicles'],
          unsubscribe_token: '88888888-8888-8888-8888-888888888888',
          unsubscribed_at: null,
        },
      ],
      admin_email_campaigns: [],
      admin_audit_logs: [],
    },
  });

  const recipients = await resolveEligibleRecipients(mockSb, {
    audienceType: 'opted_in_all',
    campaignType: 'marketing',
  });
  assert.equal(recipients.length, 1);
  assert.equal(recipients[0].email, 'optedin@example.com');

  const html = renderEmailHtml({
    templateKey: 'new_vehicle',
    headline: 'New Launch',
    bodyText: 'Check out the latest arrival.',
    campaignType: 'marketing',
    unsubscribeToken: recipients[0].unsubscribeToken,
  });
  assert.match(html, /\/unsubscribe\?token=77777777-7777-7777-7777-777777777777/);

  const prevResend = process.env.RESEND_API_KEY;
  process.env.RESEND_API_KEY = 're_test_dummy_key';
  try {
    const sentTo = [];
    const result = await executeEmailCampaign({
      supabase: mockSb,
      adminUser: { id: 'admin-1', email: 'admin@example.com' },
      payload: {
        subject: 'New Launch',
        templateKey: 'new_vehicle',
        campaignType: 'marketing',
        audienceType: 'opted_in_all',
        headline: 'New Launch',
        bodyText: 'Check out the latest arrival.',
        ctaLabel: 'View Cars',
        ctaPath: '/cars',
        topic: '',
        recipientEmail: '',
        idempotencyKey: 'idem-test-1',
      },
      fetchImpl: async (_url, init) => {
        const parsed = JSON.parse(init.body);
        sentTo.push(...parsed.to);
        return new Response(JSON.stringify({ id: 're_msg_123' }), { status: 200 });
      },
    });
    assert.deepEqual(sentTo, ['optedin@example.com']);
    assert.equal(result.campaign.sent_count, 1);
    assert.equal(result.campaign.status, 'sent');
  } finally {
    if (prevResend !== undefined) process.env.RESEND_API_KEY = prevResend;
    else delete process.env.RESEND_API_KEY;
  }
});

test('E8: Public unsubscribe endpoint updates marketing_opt_in by unsubscribe token', async () => {
  const token = '99999999-9999-9999-9999-999999999999';
  const prefsRows = [
    {
      id: 'pref-row-1',
      unsubscribe_token: token,
      marketing_opt_in: true,
      unsubscribed_at: null,
    },
  ];
  const mockSb = createMockSupabase({
    tables: { user_preferences: prefsRows },
  });

  const srv = await startTestServer({ supabaseClientOverride: mockSb });
  try {
    const res = await fetch(`${srv.baseUrl}/api/public/unsubscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.unsubscribed, true);
    assert.equal(prefsRows[0].marketing_opt_in, false);
    assert.ok(prefsRows[0].unsubscribed_at);
  } finally {
    await srv.close();
  }
});

test('E9: Admin DELETE /api/admin/users/:id deletes customer accounts safely and blocks self or admin deletion', async () => {
  const adminId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  const otherAdminId = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  const custId = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
  const auditLogs = [];

  const mockSb = createMockSupabase({
    tokenUsers: {
      adminJwt: { id: adminId, email: 'admin@autoverse.in', app_metadata: { role: 'admin' } },
      otherAdminJwt: { id: otherAdminId, email: 'admin2@autoverse.in', app_metadata: {} },
      custJwt: { id: custId, email: 'cust@autoverse.in', app_metadata: { role: 'customer' } },
    },
    adminRoles: {
      [adminId]: { user_id: adminId, role: 'admin', is_active: true },
      [otherAdminId]: { user_id: otherAdminId, role: 'admin', is_active: true },
    },
    tables: {
      admin_audit_logs: auditLogs,
    },
  });

  const srv = await startTestServer({ supabaseClientOverride: mockSb });
  try {
    // Non-admin caller blocked
    const forbiddenRes = await fetch(`${srv.baseUrl}/api/admin/users/${custId}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer custJwt' },
    });
    assert.equal(forbiddenRes.status, 403);

    // Self-delete blocked
    const selfRes = await fetch(`${srv.baseUrl}/api/admin/users/${adminId}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer adminJwt' },
    });
    assert.equal(selfRes.status, 400);

    // Deleting another admin (promoted via admin_roles table) blocked
    const adminTargetRes = await fetch(`${srv.baseUrl}/api/admin/users/${otherAdminId}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer adminJwt' },
    });
    assert.equal(adminTargetRes.status, 403);

    // Deleting regular customer succeeds and writes audit trail
    const okRes = await fetch(`${srv.baseUrl}/api/admin/users/${custId}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer adminJwt' },
    });
    assert.equal(okRes.status, 200);
    const body = await okRes.json();
    assert.equal(body.deleted, true);
    assert.equal(body.id, custId);
    assert.equal(body.email, 'cust@autoverse.in');
    assert.equal(auditLogs.some((l) => l.action === 'user.delete' && l.entity_id === custId), true);
  } finally {
    await srv.close();
  }
});

test('E10: Audio binary validator and vehicle soundPreviews sanitizer enforce formats and safe URLs', () => {
  // Valid RIFF..WAVE header passes
  const wavHeader = Buffer.from('RIFF\x24\x00\x00\x00WAVEfmt ', 'ascii');
  const okWav = validateUploadedAudio(wavHeader, 'audio/wav', 'exhaust-note.wav');
  assert.equal(okWav.isValid, true);
  assert.equal(okWav.extension, 'wav');

  // Valid ID3 MP3 header passes
  const mp3Header = Buffer.from('ID3\x03\x00\x00\x00\x00\x00\x00', 'ascii');
  const okMp3 = validateUploadedAudio(mp3Header, 'audio/mpeg', 'idle.mp3');
  assert.equal(okMp3.isValid, true);
  assert.equal(okMp3.extension, 'mp3');

  // Spoofed binary rejected even with audio/mpeg Content-Type
  const fakeAudio = validateUploadedAudio(Buffer.from('not-real-audio'), 'audio/mpeg', 'evil.mp3');
  assert.equal(fakeAudio.isValid, false);

  const sanitized = sanitizeSoundPreviews({
    engineIgnition: 'https://cdn.example.com/vehicle-audio/start.mp3',
    engineIdle: '/audio/previews/engine-idle.wav',
    exhaustNote: 'javascript:alert(1)',
    unknownField: 'https://cdn.example.com/other.mp3',
  });
  assert.equal(sanitized.engineIgnition, 'https://cdn.example.com/vehicle-audio/start.mp3');
  assert.equal(sanitized.engineIdle, '/audio/previews/engine-idle.wav');
  assert.equal(sanitized.exhaustNote, undefined);
  assert.equal(sanitized.unknownField, undefined);

  const payloadValidation = validateVehiclePayload(
    {
      name: 'Tata Safari Dark',
      slug: 'tata-safari-dark',
      manufacturerId: '11111111-1111-1111-1111-111111111111',
      vehicleType: 'car',
      category: 'SUV',
      fuelType: 'Diesel',
      startingPrice: 2299000,
      specifications: {
        engine: '2.0L Kryotec Diesel',
        soundPreviews: {
          engineIdle: 'https://cdn.example.com/safari-idle.wav',
          exhaustNote: 'https://cdn.example.com/safari-exhaust.mp3',
        },
      },
    },
    { isPartial: false }
  );
  assert.equal(payloadValidation.isValid, true);
  assert.equal(
    payloadValidation.data.specifications.soundPreviews.engineIdle,
    'https://cdn.example.com/safari-idle.wav'
  );
});
