import { createClient } from '@supabase/supabase-js';
import { getSupabaseCredentials, validateSupabaseConfig } from './config';
import { authSessionStorage } from './sessionStorage';

let cachedClient = null;

/**
 * Lazily initializes and returns the singleton Supabase client when configured.
 * Returns `null` when environment variables are not yet populated so local
 * foundation builds run cleanly without crashing.
 *
 * @returns {import('@supabase/supabase-js').SupabaseClient | null}
 */
export function getSupabaseClient() {
  if (cachedClient) {
    return cachedClient;
  }

  const { isConfigured, url, publicKey, missingKeys, errors } = getSupabaseCredentials();

  if (!isConfigured) {
    if (import.meta.env.DEV) {
      const details = [
        missingKeys.length ? `Missing: ${missingKeys.join(', ')}` : '',
        errors.length ? `Errors: ${errors.join(' ')}` : '',
      ]
        .filter(Boolean)
        .join(' | ');

      console.warn(
        `[AutoVerse] Supabase client not initialized (${details}). Copy .env.example to .env.local when ready.`
      );
    }
    return null;
  }

  cachedClient = createClient(url, publicKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: authSessionStorage,
    },
  });

  return cachedClient;
}

/**
 * Reusable status helper for diagnostic checks without exposing credentials.
 */
export function getSupabaseStatus() {
  const { isConfigured, missingKeys, errors } = validateSupabaseConfig();
  return {
    isConfigured,
    missingKeys,
    errors,
  };
}

export const supabase = getSupabaseClient();
