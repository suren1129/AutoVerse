import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { resolve } from 'node:path';
import { buildAndValidateSeedPayload } from './validateVehicleSeed.js';

// Load server/.env first if present, falling back to root .env / process.env
dotenv.config({ path: resolve(process.cwd(), 'server/.env') });
dotenv.config({ path: resolve(process.cwd(), '.env') });

async function runSeed() {
  const validation = buildAndValidateSeedPayload();
  console.log('=== Pre-Seed Validation Summary ===');
  console.log(JSON.stringify(validation.summary, null, 2));

  if (!validation.isValid) {
    console.error('Aborting seed: invalid dataset records found.', validation.invalidRecords);
    process.exit(1);
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Configure server/.env (or environment variables) before running the seed script.'
    );
    process.exit(1);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Check existing manufacturers for accurate inserted vs updated reporting
  const { data: existingManufacturers, error: mfgReadErr } = await admin
    .from('manufacturers')
    .select('id, slug');

  if (mfgReadErr) {
    throw new Error(`Failed to read manufacturers: ${mfgReadErr.message}`);
  }

  const existingMfgSlugs = new Set((existingManufacturers ?? []).map((m) => m.slug));

  const { data: upsertedMfgs, error: mfgUpsertErr } = await admin
    .from('manufacturers')
    .upsert(validation.manufacturers, { onConflict: 'slug' })
    .select('id, slug');

  if (mfgUpsertErr) {
    throw new Error(`Failed to upsert manufacturers: ${mfgUpsertErr.message}`);
  }

  const mfgIdBySlug = new Map((upsertedMfgs ?? []).map((m) => [m.slug, m.id]));
  const mfgInserted = validation.manufacturers.filter((m) => !existingMfgSlugs.has(m.slug)).length;
  const mfgUpdated = validation.manufacturers.length - mfgInserted;

  // 2. Check existing vehicles for accurate inserted vs updated reporting
  const { data: existingVehicles, error: vehReadErr } = await admin
    .from('vehicles')
    .select('id, slug');

  if (vehReadErr) {
    throw new Error(`Failed to read vehicles: ${vehReadErr.message}`);
  }

  const existingVehicleSlugs = new Set((existingVehicles ?? []).map((v) => v.slug));

  const vehicleRows = [];
  let skipped = 0;

  for (const v of validation.vehicles) {
    const manufacturerId = mfgIdBySlug.get(v.manufacturer_slug);
    if (!manufacturerId) {
      console.warn(`Skipping ${v.slug}: unresolved manufacturer ${v.manufacturer_slug}`);
      skipped += 1;
      continue;
    }

    const { manufacturer_slug: _omit, ...rest } = v;
    vehicleRows.push({
      ...rest,
      manufacturer_id: manufacturerId,
    });
  }

  const { error: vehUpsertErr } = await admin
    .from('vehicles')
    .upsert(vehicleRows, { onConflict: 'slug' });

  if (vehUpsertErr) {
    throw new Error(`Failed to upsert vehicles: ${vehUpsertErr.message}`);
  }

  const vehInserted = vehicleRows.filter((v) => !existingVehicleSlugs.has(v.slug)).length;
  const vehUpdated = vehicleRows.length - vehInserted;

  console.log('=== AutoVerse Vehicle Seed Complete ===');
  console.log(
    JSON.stringify(
      {
        manufacturers: { inserted: mfgInserted, updated: mfgUpdated },
        vehicles: {
          inserted: vehInserted,
          updated: vehUpdated,
          skipped,
          invalid: validation.invalidRecords.length,
        },
      },
      null,
      2
    )
  );
}

runSeed().catch((err) => {
  console.error('[Seed Error]', err.message);
  process.exit(1);
});
