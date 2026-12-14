import { randomUUID } from 'node:crypto';
import {
  slugifyText,
  validateEmailCampaignPayload,
  validateManufacturerPayload,
  validateUploadedAudio,
  validateUploadedImage,
  validateVehiclePayload,
} from '../utils/adminValidators.js';
import { recordAuditLog } from '../services/auditService.js';
import { getTrustedCatalog } from '../services/datasetService.js';
import {
  EMAIL_TEMPLATE_DEFINITIONS,
  executeEmailCampaign,
  getResendConfig,
  renderEmailHtml,
  resolveEligibleRecipients,
} from '../services/resendService.js';

const STORAGE_BUCKET = 'vehicle-images';
const AUDIO_STORAGE_BUCKET = 'vehicle-audio';

function getClientIp(req) {
  return req.ip || req.socket?.remoteAddress || null;
}

function parsePagination(query, defaultLimit = 12, maxLimit = 100) {
  const page = Math.max(1, Math.floor(Number(query.page) || 1));
  const pageSize = Math.min(
    maxLimit,
    Math.max(1, Math.floor(Number(query.pageSize) || defaultLimit))
  );
  return {
    page,
    pageSize,
    from: (page - 1) * pageSize,
    to: page * pageSize - 1,
  };
}

async function listAllAuthUsers(supabase) {
  const users = [];
  let page = 1;
  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) {
      throw new Error(`Unable to read registered users: ${error.message}`);
    }
    const batch = data?.users ?? [];
    users.push(...batch);
    if (batch.length < 200) break;
    page += 1;
  }
  return users;
}

async function ensureStorageBucket(supabase) {
  try {
    const { data: buckets, error } = await supabase.storage.listBuckets();
    if (error) return { ok: false, error: error.message };
    const exists = (buckets ?? []).some((b) => b.name === STORAGE_BUCKET || b.id === STORAGE_BUCKET);
    if (!exists) {
      const { error: createErr } = await supabase.storage.createBucket(
        STORAGE_BUCKET,
        {
          public: true,
          fileSizeLimit: 5 * 1024 * 1024,
          allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
        }
      );
      if (createErr) return { ok: false, error: createErr.message };
    }
    return { ok: true, bucket: STORAGE_BUCKET };
  } catch (err) {
    return { ok: false, error: err?.message || 'Storage check failed' };
  }
}

async function ensureAudioStorageBucket(supabase) {
  try {
    const { data: buckets, error } = await supabase.storage.listBuckets();
    if (error) return { ok: false, error: error.message };
    const exists = (buckets ?? []).some(
      (b) => b.name === AUDIO_STORAGE_BUCKET || b.id === AUDIO_STORAGE_BUCKET
    );
    if (!exists) {
      const { error: createErr } = await supabase.storage.createBucket(
        AUDIO_STORAGE_BUCKET,
        {
          public: true,
          fileSizeLimit: 10 * 1024 * 1024,
          allowedMimeTypes: [
            'audio/mpeg',
            'audio/mp3',
            'audio/wav',
            'audio/wave',
            'audio/x-wav',
            'audio/ogg',
            'audio/webm',
            'audio/mp4',
            'audio/x-m4a',
            'audio/aac',
          ],
        }
      );
      if (createErr) return { ok: false, error: createErr.message };
    }
    return { ok: true, bucket: AUDIO_STORAGE_BUCKET };
  } catch (err) {
    return { ok: false, error: err?.message || 'Audio storage check failed' };
  }
}

export function createAdminController({
  emailSender = executeEmailCampaign,
} = {}) {
  function getMe(req, res) {
    return res.json({
      isAdmin: true,
      user: req.adminUser,
    });
  }

  async function getDashboard(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;

      const [
        usersResult,
        vehiclesResult,
        manufacturersCountRes,
        auditLogsRes,
      ] = await Promise.all([
        listAllAuthUsers(supabase),
        supabase
          .from('vehicles')
          .select('id, vehicle_type, category, is_active, status'),
        supabase
          .from('manufacturers')
          .select('id', { count: 'exact', head: true }),
        supabase
          .from('admin_audit_logs')
          .select('id, actor_email, action, entity_type, entity_label, created_at')
          .order('created_at', { ascending: false })
          .limit(8),
      ]);

      if (vehiclesResult.error) throw new Error(vehiclesResult.error.message);

      const allVehicles = vehiclesResult.data ?? [];
      let totalCars = 0;
      let totalBikes = 0;
      let publishedCount = 0;
      let draftCount = 0;
      let archivedCount = 0;
      const categoryMap = new Map();

      for (const v of allVehicles) {
        if (v.vehicle_type === 'car') totalCars += 1;
        if (v.vehicle_type === 'bike') totalBikes += 1;

        const effectiveStatus = v.status || (v.is_active ? 'published' : 'archived');
        if (effectiveStatus === 'published') publishedCount += 1;
        else if (effectiveStatus === 'draft') draftCount += 1;
        else archivedCount += 1;

        const catKey = v.category || 'Other';
        const existingCat = categoryMap.get(catKey) || {
          category: catKey,
          cars: 0,
          bikes: 0,
          total: 0,
        };
        if (v.vehicle_type === 'car') existingCat.cars += 1;
        else existingCat.bikes += 1;
        existingCat.total += 1;
        categoryMap.set(catKey, existingCat);
      }

      const recentUsers = [...usersResult]
        .sort(
          (a, b) =>
            Date.parse(b.created_at || 0) - Date.parse(a.created_at || 0)
        )
        .slice(0, 6)
        .map((u) => ({
          id: u.id,
          email: u.email,
          fullName: u.user_metadata?.full_name || u.email?.split('@')[0] || 'User',
          emailConfirmed: Boolean(u.email_confirmed_at),
          createdAt: u.created_at,
        }));

      return res.json({
        stats: {
          totalUsers: usersResult.length,
          totalVehicles: allVehicles.length,
          totalCars,
          totalBikes,
          publishedVehicles: publishedCount,
          draftVehicles: draftCount,
          archivedVehicles: archivedCount,
          totalManufacturers: manufacturersCountRes.count ?? 0,
        },
        categoryBreakdown: Array.from(categoryMap.values()).sort(
          (a, b) => b.total - a.total
        ),
        recentUsers,
        recentActivity: auditLogsRes.error ? [] : (auditLogsRes.data ?? []),
      });
    } catch (err) {
      return next(err);
    }
  }

  async function listVehicles(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const { page, pageSize, from, to } = parsePagination(req.query, 12, 100);
      const search = String(req.query.search || '').trim();
      const vehicleType = String(req.query.vehicleType || '').trim().toLowerCase();
      const manufacturerId = String(req.query.manufacturerId || '').trim();
      const status = String(req.query.status || '').trim().toLowerCase();
      const sortBy = String(req.query.sortBy || 'created-desc').trim();

      let query = supabase
        .from('vehicles')
        .select(
          `
          id,
          legacy_id,
          slug,
          manufacturer_id,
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
          status,
          published_at,
          archived_at,
          created_at,
          updated_at,
          manufacturers (
            id,
            name,
            slug
          )
        `,
          { count: 'exact' }
        );

      if (vehicleType === 'car' || vehicleType === 'bike') {
        query = query.eq('vehicle_type', vehicleType);
      }
      if (/^[0-9a-f-]{36}$/i.test(manufacturerId)) {
        query = query.eq('manufacturer_id', manufacturerId);
      }
      if (status === 'draft' || status === 'published' || status === 'archived') {
        query = query.eq('status', status);
      }
      if (search) {
        const clean = search.replace(/[,()%*\\"{}]/g, ' ').trim();
        if (clean) {
          query = query.or(
            `name.ilike.%${clean}%,model.ilike.%${clean}%,variant.ilike.%${clean}%,slug.ilike.%${clean}%`
          );
        }
      }

      if (sortBy === 'name-asc') {
        query = query.order('name', { ascending: true });
      } else if (sortBy === 'price-asc') {
        query = query.order('starting_price', { ascending: true });
      } else if (sortBy === 'price-desc') {
        query = query.order('starting_price', { ascending: false });
      } else if (sortBy === 'created-asc') {
        query = query.order('created_at', { ascending: true });
      } else {
        query = query.order('created_at', { ascending: false });
      }

      query = query.range(from, to);

      const { data, count, error } = await query;
      if (error) throw new Error(error.message);

      return res.json({
        vehicles: data ?? [],
        totalCount: count ?? 0,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil((count ?? 0) / pageSize)),
      });
    } catch (err) {
      return next(err);
    }
  }

  async function getVehicleById(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const { id } = req.params;
      if (!/^[0-9a-f-]{36}$/i.test(id)) {
        return res.status(400).json({
          error: { code: 'INVALID_ID', message: 'Invalid vehicle ID format.' },
        });
      }

      const { data, error } = await supabase
        .from('vehicles')
        .select(
          `
          *,
          manufacturers ( id, name, slug )
        `
        )
        .eq('id', id)
        .maybeSingle();

      if (error) throw new Error(error.message);
      if (!data) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Vehicle record not found.' },
        });
      }

      return res.json({ vehicle: data });
    } catch (err) {
      return next(err);
    }
  }

  async function createVehicle(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const validation = validateVehiclePayload(req.body, { isPartial: false });
      if (!validation.isValid) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: validation.errors[0],
            details: validation.errors,
          },
        });
      }

      const { data: existingSlug } = await supabase
        .from('vehicles')
        .select('id')
        .eq('slug', validation.data.slug)
        .maybeSingle();

      if (existingSlug) {
        return res.status(409).json({
          error: {
            code: 'DUPLICATE_SLUG',
            message: `A vehicle with slug "${validation.data.slug}" already exists.`,
          },
        });
      }

      const insertPayload = {
        ...validation.data,
        legacy_id: `${validation.data.vehicle_type}-${validation.data.slug}`,
        is_demo_data: Boolean(validation.data.is_demo_data ?? false),
      };

      const { data: created, error } = await supabase
        .from('vehicles')
        .insert(insertPayload)
        .select('*, manufacturers(id, name, slug)')
        .single();

      if (error) throw new Error(error.message);

      await recordAuditLog(supabase, {
        actorUserId: req.adminUser.id,
        actorEmail: req.adminUser.email,
        action: 'vehicle.create',
        entityType: 'vehicle',
        entityId: created.id,
        entityLabel: created.name,
        metadata: {
          slug: created.slug,
          vehicleType: created.vehicle_type,
          status: created.status,
        },
        ipAddress: getClientIp(req),
      });

      return res.status(201).json({ vehicle: created });
    } catch (err) {
      return next(err);
    }
  }

  async function importCatalogVehicles(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const catalog = getTrustedCatalog();

      const uniqueMfgs = [];
      const seenMfgSlugs = new Set();
      catalog.forEach((v) => {
        const name = String(v.manufacturer || '').trim();
        const slug = slugifyText(name);
        if (name && slug && !seenMfgSlugs.has(slug)) {
          seenMfgSlugs.add(slug);
          uniqueMfgs.push({ name, slug });
        }
      });

      if (uniqueMfgs.length > 0) {
        const { error: mfgUpsertErr } = await supabase
          .from('manufacturers')
          .upsert(uniqueMfgs, { onConflict: 'slug', ignoreDuplicates: true });
        if (mfgUpsertErr) throw new Error(mfgUpsertErr.message);
      }

      const [{ data: allMfgs, error: mfgReadErr }, { data: existingVehicles, error: vehReadErr }] =
        await Promise.all([
          supabase.from('manufacturers').select('id, slug'),
          supabase.from('vehicles').select('id, slug'),
        ]);
      if (mfgReadErr) throw new Error(mfgReadErr.message);
      if (vehReadErr) throw new Error(vehReadErr.message);

      const mfgBySlug = new Map((allMfgs ?? []).map((m) => [m.slug, m.id]));
      const existingSlugs = new Set((existingVehicles ?? []).map((v) => v.slug));

      const rowsToInsert = [];
      for (const raw of catalog) {
        if (!raw.slug || existingSlugs.has(raw.slug)) continue;
        const mfgId = mfgBySlug.get(slugifyText(raw.manufacturer));
        if (!mfgId) continue;

        rowsToInsert.push({
          legacy_id: raw.id || `${raw.vehicleType}-${raw.slug}`,
          slug: raw.slug,
          manufacturer_id: mfgId,
          name: raw.name,
          model: raw.model || raw.name,
          vehicle_type: raw.vehicleType,
          category: raw.category,
          variant: raw.variant || null,
          fuel_type: raw.fuelType,
          fuel_options: Array.isArray(raw.fuelOptions) ? raw.fuelOptions : [raw.fuelType],
          transmission: raw.transmission || null,
          transmission_options: Array.isArray(raw.transmissionOptions)
            ? raw.transmissionOptions
            : raw.transmission
              ? [raw.transmission]
              : [],
          seating_capacity: raw.seatingCapacity ?? null,
          displacement_cc: raw.displacementCc ?? null,
          engine_bracket: raw.engineBracket || null,
          starting_price: Math.round(Number(raw.price) || 0),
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
          status: 'published',
          is_demo_data: Boolean(raw.dataMeta?.isDemo ?? true),
          source_note: raw.dataMeta?.sourceNote || null,
        });
      }

      let insertedCount = 0;
      if (rowsToInsert.length > 0) {
        const { data: inserted, error: insertErr } = await supabase
          .from('vehicles')
          .insert(rowsToInsert)
          .select('id');
        if (insertErr) throw new Error(insertErr.message);
        insertedCount = inserted?.length ?? rowsToInsert.length;
      }

      await recordAuditLog(supabase, {
        actorUserId: req.adminUser.id,
        actorEmail: req.adminUser.email,
        action: 'vehicle.catalog_import',
        entityType: 'vehicle',
        entityLabel: `Imported ${insertedCount} showcase vehicles`,
        metadata: { insertedCount, skippedExisting: existingSlugs.size },
        ipAddress: getClientIp(req),
      });

      return res.json({
        insertedCount,
        existingCount: existingSlugs.size,
      });
    } catch (err) {
      return next(err);
    }
  }

  async function updateVehicle(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const { id } = req.params;
      if (!/^[0-9a-f-]{36}$/i.test(id)) {
        return res.status(400).json({
          error: { code: 'INVALID_ID', message: 'Invalid vehicle ID format.' },
        });
      }

      const { data: existing, error: findErr } = await supabase
        .from('vehicles')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (findErr) throw new Error(findErr.message);
      if (!existing) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Vehicle record not found.' },
        });
      }

      const validation = validateVehiclePayload(req.body, { isPartial: true });
      if (!validation.isValid) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: validation.errors[0],
            details: validation.errors,
          },
        });
      }

      if (validation.data.slug && validation.data.slug !== existing.slug) {
        const { data: slugConflict } = await supabase
          .from('vehicles')
          .select('id')
          .eq('slug', validation.data.slug)
          .neq('id', id)
          .maybeSingle();

        if (slugConflict) {
          return res.status(409).json({
            error: {
              code: 'DUPLICATE_SLUG',
              message: `Another vehicle already uses slug "${validation.data.slug}".`,
            },
          });
        }
      }

      // Preserve existing spec or soundPreview keys during partial updates
      if (validation.data.specifications !== undefined) {
        const existingSpecs =
          existing.specifications && typeof existing.specifications === 'object'
            ? existing.specifications
            : {};
        if (req.body.specifications === undefined && (req.body.soundPreviews !== undefined || req.body.sound_previews !== undefined)) {
          const nextSpecs = { ...existingSpecs };
          if (validation.data.specifications.soundPreviews) {
            nextSpecs.soundPreviews = validation.data.specifications.soundPreviews;
          } else {
            delete nextSpecs.soundPreviews;
          }
          validation.data.specifications = nextSpecs;
        } else if (
          req.body.soundPreviews === undefined &&
          req.body.sound_previews === undefined &&
          validation.data.specifications.soundPreviews === undefined &&
          existingSpecs.soundPreviews
        ) {
          validation.data.specifications.soundPreviews = existingSpecs.soundPreviews;
        }
      }

      const { data: updated, error: updateErr } = await supabase
        .from('vehicles')
        .update(validation.data)
        .eq('id', id)
        .select('*, manufacturers(id, name, slug)')
        .single();

      if (updateErr) throw new Error(updateErr.message);

      let actionName = 'vehicle.update';
      if (validation.data.status && validation.data.status !== existing.status) {
        if (validation.data.status === 'published') actionName = 'vehicle.publish';
        else if (validation.data.status === 'archived') actionName = 'vehicle.archive';
        else actionName = 'vehicle.draft';
      }

      await recordAuditLog(supabase, {
        actorUserId: req.adminUser.id,
        actorEmail: req.adminUser.email,
        action: actionName,
        entityType: 'vehicle',
        entityId: updated.id,
        entityLabel: updated.name,
        metadata: {
          previousStatus: existing.status,
          nextStatus: updated.status,
          updatedFields: Object.keys(validation.data),
        },
        ipAddress: getClientIp(req),
      });

      return res.json({ vehicle: updated });
    } catch (err) {
      return next(err);
    }
  }

  async function deleteVehicle(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const { id } = req.params;
      if (!/^[0-9a-f-]{36}$/i.test(id)) {
        return res.status(400).json({
          error: { code: 'INVALID_ID', message: 'Invalid vehicle ID format.' },
        });
      }

      const { data: existing } = await supabase
        .from('vehicles')
        .select('id, name, slug')
        .eq('id', id)
        .maybeSingle();

      if (!existing) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Vehicle not found.' },
        });
      }

      // Check foreign-key references in wishlists and saved_comparison_vehicles before deletion
      const [wishlistRefs, comparisonRefs] = await Promise.all([
        supabase
          .from('wishlists')
          .select('id', { count: 'exact', head: true })
          .eq('vehicle_id', id),
        supabase
          .from('saved_comparison_vehicles')
          .select('id', { count: 'exact', head: true })
          .eq('vehicle_id', id),
      ]);

      const refCount = (wishlistRefs.count ?? 0) + (comparisonRefs.count ?? 0);
      if (refCount > 0) {
        return res.status(409).json({
          error: {
            code: 'VEHICLE_REFERENCED',
            message: `This vehicle is referenced by ${wishlistRefs.count ?? 0} wishlist(s) and ${comparisonRefs.count ?? 0} saved comparison(s). Archive it instead of deleting so user data stays intact.`,
          },
        });
      }

      const { error: deleteErr } = await supabase
        .from('vehicles')
        .delete()
        .eq('id', id);

      if (deleteErr) throw new Error(deleteErr.message);

      await recordAuditLog(supabase, {
        actorUserId: req.adminUser.id,
        actorEmail: req.adminUser.email,
        action: 'vehicle.delete',
        entityType: 'vehicle',
        entityId: existing.id,
        entityLabel: existing.name,
        metadata: { slug: existing.slug },
        ipAddress: getClientIp(req),
      });

      return res.json({ deleted: true, id });
    } catch (err) {
      return next(err);
    }
  }

  async function listManufacturers(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const { data: mfgs, error: mfgErr } = await supabase
        .from('manufacturers')
        .select('*')
        .order('name', { ascending: true });

      if (mfgErr) throw new Error(mfgErr.message);

      const { data: vehicles } = await supabase
        .from('vehicles')
        .select('id, name, slug, vehicle_type, status, manufacturer_id');

      const vehiclesByMfg = new Map();
      for (const v of vehicles ?? []) {
        const list = vehiclesByMfg.get(v.manufacturer_id) || [];
        list.push(v);
        vehiclesByMfg.set(v.manufacturer_id, list);
      }

      const enriched = (mfgs ?? []).map((m) => {
        const list = vehiclesByMfg.get(m.id) || [];
        return {
          ...m,
          vehicleCount: list.length,
          vehicles: list,
        };
      });

      return res.json({ manufacturers: enriched });
    } catch (err) {
      return next(err);
    }
  }

  async function createManufacturer(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const validation = validateManufacturerPayload(req.body, { isPartial: false });
      if (!validation.isValid) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: validation.errors[0],
            details: validation.errors,
          },
        });
      }

      const { data: duplicate } = await supabase
        .from('manufacturers')
        .select('id, name, slug')
        .or(`slug.eq.${validation.data.slug},name.ilike.${validation.data.name}`)
        .maybeSingle();

      if (duplicate) {
        return res.status(409).json({
          error: {
            code: 'DUPLICATE_MANUFACTURER',
            message: `Manufacturer "${duplicate.name}" (slug: ${duplicate.slug}) already exists.`,
          },
        });
      }

      const { data: created, error } = await supabase
        .from('manufacturers')
        .insert(validation.data)
        .select('*')
        .single();

      if (error) throw new Error(error.message);

      await recordAuditLog(supabase, {
        actorUserId: req.adminUser.id,
        actorEmail: req.adminUser.email,
        action: 'manufacturer.create',
        entityType: 'manufacturer',
        entityId: created.id,
        entityLabel: created.name,
        metadata: { slug: created.slug },
        ipAddress: getClientIp(req),
      });

      return res.status(201).json({ manufacturer: { ...created, vehicleCount: 0, vehicles: [] } });
    } catch (err) {
      return next(err);
    }
  }

  async function updateManufacturer(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const { id } = req.params;
      if (!/^[0-9a-f-]{36}$/i.test(id)) {
        return res.status(400).json({
          error: { code: 'INVALID_ID', message: 'Invalid manufacturer ID format.' },
        });
      }

      const validation = validateManufacturerPayload(req.body, { isPartial: true });
      if (!validation.isValid) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: validation.errors[0],
            details: validation.errors,
          },
        });
      }

      if (validation.data.slug) {
        const { data: conflict } = await supabase
          .from('manufacturers')
          .select('id')
          .eq('slug', validation.data.slug)
          .neq('id', id)
          .maybeSingle();

        if (conflict) {
          return res.status(409).json({
            error: {
              code: 'DUPLICATE_SLUG',
              message: `Slug "${validation.data.slug}" is already assigned to another manufacturer.`,
            },
          });
        }
      }

      const { data: updated, error } = await supabase
        .from('manufacturers')
        .update(validation.data)
        .eq('id', id)
        .select('*')
        .single();

      if (error) throw new Error(error.message);

      await recordAuditLog(supabase, {
        actorUserId: req.adminUser.id,
        actorEmail: req.adminUser.email,
        action: 'manufacturer.update',
        entityType: 'manufacturer',
        entityId: updated.id,
        entityLabel: updated.name,
        metadata: { updatedFields: Object.keys(validation.data) },
        ipAddress: getClientIp(req),
      });

      return res.json({ manufacturer: updated });
    } catch (err) {
      return next(err);
    }
  }

  async function deleteManufacturer(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const { id } = req.params;
      if (!/^[0-9a-f-]{36}$/i.test(id)) {
        return res.status(400).json({
          error: { code: 'INVALID_ID', message: 'Invalid manufacturer ID format.' },
        });
      }

      const { count, error: countErr } = await supabase
        .from('vehicles')
        .select('id', { count: 'exact', head: true })
        .eq('manufacturer_id', id);

      if (countErr) throw new Error(countErr.message);

      if ((count ?? 0) > 0) {
        return res.status(409).json({
          error: {
            code: 'MANUFACTURER_HAS_VEHICLES',
            message: `Cannot delete manufacturer because ${count} vehicle(s) reference it. Reassign or remove those vehicles first.`,
          },
        });
      }

      const { data: existing } = await supabase
        .from('manufacturers')
        .select('id, name, slug')
        .eq('id', id)
        .maybeSingle();

      if (!existing) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Manufacturer not found.' },
        });
      }

      const { error } = await supabase.from('manufacturers').delete().eq('id', id);
      if (error) throw new Error(error.message);

      await recordAuditLog(supabase, {
        actorUserId: req.adminUser.id,
        actorEmail: req.adminUser.email,
        action: 'manufacturer.delete',
        entityType: 'manufacturer',
        entityId: existing.id,
        entityLabel: existing.name,
        metadata: { slug: existing.slug },
        ipAddress: getClientIp(req),
      });

      return res.json({ deleted: true, id });
    } catch (err) {
      return next(err);
    }
  }

  async function uploadImage(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const fileCheck = validateUploadedImage(
        req.body,
        req.headers['content-type'],
        req.headers['x-file-name']
      );

      if (!fileCheck.isValid) {
        return res.status(400).json({
          error: {
            code: 'INVALID_IMAGE',
            message: fileCheck.error,
          },
        });
      }

      const bucketStatus = await ensureStorageBucket(supabase);
      if (!bucketStatus.ok) {
        return res.status(503).json({
          error: {
            code: 'STORAGE_UNAVAILABLE',
            message: `Unable to access Supabase Storage bucket "${STORAGE_BUCKET}".`,
          },
        });
      }

      const rawFolder = String(req.headers['x-upload-folder'] || 'vehicles').trim().toLowerCase();
      const folder = rawFolder === 'manufacturers' ? 'manufacturers' : 'vehicles';
      const objectPath = `${folder}/${Date.now()}-${randomUUID().slice(0, 8)}-${fileCheck.safeBaseName}.${fileCheck.extension}`;

      const { error: uploadErr } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(objectPath, req.body, {
          contentType: fileCheck.mimeType,
          cacheControl: '31536000',
          upsert: false,
        });

      if (uploadErr) throw new Error(uploadErr.message);

      const { data: pubUrlData } = supabase.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(objectPath);

      await recordAuditLog(supabase, {
        actorUserId: req.adminUser.id,
        actorEmail: req.adminUser.email,
        action: 'storage.image_upload',
        entityType: 'storage_object',
        entityId: objectPath,
        entityLabel: objectPath,
        metadata: { bucket: STORAGE_BUCKET, mimeType: fileCheck.mimeType, bytes: req.body.length },
        ipAddress: getClientIp(req),
      });

      return res.status(201).json({
        bucket: STORAGE_BUCKET,
        path: objectPath,
        publicUrl: pubUrlData?.publicUrl || '',
      });
    } catch (err) {
      return next(err);
    }
  }

  async function deleteImage(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const publicUrlOrPath = String(req.body?.path || req.body?.url || '').trim();
      if (!publicUrlOrPath) {
        return res.status(400).json({
          error: { code: 'VALIDATION_ERROR', message: 'Image path or URL is required.' },
        });
      }

      const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`;
      let objectPath = publicUrlOrPath;
      if (publicUrlOrPath.includes(marker)) {
        objectPath = publicUrlOrPath.split(marker)[1];
      }
      objectPath = decodeURIComponent(objectPath).replace(/^\/+/, '');

      if (!objectPath || objectPath.includes('..') || publicUrlOrPath.startsWith('/images/')) {
        return res.json({ removed: false, skippedLocalAsset: true });
      }

      const { error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([objectPath]);

      if (error) throw new Error(error.message);

      await recordAuditLog(supabase, {
        actorUserId: req.adminUser.id,
        actorEmail: req.adminUser.email,
        action: 'storage.image_delete',
        entityType: 'storage_object',
        entityId: objectPath,
        entityLabel: objectPath,
        metadata: { bucket: STORAGE_BUCKET },
        ipAddress: getClientIp(req),
      });

      return res.json({ removed: true, path: objectPath });
    } catch (err) {
      return next(err);
    }
  }

  async function uploadAudio(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const fileCheck = validateUploadedAudio(
        req.body,
        req.headers['content-type'],
        req.headers['x-file-name']
      );

      if (!fileCheck.isValid) {
        return res.status(400).json({
          error: {
            code: 'INVALID_AUDIO',
            message: fileCheck.error,
          },
        });
      }

      const bucketStatus = await ensureAudioStorageBucket(supabase);
      if (!bucketStatus.ok) {
        return res.status(503).json({
          error: {
            code: 'STORAGE_UNAVAILABLE',
            message: `Unable to access Supabase Storage bucket "${AUDIO_STORAGE_BUCKET}".`,
          },
        });
      }

      const objectPath = `vehicles/${Date.now()}-${randomUUID().slice(0, 8)}-${fileCheck.safeBaseName}.${fileCheck.extension}`;

      const { error: uploadErr } = await supabase.storage
        .from(AUDIO_STORAGE_BUCKET)
        .upload(objectPath, req.body, {
          contentType: fileCheck.mimeType,
          cacheControl: '31536000',
          upsert: false,
        });

      if (uploadErr) throw new Error(uploadErr.message);

      const { data: pubUrlData } = supabase.storage
        .from(AUDIO_STORAGE_BUCKET)
        .getPublicUrl(objectPath);

      await recordAuditLog(supabase, {
        actorUserId: req.adminUser.id,
        actorEmail: req.adminUser.email,
        action: 'storage.audio_upload',
        entityType: 'storage_object',
        entityId: objectPath,
        entityLabel: objectPath,
        metadata: {
          bucket: AUDIO_STORAGE_BUCKET,
          mimeType: fileCheck.mimeType,
          bytes: req.body.length,
        },
        ipAddress: getClientIp(req),
      });

      return res.status(201).json({
        bucket: AUDIO_STORAGE_BUCKET,
        path: objectPath,
        publicUrl: pubUrlData?.publicUrl || '',
      });
    } catch (err) {
      return next(err);
    }
  }

  async function deleteAudio(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const publicUrlOrPath = String(req.body?.path || req.body?.url || '').trim();
      if (!publicUrlOrPath) {
        return res.status(400).json({
          error: { code: 'VALIDATION_ERROR', message: 'Audio path or URL is required.' },
        });
      }

      const marker = `/storage/v1/object/public/${AUDIO_STORAGE_BUCKET}/`;
      let objectPath = publicUrlOrPath;
      if (publicUrlOrPath.includes(marker)) {
        objectPath = publicUrlOrPath.split(marker)[1];
      }
      objectPath = decodeURIComponent(objectPath).replace(/^\/+/, '');

      if (!objectPath || objectPath.includes('..') || publicUrlOrPath.startsWith('/audio/')) {
        return res.json({ removed: false, skippedLocalAsset: true });
      }

      const { error } = await supabase.storage
        .from(AUDIO_STORAGE_BUCKET)
        .remove([objectPath]);

      if (error) throw new Error(error.message);

      await recordAuditLog(supabase, {
        actorUserId: req.adminUser.id,
        actorEmail: req.adminUser.email,
        action: 'storage.audio_delete',
        entityType: 'storage_object',
        entityId: objectPath,
        entityLabel: objectPath,
        metadata: { bucket: AUDIO_STORAGE_BUCKET },
        ipAddress: getClientIp(req),
      });

      return res.json({ removed: true, path: objectPath });
    } catch (err) {
      return next(err);
    }
  }

  async function listUsers(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const { page, pageSize } = parsePagination(req.query, 15, 100);
      const search = String(req.query.search || '').trim().toLowerCase();
      const registeredAfter = req.query.registeredAfter ? Date.parse(req.query.registeredAfter) : null;
      const registeredBefore = req.query.registeredBefore ? Date.parse(req.query.registeredBefore) : null;

      const [authUsers, profilesRes, prefsRes, adminRolesRes] = await Promise.all([
        listAllAuthUsers(supabase),
        supabase
          .from('profiles')
          .select('id, full_name, phone, city, preferred_vehicle_type, created_at'),
        supabase
          .from('user_preferences')
          .select('user_id, preferred_vehicle_type, preferred_fuel_types, budget_min, budget_max, preferred_usage, marketing_opt_in, communication_topics'),
        supabase
          .from('admin_roles')
          .select('user_id, role, is_active'),
      ]);

      const profileMap = new Map((profilesRes.data ?? []).map((p) => [p.id, p]));
      const prefsMap = new Map((prefsRes.data ?? []).map((p) => [p.user_id, p]));
      const adminRoleMap = new Map((adminRolesRes.data ?? []).map((r) => [r.user_id, r]));

      const normalized = authUsers.map((u) => {
        const prof = profileMap.get(u.id);
        const pref = prefsMap.get(u.id);
        const adminRow = adminRoleMap.get(u.id);
        const isSuspended =
          Boolean(u.banned_until) && Date.parse(u.banned_until) > Date.now();
        const isAdminRole =
          (adminRow ? adminRow.is_active && adminRow.role === 'admin' : false) ||
          u.app_metadata?.role === 'admin';

        return {
          id: u.id,
          email: u.email,
          fullName:
            prof?.full_name ||
            u.user_metadata?.full_name ||
            u.email?.split('@')[0] ||
            'User',
          city: prof?.city || null,
          preferredVehicleType: prof?.preferred_vehicle_type || pref?.preferred_vehicle_type || 'any',
          role: isAdminRole ? 'admin' : 'customer',
          emailConfirmed: Boolean(u.email_confirmed_at),
          status: isSuspended ? 'suspended' : 'active',
          createdAt: u.created_at,
          lastSignInAt: u.last_sign_in_at || null,
          preferences: pref
            ? {
                preferredVehicleType: pref.preferred_vehicle_type,
                preferredFuelTypes: pref.preferred_fuel_types || [],
                budgetMin: pref.budget_min,
                budgetMax: pref.budget_max,
                preferredUsage: pref.preferred_usage,
                marketingOptIn: Boolean(pref.marketing_opt_in),
                communicationTopics: pref.communication_topics || [],
              }
            : null,
        };
      });

      const filtered = normalized.filter((u) => {
        if (search) {
          const hay = `${u.fullName} ${u.email} ${u.city || ''}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        const createdMs = Date.parse(u.createdAt || 0);
        if (registeredAfter && !Number.isNaN(registeredAfter) && createdMs < registeredAfter) {
          return false;
        }
        if (registeredBefore && !Number.isNaN(registeredBefore)) {
          // Include entire end date
          if (createdMs > registeredBefore + 86_400_000) return false;
        }
        return true;
      });

      filtered.sort(
        (a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0)
      );

      const start = (page - 1) * pageSize;
      return res.json({
        users: filtered.slice(start, start + pageSize),
        totalCount: filtered.length,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
      });
    } catch (err) {
      return next(err);
    }
  }

  async function updateUserStatus(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const { id } = req.params;
      const action = String(req.body?.status || '').trim().toLowerCase();

      if (!/^[0-9a-f-]{36}$/i.test(id)) {
        return res.status(400).json({
          error: { code: 'INVALID_ID', message: 'Invalid user ID format.' },
        });
      }
      if (id === req.adminUser.id) {
        return res.status(400).json({
          error: {
            code: 'SELF_MODIFICATION_BLOCKED',
            message: 'Administrators cannot suspend their own account.',
          },
        });
      }
      if (action !== 'suspended' && action !== 'active') {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Status must be "active" or "suspended".',
          },
        });
      }

      const { data: targetRes, error: fetchErr } = await supabase.auth.admin.getUserById(id);
      if (fetchErr || !targetRes?.user) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Target user not found.' },
        });
      }

      if (targetRes.user.app_metadata?.role === 'admin') {
        return res.status(403).json({
          error: {
            code: 'ADMIN_TARGET_PROTECTED',
            message: 'Cannot suspend another administrator account from the dashboard.',
          },
        });
      }

      const { error: updErr } = await supabase.auth.admin.updateUserById(id, {
        ban_duration: action === 'suspended' ? '87600h' : 'none',
      });

      if (updErr) throw new Error(updErr.message);

      await recordAuditLog(supabase, {
        actorUserId: req.adminUser.id,
        actorEmail: req.adminUser.email,
        action: action === 'suspended' ? 'user.suspend' : 'user.reactivate',
        entityType: 'user',
        entityId: id,
        entityLabel: targetRes.user.email,
        metadata: { status: action },
        ipAddress: getClientIp(req),
      });

      return res.json({ updated: true, id, status: action });
    } catch (err) {
      return next(err);
    }
  }

  async function deleteUser(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const { id } = req.params;

      if (!/^[0-9a-f-]{36}$/i.test(id)) {
        return res.status(400).json({
          error: { code: 'INVALID_ID', message: 'Invalid user ID format.' },
        });
      }
      if (id === req.adminUser.id) {
        return res.status(400).json({
          error: {
            code: 'SELF_MODIFICATION_BLOCKED',
            message: 'Administrators cannot delete their own account.',
          },
        });
      }

      const { data: targetRes, error: fetchErr } =
        await supabase.auth.admin.getUserById(id);
      if (fetchErr || !targetRes?.user) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Target user not found.' },
        });
      }

      const { data: adminRoleRow } = await supabase
        .from('admin_roles')
        .select('id, role, is_active')
        .eq('user_id', id)
        .eq('role', 'admin')
        .eq('is_active', true)
        .maybeSingle();

      if (targetRes.user.app_metadata?.role === 'admin' || adminRoleRow) {
        return res.status(403).json({
          error: {
            code: 'ADMIN_TARGET_PROTECTED',
            message: 'Cannot delete another administrator account from the dashboard.',
          },
        });
      }

      const { error: delErr } = await supabase.auth.admin.deleteUser(id);
      if (delErr) throw new Error(delErr.message);

      await recordAuditLog(supabase, {
        actorUserId: req.adminUser.id,
        actorEmail: req.adminUser.email,
        action: 'user.delete',
        entityType: 'user',
        entityId: id,
        entityLabel: targetRes.user.email || id,
        metadata: { deletedEmail: targetRes.user.email || null },
        ipAddress: getClientIp(req),
      });

      return res.json({
        deleted: true,
        id,
        email: targetRes.user.email || null,
      });
    } catch (err) {
      return next(err);
    }
  }

  async function getEmailConfig(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const resend = getResendConfig();
      const optedIn = await resolveEligibleRecipients(supabase, {
        audienceType: 'opted_in_all',
        campaignType: 'marketing',
      }).catch(() => []);

      return res.json({
        resendConfigured: resend.isConfigured,
        fromEmail: resend.fromEmail,
        optedInCount: optedIn.length,
        templates: EMAIL_TEMPLATE_DEFINITIONS,
      });
    } catch (err) {
      return next(err);
    }
  }

  async function previewEmail(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const validation = validateEmailCampaignPayload(req.body);
      if (!validation.isValid) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: validation.errors[0],
            details: validation.errors,
          },
        });
      }

      const eligibleRecipients = await resolveEligibleRecipients(
        supabase,
        validation.data
      );
      const html = renderEmailHtml({
        ...validation.data,
        unsubscribeToken: 'preview-token',
      });

      return res.json({
        eligibleRecipientCount: eligibleRecipients.length,
        html,
      });
    } catch (err) {
      return next(err);
    }
  }

  async function sendEmail(req, res, next) {
    try {
      const validation = validateEmailCampaignPayload(req.body);
      if (!validation.isValid) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: validation.errors[0],
            details: validation.errors,
          },
        });
      }

      const result = await emailSender({
        supabase: req.supabaseAdmin,
        adminUser: req.adminUser,
        payload: validation.data,
        ipAddress: getClientIp(req),
      });

      return res.status(result.duplicate ? 200 : 201).json(result);
    } catch (err) {
      return next(err);
    }
  }

  async function listEmailHistory(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const { page, pageSize, from, to } = parsePagination(req.query, 15, 100);
      const { data, count, error } = await supabase
        .from('admin_email_campaigns')
        .select(
          'id, sender_email, sender_identity, subject, template_key, campaign_type, audience_type, audience_filter, recipient_count, sent_count, failed_count, provider, provider_message_ids, status, created_at, sent_at',
          { count: 'exact' }
        )
        .order('created_at', { ascending: false })
        .range(from, to);

      if (error) throw new Error(error.message);

      return res.json({
        campaigns: data ?? [],
        totalCount: count ?? 0,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil((count ?? 0) / pageSize)),
      });
    } catch (err) {
      return next(err);
    }
  }

  async function listActivityLogs(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const { page, pageSize, from, to } = parsePagination(req.query, 20, 100);
      const actionFilter = String(req.query.action || '').trim();
      const entityTypeFilter = String(req.query.entityType || '').trim();

      let query = supabase
        .from('admin_audit_logs')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false });

      if (actionFilter) {
        query = query.ilike('action', `%${slugifyText(actionFilter).replace(/-/g, '%')}%`);
      }
      if (entityTypeFilter) {
        query = query.eq('entity_type', entityTypeFilter);
      }

      query = query.range(from, to);

      const { data, count, error } = await query;
      if (error) throw new Error(error.message);

      return res.json({
        logs: data ?? [],
        totalCount: count ?? 0,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil((count ?? 0) / pageSize)),
      });
    } catch (err) {
      return next(err);
    }
  }

  async function getSettingsStatus(req, res, next) {
    try {
      const supabase = req.supabaseAdmin;
      const resend = getResendConfig();
      const storageCheck = await ensureStorageBucket(supabase);

      return res.json({
        adminUser: req.adminUser,
        storage: {
          bucket: STORAGE_BUCKET,
          ready: storageCheck.ok,
        },
        resend: {
          configured: resend.isConfigured,
          fromEmail: resend.fromEmail,
        },
        supabaseAuthNote:
          'Supabase Authentication handles signup confirmation and password recovery separately from Resend promotional/admin campaigns.',
      });
    } catch (err) {
      return next(err);
    }
  }

  return {
    getMe,
    getDashboard,
    listVehicles,
    getVehicleById,
    createVehicle,
    importCatalogVehicles,
    updateVehicle,
    deleteVehicle,
    listManufacturers,
    createManufacturer,
    updateManufacturer,
    deleteManufacturer,
    uploadImage,
    deleteImage,
    uploadAudio,
    deleteAudio,
    listUsers,
    updateUserStatus,
    deleteUser,
    getEmailConfig,
    previewEmail,
    sendEmail,
    listEmailHistory,
    listActivityLogs,
    getSettingsStatus,
  };
}
