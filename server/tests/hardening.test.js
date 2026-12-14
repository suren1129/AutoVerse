import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { validateServerEnvironment } from '../src/config/env.js';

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

test('D1: API responses include security headers and hide X-Powered-By', async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-powered-by'), null);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
    assert.equal(res.headers.get('cache-control'), 'no-store');

    const body = await res.json();
    assert.deepEqual(body, { status: 'ok', service: 'autoverse-advisor-api' });
  } finally {
    await srv.close();
  }
});

test('D2: CORS grants allowed origins and omits Access-Control-Allow-Origin for blocked origins', async () => {
  const srv = await startTestServer({
    allowedOriginsOverride: ['https://autoverse-prod.example'],
  });
  try {
    const allowedRes = await fetch(`${srv.baseUrl}/api/advisor/status`, {
      headers: { Origin: 'https://autoverse-prod.example' },
    });
    assert.equal(allowedRes.status, 200);
    assert.equal(
      allowedRes.headers.get('access-control-allow-origin'),
      'https://autoverse-prod.example'
    );

    const blockedRes = await fetch(`${srv.baseUrl}/api/advisor/status`, {
      headers: { Origin: 'https://untrusted-origin.example' },
    });
    assert.equal(blockedRes.headers.get('access-control-allow-origin'), null);
  } finally {
    await srv.close();
  }
});

test('D3: 5xx error handler strips raw exception messages even when err.code is present', async () => {
  const leakedPhrase = 'SENSITIVE_INTERNAL_URL_AND_KEY_FRAGMENT';
  const srv = await startTestServer({
    aiConfigReader: () => ({
      provider: 'nvidia',
      isConfigured: true,
      apiKey: 'dummy',
      model: 'test/nemotron-model',
      timeoutMs: 5000,
    }),
    aiGenerator: async () => {
      const err = new Error(`Upstream crash containing ${leakedPhrase}`);
      err.statusCode = 502;
      err.code = 'UPSTREAM_CRASH';
      throw err;
    },
  });
  try {
    const res = await fetch(`${srv.baseUrl}/api/advisor/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Suggest a car under 15 lakh' }),
    });
    assert.equal(res.status, 502);
    const raw = await res.text();
    assert.equal(raw.includes(leakedPhrase), false);
    const parsed = JSON.parse(raw);
    assert.equal(parsed.error.code, 'UPSTREAM_CRASH');
  } finally {
    await srv.close();
  }
});

test('D4: Payload exceeding 64kb is rejected with 413 PAYLOAD_TOO_LARGE', async () => {
  const srv = await startTestServer();
  try {
    const oversized = JSON.stringify({ message: 'x'.repeat(80_000) });
    const res = await fetch(`${srv.baseUrl}/api/advisor/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: oversized,
    });
    assert.equal(res.status, 413);
    const data = await res.json();
    assert.equal(data.error.code, 'PAYLOAD_TOO_LARGE');
  } finally {
    await srv.close();
  }
});

test('D5: validateServerEnvironment detects invalid PORT and strips invalid CLIENT_ORIGIN safely', () => {
  const prevPort = process.env.PORT;
  const prevOrigin = process.env.CLIENT_ORIGIN;
  const prevSecret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    process.env.PORT = '99999';
    process.env.CLIENT_ORIGIN = 'not-a-url, https://valid.example/';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'dummy-do-not-print';

    const report = validateServerEnvironment();
    assert.equal(report.ok, false);
    assert.ok(report.errors.some((e) => e.includes('PORT')));
    assert.deepEqual(report.allowedOrigins, ['https://valid.example']);
    assert.equal(JSON.stringify(report).includes('dummy-do-not-print'), false);
  } finally {
    if (prevPort !== undefined) process.env.PORT = prevPort;
    else delete process.env.PORT;
    if (prevOrigin !== undefined) process.env.CLIENT_ORIGIN = prevOrigin;
    else delete process.env.CLIENT_ORIGIN;
    if (prevSecret !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevSecret;
    else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});
