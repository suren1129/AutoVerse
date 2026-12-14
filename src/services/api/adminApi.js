import { supabase } from '@/lib/supabaseClient';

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
    // Ignore invalid URL and use relative path
  }
  return '';
}

const API_BASE_URL = resolveApiBaseUrl();

async function getAccessToken() {
  if (!supabase) return '';
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token || '';
}

async function adminRequest(path, { method = 'GET', body = undefined, headers = {} } = {}) {
  const token = await getAccessToken();
  if (!token) {
    const err = new Error('Authentication session is required.');
    err.status = 401;
    err.code = 'UNAUTHORIZED';
    throw err;
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 20_000);

  try {
    const isBinary = body instanceof File || body instanceof Blob;
    const finalHeaders = {
      Authorization: `Bearer ${token}`,
      ...headers,
    };
    if (!isBinary && body !== undefined) {
      finalHeaders['Content-Type'] = 'application/json';
    }

    const res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: finalHeaders,
      body: isBinary ? body : body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const err = new Error(
        data?.error?.message || `Admin request failed (${res.status}).`
      );
      err.status = res.status;
      err.code = data?.error?.code || 'ADMIN_REQUEST_FAILED';
      throw err;
    }

    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Admin API request timed out.');
      timeoutErr.code = 'REQUEST_TIMEOUT';
      throw timeoutErr;
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

export function checkAdminAccess() {
  return adminRequest('/api/admin/me');
}

export function fetchAdminDashboard() {
  return adminRequest('/api/admin/dashboard');
}

export function fetchAdminSettings() {
  return adminRequest('/api/admin/settings');
}

export function fetchAdminVehicles(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      qs.set(k, String(v));
    }
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return adminRequest(`/api/admin/vehicles${suffix}`);
}

export function fetchAdminVehicleById(id) {
  return adminRequest(`/api/admin/vehicles/${encodeURIComponent(id)}`);
}

export function createAdminVehicle(payload) {
  return adminRequest('/api/admin/vehicles', { method: 'POST', body: payload });
}

export function importAdminCatalogVehicles() {
  return adminRequest('/api/admin/vehicles/import-catalog', { method: 'POST' });
}

export function updateAdminVehicle(id, payload) {
  return adminRequest(`/api/admin/vehicles/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function deleteAdminVehicle(id) {
  return adminRequest(`/api/admin/vehicles/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function fetchAdminManufacturers() {
  return adminRequest('/api/admin/manufacturers');
}

export function createAdminManufacturer(payload) {
  return adminRequest('/api/admin/manufacturers', {
    method: 'POST',
    body: payload,
  });
}

export function updateAdminManufacturer(id, payload) {
  return adminRequest(`/api/admin/manufacturers/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function deleteAdminManufacturer(id) {
  return adminRequest(`/api/admin/manufacturers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function uploadVehicleImageFile(file, folder = 'vehicles') {
  if (!(file instanceof File)) {
    throw new Error('Select a valid image file to upload.');
  }
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
  if (!allowed.includes(file.type)) {
    throw new Error('Only JPEG, PNG, WebP, and AVIF images are allowed.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image file size must be 5 MB or smaller.');
  }

  return adminRequest('/api/admin/uploads/vehicle-image', {
    method: 'POST',
    body: file,
    headers: {
      'Content-Type': file.type,
      'X-File-Name': file.name,
      'X-Upload-Folder': folder,
    },
  });
}

export function deleteVehicleImageFile(pathOrUrl) {
  return adminRequest('/api/admin/uploads/vehicle-image', {
    method: 'DELETE',
    body: { path: pathOrUrl },
  });
}

export async function uploadVehicleAudioFile(file) {
  if (!(file instanceof File)) {
    throw new Error('Select a valid audio file to upload.');
  }
  const allowed = [
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/wave',
    'audio/x-wav',
    'audio/ogg',
    'audio/webm',
    'audio/mp4',
    'audio/x-m4a',
    'audio/aac',
  ];
  const extAllowed = /\.(mp3|wav|ogg|webm|m4a|aac)$/i.test(file.name || '');
  const mime = file.type || (extAllowed ? 'audio/mpeg' : '');
  if (!allowed.includes(mime) && !extAllowed) {
    throw new Error('Only MP3, WAV, OGG, WebM, and M4A/AAC audio files are allowed.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Audio file size must be 10 MB or smaller.');
  }

  const contentType = allowed.includes(file.type)
    ? file.type
    : /\.wav$/i.test(file.name)
      ? 'audio/wav'
      : /\.ogg$/i.test(file.name)
        ? 'audio/ogg'
        : /\.m4a$/i.test(file.name)
          ? 'audio/mp4'
          : 'audio/mpeg';

  return adminRequest('/api/admin/uploads/vehicle-audio', {
    method: 'POST',
    body: file,
    headers: {
      'Content-Type': contentType,
      'X-File-Name': file.name,
    },
  });
}

export function deleteVehicleAudioFile(pathOrUrl) {
  return adminRequest('/api/admin/uploads/vehicle-audio', {
    method: 'DELETE',
    body: { path: pathOrUrl },
  });
}

export function fetchAdminUsers(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      qs.set(k, String(v));
    }
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return adminRequest(`/api/admin/users${suffix}`);
}

export function updateAdminUserStatus(id, status) {
  return adminRequest(`/api/admin/users/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
  });
}

export function deleteAdminUser(id) {
  return adminRequest(`/api/admin/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function fetchAdminEmailConfig() {
  return adminRequest('/api/admin/emails/config');
}

export function previewAdminEmail(payload) {
  return adminRequest('/api/admin/emails/preview', {
    method: 'POST',
    body: payload,
  });
}

export function sendAdminEmail(payload) {
  return adminRequest('/api/admin/emails/send', {
    method: 'POST',
    body: payload,
  });
}

export function fetchAdminEmailHistory(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      qs.set(k, String(v));
    }
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return adminRequest(`/api/admin/emails/history${suffix}`);
}

export function fetchAdminActivityLogs(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      qs.set(k, String(v));
    }
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return adminRequest(`/api/admin/activity${suffix}`);
}

export async function submitUnsubscribeToken(token) {
  const res = await fetch(`${API_BASE_URL}/api/public/unsubscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error?.message || 'Unable to process unsubscribe request.');
  }
  return data;
}
