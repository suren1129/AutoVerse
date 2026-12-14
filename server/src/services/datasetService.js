import { CARS } from '../../../src/data/cars.js';
import { BIKES } from '../../../src/data/bikes.js';
import { getSupabaseAdminClient } from '../config/supabaseAdmin.js';
import { getServerSupabasePublicClient } from '../config/supabaseClient.js';

const NOT_SPECIFIED = 'Not specified in the available AutoVerse dataset.';

export function getTrustedCatalog() {
  return [...CARS, ...BIKES];
}

export function getTrustedCars() {
  return CARS;
}

export function getTrustedBikes() {
  return BIKES;
}

export function mapServerDbVehicle(row) {
  if (!row) return null;
  const manufacturerName = row.manufacturers?.name || row.manufacturer || 'Unknown';
  return {
    id: row.legacy_id || row.id,
    dbId: row.id,
    slug: row.slug,
    vehicleType: row.vehicle_type,
    manufacturer: manufacturerName,
    model: row.model || row.name,
    name: row.name,
    variant: row.variant || null,
    category: row.category,
    price: Number(row.starting_price) || 0,
    fuelType: row.fuel_type,
    fuelOptions:
      Array.isArray(row.fuel_options) && row.fuel_options.length
        ? row.fuel_options
        : [row.fuel_type],
    transmission: row.transmission || 'Standard',
    transmissionOptions:
      Array.isArray(row.transmission_options) && row.transmission_options.length
        ? row.transmission_options
        : [],
    seatingCapacity: row.seating_capacity ?? null,
    displacementCc:
      row.displacement_cc !== null && row.displacement_cc !== undefined
        ? Number(row.displacement_cc)
        : null,
    engineBracket: row.engine_bracket || null,
    image: row.image_url,
    imageAlt: `${manufacturerName} ${row.name}`,
    gallery: Array.isArray(row.gallery) ? row.gallery : [],
    description: row.description || '',
    keywords: Array.isArray(row.keywords) ? row.keywords : [],
    specifications:
      row.specifications && typeof row.specifications === 'object'
        ? row.specifications
        : {},
    dataMeta: {
      isDemo: Boolean(row.is_demo_data),
      verificationStatus: row.is_demo_data
        ? 'Demonstration Sample'
        : 'Verified Record',
      sourceNote:
        row.source_note ||
        'Confirm final variant specifications and ex-showroom pricing with official OEM brochures.',
    },
    isFeatured: Boolean(row.is_featured),
    isNew: Boolean(row.is_new),
    updatedAt: row.updated_at || null,
  };
}

/**
 * Loads active vehicle catalog from Supabase (server-side admin or public client)
 * and falls back cleanly to local datasets when Supabase is unconfigured or unavailable.
 */
export async function loadActiveTrustedCatalog({
  supabaseClientOverride = null,
} = {}) {
  const client =
    supabaseClientOverride ||
    getSupabaseAdminClient() ||
    getServerSupabasePublicClient();

  if (!client) {
    return {
      catalog: getTrustedCatalog(),
      catalogSource: 'local-fallback',
    };
  }

  try {
    const { data, error } = await client
      .from('vehicles')
      .select(
        `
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
      `
      )
      .eq('is_active', true);

    if (error || !Array.isArray(data) || data.length === 0) {
      return {
        catalog: getTrustedCatalog(),
        catalogSource: 'local-fallback',
      };
    }

    return {
      catalog: data.map(mapServerDbVehicle).filter(Boolean),
      catalogSource: 'supabase',
    };
  } catch {
    return {
      catalog: getTrustedCatalog(),
      catalogSource: 'local-fallback',
    };
  }
}

export function formatIndianCurrency(amount) {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    return NOT_SPECIFIED;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Produces a compact, strictly verified vehicle summary for AI Advisor grounding.
 * Unpopulated fields explicitly say "Not specified in the available AutoVerse dataset."
 */
export function toCompactGroundingVehicle(vehicle) {
  const specs = vehicle.specifications ?? {};
  return {
    id: vehicle.id,
    slug: vehicle.slug,
    vehicleType: vehicle.vehicleType,
    manufacturer: vehicle.manufacturer,
    name: vehicle.name,
    variant: vehicle.variant ?? NOT_SPECIFIED,
    category: vehicle.category,
    startingPriceInr: vehicle.price,
    startingPriceFormatted: formatIndianCurrency(vehicle.price),
    fuelType: vehicle.fuelType,
    fuelOptions: vehicle.fuelOptions ?? [vehicle.fuelType],
    transmission: vehicle.transmission,
    seatingCapacity: vehicle.seatingCapacity ?? null,
    displacementCc: vehicle.displacementCc ?? null,
    engine: specs.engine ?? NOT_SPECIFIED,
    maxPower: specs.maxPower ?? NOT_SPECIFIED,
    maxTorque: specs.maxTorque ?? NOT_SPECIFIED,
    mileageOrRange: specs.mileageOrRange ?? NOT_SPECIFIED,
    kerbWeight: specs.kerbWeight ?? null,
    seatHeight: specs.seatHeight ?? null,
    driveType: specs.driveType ?? null,
    description: vehicle.description,
    isDemonstrationRecord: Boolean(vehicle.dataMeta?.isDemo ?? true),
  };
}
