export const EXPERIENCE_POPUP_SESSION_KEY = 'autoverse_experience_seen_v1';
export const OPEN_EXPERIENCE_EVENT = 'autoverse:open-experience';

const AUTO_OPEN_ROUTES = new Set(['/', '/cars', '/bikes']);

export function triggerShowroomExperience(options = {}) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_EXPERIENCE_EVENT, { detail: options }));
}

export function readExperienceSeenFlag(
  storageProvider = () =>
    typeof window !== 'undefined' ? window.sessionStorage : null
) {
  try {
    const store = storageProvider();
    return store?.getItem(EXPERIENCE_POPUP_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeExperienceSeenFlag(
  storageProvider = () =>
    typeof window !== 'undefined' ? window.sessionStorage : null
) {
  try {
    const store = storageProvider();
    store?.setItem(EXPERIENCE_POPUP_SESSION_KEY, '1');
  } catch {
    // Ignore storage quota errors
  }
}

export function shouldAutoOpenExperience({
  pathname = '/',
  prefersReducedMotion = false,
  storageProvider = () =>
    typeof window !== 'undefined' ? window.sessionStorage : null,
} = {}) {
  if (prefersReducedMotion) return false;
  if (!AUTO_OPEN_ROUTES.has(pathname)) return false;
  return !readExperienceSeenFlag(storageProvider);
}
