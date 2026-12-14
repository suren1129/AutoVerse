function resolveApiBaseUrl() {
  const raw = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return '';
  if (raw.startsWith('/')) return raw;

  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return raw;
    }
  } catch {
    if (import.meta.env.DEV) {
      console.warn('[AutoVerse] Invalid VITE_API_BASE_URL ignored; falling back to relative /api path.');
    }
  }
  return '';
}

const API_BASE_URL = resolveApiBaseUrl();
const CLIENT_TIMEOUT_MS = 25_000;

export async function fetchAdvisorStatus() {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(`${API_BASE_URL}/api/advisor/status`, {
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Status check failed (${res.status})`);
    }
    return await res.json();
  } finally {
    window.clearTimeout(timer);
  }
}

export async function sendAdvisorChat({ message, history = [], preferences = {} }) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_BASE_URL}/api/advisor/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        history,
        preferences,
      }),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const errorMsg =
        data?.error?.message ||
        `Advisor request failed with status ${res.status}.`;
      const error = new Error(errorMsg);
      error.status = res.status;
      error.code = data?.error?.code || 'REQUEST_FAILED';
      throw error;
    }

    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error(
        'The advisor request timed out. Please try again.'
      );
      timeoutErr.code = 'CLIENT_TIMEOUT';
      throw timeoutErr;
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Converts optional guided preferences into a clear natural-language prompt.
 */
export function buildGuidedPromptText(prefs) {
  const parts = [];

  if (prefs.vehicleType === 'car') {
    parts.push('I am looking for a car');
  } else if (prefs.vehicleType === 'bike') {
    parts.push('I am looking for a motorcycle or electric two-wheeler');
  } else {
    parts.push('I am open to either a car or motorcycle');
  }

  if (prefs.minBudget || prefs.maxBudget) {
    const formatCompact = (val) => {
      const n = Number(val);
      if (!n) return '₹0';
      if (n >= 10_000_000) return `₹${(n / 10_000_000).toFixed(2)} crore`;
      if (n >= 100_000) return `₹${(n / 100_000).toFixed(1).replace(/\.0$/, '')} lakh`;
      return `₹${n.toLocaleString('en-IN')}`;
    };
    if (prefs.minBudget && prefs.maxBudget) {
      parts.push(`between ${formatCompact(prefs.minBudget)} and ${formatCompact(prefs.maxBudget)}`);
    } else if (prefs.maxBudget) {
      parts.push(`under ${formatCompact(prefs.maxBudget)}`);
    } else if (prefs.minBudget) {
      parts.push(`above ${formatCompact(prefs.minBudget)}`);
    }
  }

  if (prefs.usage) {
    parts.push(`primarily for ${prefs.usage.replace('-', ' ')}`);
  }

  if (prefs.fuelPreference && prefs.fuelPreference !== 'any') {
    parts.push(`with a ${prefs.fuelPreference} powertrain`);
  }

  if (prefs.priorities?.length > 0) {
    parts.push(`prioritizing ${prefs.priorities.join(', ')}`);
  }

  let sentence = `${parts.join(', ')}.`;
  if (prefs.additionalNotes?.trim()) {
    sentence += ` Additional notes: ${prefs.additionalNotes.trim()}`;
  }
  return sentence;
}
