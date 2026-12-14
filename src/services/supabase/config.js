/**
 * Supabase environment configuration and validation.
 * Only public client-safe environment variables (`VITE_SUPABASE_URL` and
 * `VITE_SUPABASE_ANON_KEY` / `VITE_SUPABASE_PUBLISHABLE_KEY`) are read here.
 * Never store or reference `service_role` keys in client-side code.
 */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const SUPABASE_PUBLIC_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  '';

/**
 * Validates that the required public Supabase environment variables are present
 * and structurally valid.
 *
 * @returns {{
 *   isConfigured: boolean,
 *   url: string,
 *   publicKeyPresent: boolean,
 *   missingKeys: string[],
 *   errors: string[]
 * }}
 */
export function validateSupabaseConfig() {
  const missingKeys = [];
  const errors = [];

  if (!SUPABASE_URL) {
    missingKeys.push('VITE_SUPABASE_URL');
  } else {
    try {
      const parsed = new URL(SUPABASE_URL);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        errors.push('VITE_SUPABASE_URL must use http or https protocol.');
      }
    } catch {
      errors.push('VITE_SUPABASE_URL is not a valid URL.');
    }
  }

  if (!SUPABASE_PUBLIC_KEY) {
    missingKeys.push('VITE_SUPABASE_ANON_KEY');
  }

  return {
    isConfigured: missingKeys.length === 0 && errors.length === 0,
    url: SUPABASE_URL,
    publicKeyPresent: Boolean(SUPABASE_PUBLIC_KEY),
    missingKeys,
    errors,
  };
}

export function getSupabaseCredentials() {
  const validation = validateSupabaseConfig();
  return {
    ...validation,
    publicKey: validation.isConfigured ? SUPABASE_PUBLIC_KEY : '',
  };
}
