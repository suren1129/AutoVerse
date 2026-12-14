import { createClient } from '@supabase/supabase-js';

let cachedPublicClient = null;

/**
 * Server-side public/anon Supabase client for reading public active catalog records
 * under standard RLS when SUPABASE_ANON_KEY is provided.
 */
export function getServerSupabasePublicClient() {
  if (cachedPublicClient) {
    return cachedPublicClient;
  }

  const url = process.env.SUPABASE_URL?.trim() || '';
  const anonKey =
    process.env.SUPABASE_ANON_KEY?.trim() ||
    process.env.VITE_SUPABASE_ANON_KEY?.trim() ||
    '';

  if (!url || !anonKey) {
    return null;
  }

  try {
    new URL(url);
  } catch {
    return null;
  }

  cachedPublicClient = createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedPublicClient;
}
