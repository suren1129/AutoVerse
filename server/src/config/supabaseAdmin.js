import { createClient } from '@supabase/supabase-js';

let cachedAdminClient = null;

export function validateServerSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.trim() || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
  const missingKeys = [];
  const errors = [];

  if (!url) {
    missingKeys.push('SUPABASE_URL');
  } else {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        errors.push('SUPABASE_URL must use http or https protocol.');
      }
    } catch {
      errors.push('SUPABASE_URL is not a valid URL.');
    }
  }

  if (!serviceRoleKey) {
    missingKeys.push('SUPABASE_SERVICE_ROLE_KEY');
  }

  return {
    isConfigured: missingKeys.length === 0 && errors.length === 0,
    url,
    missingKeys,
    errors,
  };
}

/**
 * Server-only privileged Supabase admin client using SUPABASE_SERVICE_ROLE_KEY.
 * Never import or expose this module in frontend code.
 */
export function getSupabaseAdminClient() {
  if (cachedAdminClient) {
    return cachedAdminClient;
  }

  const { isConfigured, url } = validateServerSupabaseConfig();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';

  if (!isConfigured) {
    return null;
  }

  cachedAdminClient = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedAdminClient;
}

export function resetSupabaseAdminClientForTests() {
  cachedAdminClient = null;
}
