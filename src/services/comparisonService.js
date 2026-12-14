import { supabase } from '@/lib/supabaseClient';
import {
  mapDbVehicleToModel,
  resolveVehicleDbIdsBySlugs,
} from '@/services/vehicleService';

export async function fetchSavedComparisons(userId) {
  if (!supabase || !userId) {
    return { comparisons: [], error: null };
  }

  const { data, error } = await supabase
    .from('saved_comparisons')
    .select(
      `
      id,
      name,
      vehicle_type,
      created_at,
      updated_at,
      saved_comparison_vehicles (
        position,
        vehicles (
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
      )
    `
    )
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) {
    return { comparisons: [], error: error.message };
  }

  const comparisons = (data ?? []).map((row) => {
    const orderedVehicles = [...(row.saved_comparison_vehicles ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((slot) => mapDbVehicleToModel(slot.vehicles))
      .filter(Boolean);

    return {
      id: row.id,
      name: row.name,
      vehicleType: row.vehicle_type,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      vehicles: orderedVehicles,
    };
  });

  return { comparisons, error: null };
}

export async function saveComparisonToSupabase(
  userId,
  { name, vehicleType, vehicles = [] }
) {
  if (!supabase || !userId) {
    return { comparison: null, error: 'Authentication required.' };
  }

  const trimmedName = String(name || '').trim();
  if (!trimmedName) {
    return { comparison: null, error: 'Comparison name is required.' };
  }

  if (vehicles.length === 0 || vehicles.length > 3) {
    return {
      comparison: null,
      error: 'A saved comparison must contain between 1 and 3 vehicles.',
    };
  }

  const slugs = vehicles.map((v) => v.slug).filter(Boolean);
  const idMap = await resolveVehicleDbIdsBySlugs(slugs);

  const slotPayloads = [];
  for (let i = 0; i < vehicles.length; i += 1) {
    const v = vehicles[i];
    if (v.vehicleType !== vehicleType) {
      return {
        comparison: null,
        error: 'Cannot mix cars and motorcycles in a saved comparison.',
      };
    }
    const dbId = v.dbId || idMap.get(v.slug);
    if (!dbId) {
      return {
        comparison: null,
        error: `Could not resolve "${v.name}" in the Supabase vehicle catalog.`,
      };
    }
    slotPayloads.push({ vehicle_id: dbId, position: i });
  }

  const { data: created, error: createErr } = await supabase
    .from('saved_comparisons')
    .insert({
      user_id: userId,
      name: trimmedName.slice(0, 120),
      vehicle_type: vehicleType,
    })
    .select('id, name, vehicle_type, created_at, updated_at')
    .single();

  if (createErr || !created) {
    return {
      comparison: null,
      error: createErr?.message || 'Unable to create saved comparison.',
    };
  }

  const childRows = slotPayloads.map((slot) => ({
    comparison_id: created.id,
    vehicle_id: slot.vehicle_id,
    position: slot.position,
  }));

  const { error: slotErr } = await supabase
    .from('saved_comparison_vehicles')
    .insert(childRows);

  if (slotErr) {
    // Clean up orphaned parent row on child insert failure
    await supabase.from('saved_comparisons').delete().eq('id', created.id);
    return { comparison: null, error: slotErr.message };
  }

  return {
    comparison: {
      id: created.id,
      name: created.name,
      vehicleType: created.vehicle_type,
      createdAt: created.created_at,
      updatedAt: created.updated_at,
      vehicles,
    },
    error: null,
  };
}

export async function renameSavedComparison(userId, comparisonId, newName) {
  if (!supabase || !userId) {
    return { ok: false, error: 'Authentication required.' };
  }
  const trimmed = String(newName || '').trim();
  if (!trimmed) {
    return { ok: false, error: 'Name cannot be empty.' };
  }

  const { error } = await supabase
    .from('saved_comparisons')
    .update({ name: trimmed.slice(0, 120) })
    .eq('id', comparisonId)
    .eq('user_id', userId);

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, error: null };
}

export async function deleteSavedComparison(userId, comparisonId) {
  if (!supabase || !userId) {
    return { ok: false, error: 'Authentication required.' };
  }

  const { error } = await supabase
    .from('saved_comparisons')
    .delete()
    .eq('id', comparisonId)
    .eq('user_id', userId);

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, error: null };
}
