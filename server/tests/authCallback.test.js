import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  clearPostAuthRedirect,
  consumePostAuthRedirect,
  parseAuthCallbackParams,
  sanitizeRedirectPath,
  savePostAuthRedirect,
} from '../../src/utils/authRedirect.js';
import {
  createRememberMeStorageAdapter,
  getAuthPersistenceMode,
  setAuthPersistenceMode,
} from '../../src/services/supabase/sessionStorage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');

test('G1: AuthContext signup, resend verification, and magic link dynamically target window.location.origin/auth/callback', async () => {
  const authContextSrc = await fs.readFile(
    path.join(repoRoot, 'src/context/AuthContext.jsx'),
    'utf8'
  );

  // Must dynamically construct /auth/callback from window.location.origin
  const matches = authContextSrc.match(
    /emailRedirectTo:\s*`\$\{window\.location\.origin\}\/auth\/callback`/g
  );
  assert.ok(
    matches && matches.length >= 3,
    'Expected signUpWithEmail, signInWithMagicLink, and resendVerificationEmail to use `${window.location.origin}/auth/callback`'
  );

  // Must never hardcode localhost or mobile LAN IP in frontend AuthContext
  assert.equal(authContextSrc.includes('localhost:'), false);
  assert.equal(authContextSrc.includes('192.168.'), false);
});

test('G2: parseAuthCallbackParams handles implicit, PKCE, token_hash, error, missing params, and blocks token leakage', () => {
  const implicit = parseAuthCallbackParams({
    search: '',
    hash: '#access_token=secret_access_123&refresh_token=secret_refresh_456&type=signup',
  });
  assert.equal(implicit.hasImplicitSessionParams, true);
  assert.equal(implicit.hasCallbackParams, true);
  assert.equal(implicit.type, 'signup');
  assert.equal(implicit.hasAuthError, false);
  assert.equal(JSON.stringify(implicit).includes('secret_access_123'), false);
  assert.equal(JSON.stringify(implicit).includes('secret_refresh_456'), false);

  const pkce = parseAuthCallbackParams({
    search: '?code=pkce_code_xyz&next=/wishlist',
    hash: '',
  });
  assert.equal(pkce.code, 'pkce_code_xyz');
  assert.equal(pkce.hasCallbackParams, true);
  assert.equal(pkce.nextPath, '/wishlist');

  const otpHash = parseAuthCallbackParams({
    search: '?token_hash=hash_val&type=signup',
    hash: '',
  });
  assert.equal(otpHash.tokenHash, 'hash_val');
  assert.equal(otpHash.type, 'signup');
  assert.equal(otpHash.hasCallbackParams, true);

  const expiredErr = parseAuthCallbackParams({
    search: '',
    hash: '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid',
  });
  assert.equal(expiredErr.hasAuthError, true);
  assert.equal(expiredErr.errorCode, 'otp_expired');
  assert.match(expiredErr.friendlyErrorMessage, /expired/i);

  const missing = parseAuthCallbackParams({ search: '', hash: '' });
  assert.equal(missing.hasAuthError, false);
  assert.equal(missing.hasCallbackParams, false);

  const openRedirectAttempt = parseAuthCallbackParams({
    search: '?code=ok&next=https://evil.example/phish',
    hash: '',
  });
  assert.equal(openRedirectAttempt.nextPath, '/');

  assert.equal(sanitizeRedirectPath('/auth/callback', '/'), '/');
});

test('G3: savePostAuthRedirect and consumePostAuthRedirect preserve protected destination safely and default to /', () => {
  const store = new Map();
  const prevWindow = globalThis.window;

  globalThis.window = {
    sessionStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
  };

  try {
    // Default without stored redirect returns homepage '/'
    clearPostAuthRedirect();
    assert.equal(consumePostAuthRedirect('/'), '/');

    // Protected route preserved and consumed once
    savePostAuthRedirect('/wishlist?filter=ev');
    assert.equal(consumePostAuthRedirect('/'), '/wishlist?filter=ev');
    assert.equal(consumePostAuthRedirect('/'), '/');

    // Open redirects or auth pages cannot hijack post-callback redirect
    savePostAuthRedirect('https://attacker.test/steal');
    assert.equal(consumePostAuthRedirect('/'), '/');

    savePostAuthRedirect('/login');
    assert.equal(consumePostAuthRedirect('/'), '/');
  } finally {
    globalThis.window = prevWindow;
  }
});

test('G4: AppRouter wires public /auth/callback route cleanly without ProtectedRoute guard', async () => {
  const routerSrc = await fs.readFile(
    path.join(repoRoot, 'src/routes/AppRouter.jsx'),
    'utf8'
  );
  assert.match(
    routerSrc,
    /<Route path=\{ROUTES\.AUTH_CALLBACK\} element=\{<AuthCallbackPage \/>\} \/>/
  );
});

function createMockWebStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
    dump: () => Object.fromEntries(data.entries()),
  };
}

test('G5: Remember Me storage adapter dynamically switches between localStorage and sessionStorage without duplicating clients', () => {
  const local = createMockWebStorage();
  const session = createMockWebStorage();
  const mockEnv = { localStorage: local, sessionStorage: session };
  const adapter = createRememberMeStorageAdapter(() => mockEnv);

  // Default mode is persistent ('local')
  assert.equal(getAuthPersistenceMode(mockEnv), 'local');
  adapter.setItem('sb-test-auth-token', '{"access_token":"abc"}');
  assert.equal(local.getItem('sb-test-auth-token'), '{"access_token":"abc"}');
  assert.equal(session.getItem('sb-test-auth-token'), null);

  // Unchecking Remember Me routes storage strictly to sessionStorage and strips local copy
  setAuthPersistenceMode('session', mockEnv);
  assert.equal(getAuthPersistenceMode(mockEnv), 'session');
  adapter.setItem('sb-test-auth-token', '{"access_token":"def"}');
  assert.equal(session.getItem('sb-test-auth-token'), '{"access_token":"def"}');
  assert.equal(local.getItem('sb-test-auth-token'), null);
  assert.equal(adapter.getItem('sb-test-auth-token'), '{"access_token":"def"}');

  // Re-checking Remember Me restores localStorage persistence and cleans session copy
  setAuthPersistenceMode('local', mockEnv);
  assert.equal(getAuthPersistenceMode(mockEnv), 'local');
  adapter.setItem('sb-test-auth-token', '{"access_token":"ghi"}');
  assert.equal(local.getItem('sb-test-auth-token'), '{"access_token":"ghi"}');
  assert.equal(session.getItem('sb-test-auth-token'), null);

  // removeItem wipes both storages on signOut
  adapter.removeItem('sb-test-auth-token');
  assert.equal(local.getItem('sb-test-auth-token'), null);
  assert.equal(session.getItem('sb-test-auth-token'), null);
});

test('G6: Google OAuth integration uses Supabase signInWithOAuth without secrets and Remember Me UI is wired on LoginForm', async () => {
  const authContextSrc = await fs.readFile(
    path.join(repoRoot, 'src/context/AuthContext.jsx'),
    'utf8'
  );
  const loginFormSrc = await fs.readFile(
    path.join(repoRoot, 'src/components/auth/LoginForm.jsx'),
    'utf8'
  );
  const registerFormSrc = await fs.readFile(
    path.join(repoRoot, 'src/components/auth/RegisterForm.jsx'),
    'utf8'
  );

  assert.match(authContextSrc, /signInWithOAuth\(\s*\{\s*provider:\s*'google'/s);
  assert.match(authContextSrc, /redirectTo:\s*`\$\{window\.location\.origin\}\/auth\/callback`/);
  assert.equal(authContextSrc.includes('CLIENT_SECRET'), false);
  assert.equal(loginFormSrc.includes('GoogleAuthButton'), false);
  assert.equal(registerFormSrc.includes('GoogleAuthButton'), false);
  assert.equal(loginFormSrc.includes('id="login-remember-me"'), true);
});

test('G7: Supabase signUp sends dynamic window.location.origin/auth/callback in outgoing redirect_to query for both PC and mobile origins', async () => {
  const { createClient } = await import('@supabase/supabase-js');
  const prevWindow = globalThis.window;
  const capturedUrls = [];

  const mockFetch = async (url) => {
    capturedUrls.push(String(url));
    return new Response(
      JSON.stringify({
        id: '00000000-0000-0000-0000-000000000001',
        email: 'mobile-test@example.com',
        identities: [{ id: 'id-1' }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  try {
    for (const origin of ['http://localhost:5173', 'http://192.168.31.227:5173']) {
      globalThis.window = {
        location: { origin },
        localStorage: createMockWebStorage(),
        sessionStorage: createMockWebStorage(),
      };
      const client = createClient('https://pjomgwkllfzyfibixcvs.supabase.co', 'public-anon-test-key', {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
        global: { fetch: mockFetch },
      });

      await client.auth.signUp({
        email: 'mobile-test@example.com',
        password: 'StrongPassword1!',
        options: {
          data: { full_name: 'Mobile User' },
          emailRedirectTo: `${globalThis.window.location.origin}/auth/callback`,
        },
      });
    }

    assert.equal(capturedUrls.length, 2);
    const pcReq = new URL(capturedUrls[0]);
    const mobileReq = new URL(capturedUrls[1]);
    assert.equal(pcReq.pathname, '/auth/v1/signup');
    assert.equal(pcReq.searchParams.get('redirect_to'), 'http://localhost:5173/auth/callback');
    assert.equal(mobileReq.pathname, '/auth/v1/signup');
    assert.equal(mobileReq.searchParams.get('redirect_to'), 'http://192.168.31.227:5173/auth/callback');
  } finally {
    globalThis.window = prevWindow;
  }
});

test('G8: Signup flow files contain zero hardcoded localhost or LAN IP URLs and pass emailRedirectTo directly to signUp', async () => {
  const signupFlowFiles = [
    'src/components/auth/RegisterForm.jsx',
    'src/pages/Auth/RegisterPage.jsx',
    'src/pages/Auth/AuthCallbackPage.jsx',
    'src/context/AuthContext.jsx',
    'src/services/supabase/client.js',
    'src/utils/authRedirect.js',
  ];

  for (const relPath of signupFlowFiles) {
    const content = await fs.readFile(path.join(repoRoot, relPath), 'utf8');
    assert.equal(
      /http:\/\/(?:localhost|127\.0\.0\.1|192\.168\.)/i.test(content),
      false,
      `Found hardcoded localhost/LAN URL in ${relPath}`
    );
  }

  const authContextSrc = await fs.readFile(
    path.join(repoRoot, 'src/context/AuthContext.jsx'),
    'utf8'
  );
  assert.match(
    authContextSrc,
    /supabase\.auth\.signUp\(\{[\s\S]*?emailRedirectTo:\s*`\$\{window\.location\.origin\}\/auth\/callback`/
  );
});
