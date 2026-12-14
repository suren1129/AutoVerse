import { supabase } from '@/lib/supabaseClient';
import {
  mapDbVehicleToModel,
  resolveVehicleDbIdsBySlugs,
} from '@/services/vehicleService';

export async function fetchUserWishlist(userId) {
  if (!supabase || !userId) {
    return { items: [], error: null };
  }

  const { data, error } = await supabase
    .from('wishlists')
    .select(
      `
      id,
      created_at,
      vehicle_id,
      vehicles!inner (
        id,
        legacy_id,
        slug,
        name,
        model,
        vehicle_type,
        category,
        variant,
        fuel_type,
        fuel_options,
        transmission,
        transmission_options,
        seating_capacity,
        displacement_cc,
        engine_bracket,
        starting_price,
        image_url,
        gallery,
        specifications,
        description,
        keywords,
        is_featured,
        is_new,
        is_active,
        is_demo_data,
        source_note,
        updated_at,
        manufacturers (
          name,
          slug
        )
      )
    `
    )
    .eq('user_id', userId)
    .eq('vehicles.is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    return { items: [], error: error.message };
  }

  const items = (data ?? [])
    .map((row) => {
      const mapped = mapDbVehicleToModel(row.vehicles);
      if (!mapped) return null;
      return {
        ...mapped,
        wishlistRowId: row.id,
        addedAt: row.created_at,
      };
    })
    .filter(Boolean);

  return { items, error: null };
}

export async function addWishlistEntry(userId, vehicle) {
  if (!supabase || !userId) {
    return { ok: false, error: 'Authentication required.' };
  }

  let vehicleDbId = vehicle.dbId;
  if (!vehicleDbId && vehicle.slug) {
    const idMap = await resolveVehicleDbIdsBySlugs([vehicle.slug]);
    vehicleDbId = idMap.get(vehicle.slug);
  }

  if (!vehicleDbId) {
    return {
      ok: false,
      error: 'Vehicle record not found in Supabase catalog.',
    };
  }

  const { error } = await supabase
    .from('wishlists')
    .upsert(
      { user_id: userId, vehicle_id: vehicleDbId },
      { onConflict: 'user_id,vehicle_id', ignoreDuplicates: true }
    );

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, vehicleDbId, error: null };
}

export async function removeWishlistEntry(userId, vehicle) {
  if (!supabase || !userId) {
    return { ok: false, error: 'Authentication required.' };
  }

  let vehicleDbId = vehicle.dbId;
  if (!vehicleDbId && vehicle.slug) {
    const idMap = await resolveVehicleDbIdsBySlugs([vehicle.slug]);
    vehicleDbId = idMap.get(vehicle.slug);
  }

  if (!vehicleDbId) {
    return { ok: false, error: 'Vehicle record not found in Supabase catalog.' };
  }

  const { error } = await supabase
    .from('wishlists')
    .delete()
    .eq('user_id', userId)
    .eq('vehicle_id', vehicleDbId);

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, error: null };
}

export async function clearUserWishlist(userId) {
  if (!supabase || !userId) {
    return { ok: false, error: 'Authentication required.' };
  }

  const { error } = await supabase
    .from('wishlists')
    .delete()
    .eq('user_id', userId);

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, error: null };
}

/**
 * Merges guest local wishlist items into the authenticated user's Supabase wishlist
 * without creating duplicates.
 */
export async function mergeGuestWishlistToAccount(userId, guestItems = []) {
  if (!supabase || !userId || guestItems.length === 0) {
    return { ok: true, mergedCount: 0, error: null };
  }

  const slugs = guestItems.map((i) => i.slug).filter(Boolean);
  const idMap = await resolveVehicleDbIdsBySlugs(slugs);

  const rows = [];
  for (const item of guestItems) {
    const vehicleId = item.dbId || idMap.get(item.slug);
    if (vehicleId) {
      rows.push({ user_id: userId, vehicle_id: vehicleId });
    }
  }

  if (rows.length === 0) {
    return {
      ok: false,
      mergedCount: 0,
      error: 'None of the guest wishlist vehicles could be matched in the Supabase catalog.',
    };
  }

  const { error } = await supabase
    .from('wishlists')
    .upsert(rows, { onConflict: 'user_id,vehicle_id', ignoreDuplicates: true });

  if (error) {
    return { ok: false, mergedCount: 0, error: error.message };
  }

  return { ok: true, mergedCount: rows.length, error: null };
}
