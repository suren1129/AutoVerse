export const HOME_INTRO_SESSION_KEY = 'autoverse_home_intro_seen_v1';

export function hasSeenHomeIntro(
  storageProvider = () =>
    typeof window !== 'undefined' ? window.sessionStorage : null
) {
  try {
    const storage =
      typeof storageProvider === 'function'
        ? storageProvider()
        : storageProvider;
    if (!storage) return false;
    return storage.getItem(HOME_INTRO_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function markHomeIntroSeen(
  storageProvider = () =>
    typeof window !== 'undefined' ? window.sessionStorage : null
) {
  try {
    const storage =
      typeof storageProvider === 'function'
        ? storageProvider()
        : storageProvider;
    if (storage) {
      storage.setItem(HOME_INTRO_SESSION_KEY, '1');
    }
  } catch {
    // Ignore restricted sessionStorage contexts
  }
}

export function clearHomeIntroSeen(
  storageProvider = () =>
    typeof window !== 'undefined' ? window.sessionStorage : null
) {
  try {
    const storage =
      typeof storageProvider === 'function'
        ? storageProvider()
        : storageProvider;
    if (storage) {
      storage.removeItem(HOME_INTRO_SESSION_KEY);
    }
  } catch {
    // Ignore restricted sessionStorage contexts
  }
}

export function getShouldPlayIntroOnMount({
  prefersReducedMotion = false,
  storageProvider,
} = {}) {
  if (prefersReducedMotion) return false;
  return !hasSeenHomeIntro(storageProvider);
}
