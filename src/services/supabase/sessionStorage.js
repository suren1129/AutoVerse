const PERSISTENCE_FLAG_KEY = 'av_auth_persistence_mode';

function safeStorageCall(storage, action) {
  try {
    if (!storage) return null;
    return action(storage);
  } catch {
    return null;
  }
}

function getBrowserStorages(env = typeof window !== 'undefined' ? window : null) {
  return {
    local: env?.localStorage || null,
    session: env?.sessionStorage || null,
  };
}

/**
 * Determines active persistence mode ('local' vs 'session').
 * Checks sessionStorage first so an active unremembered browser tab
 * (including across Google OAuth redirects) always honors session-only storage.
 */
export function getAuthPersistenceMode(env = typeof window !== 'undefined' ? window : null) {
  const { local, session } = getBrowserStorages(env);
  const sessionFlag = safeStorageCall(session, (s) =>
    s.getItem(PERSISTENCE_FLAG_KEY)
  );
  if (sessionFlag === 'session') {
    return 'session';
  }
  const localFlag = safeStorageCall(local, (s) =>
    s.getItem(PERSISTENCE_FLAG_KEY)
  );
  if (localFlag === 'local') {
    return 'local';
  }
  return 'local';
}

export function setAuthPersistenceMode(
  mode,
  env = typeof window !== 'undefined' ? window : null
) {
  const normalized = mode === 'session' ? 'session' : 'local';
  const { local, session } = getBrowserStorages(env);

  if (normalized === 'session') {
    safeStorageCall(session, (s) => s.setItem(PERSISTENCE_FLAG_KEY, 'session'));
    safeStorageCall(local, (s) => s.removeItem(PERSISTENCE_FLAG_KEY));
  } else {
    safeStorageCall(session, (s) => s.removeItem(PERSISTENCE_FLAG_KEY));
    safeStorageCall(local, (s) => s.setItem(PERSISTENCE_FLAG_KEY, 'local'));
  }

  return normalized;
}

/**
 * Creates a GoTrue-compatible Web Storage adapter that dynamically routes
 * Supabase session keys to `localStorage` (Remember Me checked) or
 * `sessionStorage` (Remember Me unchecked) without creating duplicate clients.
 */
export function createRememberMeStorageAdapter(
  envProvider = () => (typeof window !== 'undefined' ? window : null)
) {
  return {
    getItem(key) {
      const env = envProvider();
      const { local, session } = getBrowserStorages(env);
      const mode = getAuthPersistenceMode(env);

      if (mode === 'session') {
        return safeStorageCall(session, (s) => s.getItem(key));
      }

      const fromLocal = safeStorageCall(local, (s) => s.getItem(key));
      if (fromLocal !== null && fromLocal !== undefined) {
        return fromLocal;
      }
      return safeStorageCall(session, (s) => s.getItem(key));
    },

    setItem(key, value) {
      const env = envProvider();
      const { local, session } = getBrowserStorages(env);
      const mode = getAuthPersistenceMode(env);

      if (mode === 'session') {
        safeStorageCall(session, (s) => s.setItem(key, value));
        safeStorageCall(local, (s) => s.removeItem(key));
      } else {
        safeStorageCall(local, (s) => s.setItem(key, value));
        safeStorageCall(session, (s) => s.removeItem(key));
      }
    },

    removeItem(key) {
      const env = envProvider();
      const { local, session } = getBrowserStorages(env);
      safeStorageCall(local, (s) => s.removeItem(key));
      safeStorageCall(session, (s) => s.removeItem(key));
    },
  };
}

export const authSessionStorage = createRememberMeStorageAdapter();
