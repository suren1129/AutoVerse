import { supabase } from '@/lib/supabaseClient';

const PROFILE_COLUMNS =
  'id, full_name, avatar_url, phone, preferred_vehicle_type, city, created_at, updated_at';

function extractOAuthProfileDefaults(user) {
  const meta = user?.user_metadata || {};
  const fullName =
    meta.full_name?.trim() || meta.name?.trim() || null;
  const avatarUrl =
    meta.avatar_url?.trim() || meta.picture?.trim() || null;
  return { fullName, avatarUrl };
}

/**
 * Ensures a single profile row exists for email/OAuth users without ever
 * creating duplicate rows or overwriting user-customized profile fields.
 */
export async function ensureUserProfile(user) {
  if (!supabase || !user?.id) {
    return { profile: null, error: null };
  }

  const { data: existing, error: selectErr } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', user.id)
    .maybeSingle();

  if (selectErr) {
    return { profile: null, error: selectErr.message };
  }

  const { fullName, avatarUrl } = extractOAuthProfileDefaults(user);

  if (!existing) {
    const { data: inserted, error: insertErr } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          full_name: fullName,
          avatar_url: avatarUrl,
        },
        { onConflict: 'id', ignoreDuplicates: true }
      )
      .select(PROFILE_COLUMNS)
      .maybeSingle();

    if (insertErr) {
      return { profile: null, error: insertErr.message };
    }
    if (inserted) {
      return { profile: inserted, error: null };
    }

    const { data: refetched, error: refetchErr } = await supabase
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('id', user.id)
      .maybeSingle();

    return {
      profile: refetched ?? null,
      error: refetchErr ? refetchErr.message : null,
    };
  }

  // Backfill missing OAuth name/avatar only when blank on existing profile
  const patch = {};
  if (!existing.full_name && fullName) patch.full_name = fullName;
  if (!existing.avatar_url && avatarUrl) patch.avatar_url = avatarUrl;

  if (Object.keys(patch).length > 0) {
    const { data: updated, error: updateErr } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', user.id)
      .select(PROFILE_COLUMNS)
      .maybeSingle();

    if (!updateErr && updated) {
      return { profile: updated, error: null };
    }
  }

  return { profile: existing, error: null };
}

export async function fetchUserProfile(user) {
  return ensureUserProfile(user);
}

export async function updateUserProfile(userId, updates) {
  if (!supabase || !userId) {
    return { profile: null, error: 'Authentication required.' };
  }

  const payload = {
    full_name: updates.fullName?.trim() || null,
    phone: updates.phone?.trim() || null,
    preferred_vehicle_type: updates.preferredVehicleType || null,
    city: updates.city?.trim() || null,
  };

  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select('id, full_name, avatar_url, phone, preferred_vehicle_type, city, created_at, updated_at')
    .single();

  if (error) {
    return { profile: null, error: error.message };
  }

  if (payload.full_name) {
    await supabase.auth.updateUser({
      data: { full_name: payload.full_name },
    });
  }

  return { profile: data, error: null };
}
