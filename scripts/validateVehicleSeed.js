import { pathToFileURL } from 'node:url';
import { CARS } from '../src/data/cars.js';
import { BIKES } from '../src/data/bikes.js';
import {
  BIKE_MANUFACTURERS,
  CAR_MANUFACTURERS,
} from '../src/data/manufacturers.js';

export function slugifyManufacturer(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Validates and normalizes local vehicle & manufacturer datasets before database writes.
 */
export function buildAndValidateSeedPayload() {
  const allVehicles = [...CARS, ...BIKES];
  const invalidRecords = [];
  const warnings = [];

  const manufacturerSet = new Set([
    ...CAR_MANUFACTURERS,
    ...BIKE_MANUFACTURERS,
    ...allVehicles.map((v) => v.manufacturer).filter(Boolean),
  ]);

  const manufacturers = [];
  const manufacturerSlugSet = new Set();

  for (const name of manufacturerSet) {
    const slug = slugifyManufacturer(name);
    if (!name || !slug) {
      invalidRecords.push({ kind: 'manufacturer', name, reason: 'Invalid manufacturer name/slug' });
      continue;
    }
    if (manufacturerSlugSet.has(slug)) {
      warnings.push(`Duplicate manufacturer slug ignored: ${slug}`);
      continue;
    }
    manufacturerSlugSet.add(slug);
    manufacturers.push({ name: name.trim(), slug });
  }

  const seenVehicleSlugs = new Set();
  const seenLegacyIds = new Set();
  const vehicles = [];

  for (const raw of allVehicles) {
    const errors = [];
    if (!raw.slug || typeof raw.slug !== 'string') errors.push('Missing slug');
    if (!raw.name || typeof raw.name !== 'string') errors.push('Missing name');
    if (!raw.manufacturer) errors.push('Missing manufacturer');
    if (raw.vehicleType !== 'car' && raw.vehicleType !== 'bike') {
      errors.push(`Invalid vehicleType: ${raw.vehicleType}`);
    }
    if (!raw.category) errors.push('Missing category');
    if (!raw.fuelType) errors.push('Missing fuelType');
    if (typeof raw.price !== 'number' || !Number.isFinite(raw.price) || raw.price < 0) {
      errors.push(`Invalid price: ${raw.price}`);
    }

    if (raw.slug && seenVehicleSlugs.has(raw.slug)) {
      errors.push(`Duplicate vehicle slug: ${raw.slug}`);
    }
    if (raw.id && seenLegacyIds.has(raw.id)) {
      errors.push(`Duplicate legacy id: ${raw.id}`);
    }

    if (errors.length > 0) {
      invalidRecords.push({
        kind: 'vehicle',
        slug: raw.slug || raw.id || 'unknown',
        errors,
      });
      continue;
    }

    seenVehicleSlugs.add(raw.slug);
    if (raw.id) seenLegacyIds.add(raw.id);

    vehicles.push({
      legacy_id: raw.id || null,
      slug: raw.slug,
      manufacturer_slug: slugifyManufacturer(raw.manufacturer),
      name: raw.name,
      model: raw.model || raw.name,
      vehicle_type: raw.vehicleType,
      category: raw.category,
      variant: raw.variant || null,
      fuel_type: raw.fuelType,
      fuel_options: Array.isArray(raw.fuelOptions) && raw.fuelOptions.length
        ? raw.fuelOptions
        : [raw.fuelType],
      transmission: raw.transmission || null,
      transmission_options: Array.isArray(raw.transmissionOptions) && raw.transmissionOptions.length
        ? raw.transmissionOptions
        : raw.transmission
          ? [raw.transmission]
          : [],
      seating_capacity:
        typeof raw.seatingCapacity === 'number' ? raw.seatingCapacity : null,
      displacement_cc:
        typeof raw.displacementCc === 'number' ? raw.displacementCc : null,
      engine_bracket: raw.engineBracket || null,
      starting_price: Math.round(raw.price),
      image_url: raw.image || null,
      gallery: Array.isArray(raw.gallery) ? raw.gallery : [],
      specifications:
        raw.specifications && typeof raw.specifications === 'object'
          ? raw.specifications
          : {},
      description: raw.description || null,
      keywords: Array.isArray(raw.keywords) ? raw.keywords : [],
      is_featured: Boolean(raw.isFeatured),
      is_new: Boolean(raw.isNew),
      is_active: true,
      is_demo_data: raw.dataMeta?.isDemo !== undefined ? Boolean(raw.dataMeta.isDemo) : true,
      source_note: raw.dataMeta?.sourceNote || null,
    });
  }

  return {
    isValid: invalidRecords.length === 0,
    summary: {
      manufacturersCount: manufacturers.length,
      carsCount: vehicles.filter((v) => v.vehicle_type === 'car').length,
      bikesCount: vehicles.filter((v) => v.vehicle_type === 'bike').length,
      totalVehiclesCount: vehicles.length,
      invalidCount: invalidRecords.length,
      warningsCount: warnings.length,
    },
    manufacturers,
    vehicles,
    invalidRecords,
    warnings,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = buildAndValidateSeedPayload();
  console.log('=== AutoVerse Vehicle Seed Validation Report ===');
  console.log(JSON.stringify(report.summary, null, 2));
  if (report.warnings.length > 0) {
    console.warn('Warnings:', report.warnings);
  }
  if (!report.isValid) {
    console.error('Invalid records detected:', JSON.stringify(report.invalidRecords, null, 2));
    process.exit(1);
  }
  console.log('Validation passed cleanly.');
}
