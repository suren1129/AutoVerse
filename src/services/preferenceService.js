import { supabase } from '@/lib/supabaseClient';

const BASE_PREF_COLUMNS =
  'id, user_id, preferred_vehicle_type, preferred_fuel_types, budget_min, budget_max, preferred_usage, preferences, updated_at';
const FULL_PREF_COLUMNS = `${BASE_PREF_COLUMNS}, marketing_opt_in, communication_topics, unsubscribed_at`;

export async function fetchUserPreferences(userId) {
  if (!supabase || !userId) {
    return { preferences: null, error: null };
  }

  let { data, error } = await supabase
    .from('user_preferences')
    .select(FULL_PREF_COLUMNS)
    .eq('user_id', userId)
    .maybeSingle();

  // Graceful fallback if migration 010 columns are not applied yet
  if (error && /column .* does not exist/i.test(error.message)) {
    ({ data, error } = await supabase
      .from('user_preferences')
      .select(BASE_PREF_COLUMNS)
      .eq('user_id', userId)
      .maybeSingle());
  }

  if (error) {
    return { preferences: null, error: error.message };
  }

  return { preferences: data, error: null };
}

export async function upsertUserPreferences(userId, prefs) {
  if (!supabase || !userId) {
    return { preferences: null, error: 'Authentication required.' };
  }

  const budgetMin =
    prefs.budgetMin !== '' && prefs.budgetMin !== null && prefs.budgetMin !== undefined
      ? Math.max(0, Number(prefs.budgetMin))
      : null;
  const budgetMax =
    prefs.budgetMax !== '' && prefs.budgetMax !== null && prefs.budgetMax !== undefined
      ? Math.max(0, Number(prefs.budgetMax))
      : null;

  if (budgetMin !== null && budgetMax !== null && budgetMin > budgetMax) {
    return {
      preferences: null,
      error: 'Minimum budget cannot exceed maximum budget.',
    };
  }

  const basePayload = {
    user_id: userId,
    preferred_vehicle_type: prefs.preferredVehicleType || 'any',
    preferred_fuel_types: Array.isArray(prefs.preferredFuelTypes)
      ? prefs.preferredFuelTypes
      : [],
    budget_min: budgetMin,
    budget_max: budgetMax,
    preferred_usage: prefs.preferredUsage || null,
    preferences:
      prefs.extra && typeof prefs.extra === 'object' ? prefs.extra : {},
  };

  const marketingOptIn = Boolean(prefs.marketingOptIn);
  const fullPayload = {
    ...basePayload,
    marketing_opt_in: marketingOptIn,
    communication_topics: Array.isArray(prefs.communicationTopics)
      ? prefs.communicationTopics
      : [],
    unsubscribed_at: marketingOptIn ? null : new Date().toISOString(),
  };

  let { data, error } = await supabase
    .from('user_preferences')
    .upsert(fullPayload, { onConflict: 'user_id' })
    .select(FULL_PREF_COLUMNS)
    .single();

  if (error && /column .* does not exist/i.test(error.message)) {
    ({ data, error } = await supabase
      .from('user_preferences')
      .upsert(basePayload, { onConflict: 'user_id' })
      .select(BASE_PREF_COLUMNS)
      .single());
  }

  if (error) {
    return { preferences: null, error: error.message };
  }

  return { preferences: data, error: null };
}
