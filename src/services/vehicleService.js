import { supabase } from '@/lib/supabaseClient';
import { CARS } from '@/data/cars';
import { BIKES } from '@/data/bikes';
import { CAR_MANUFACTURERS, BIKE_MANUFACTURERS } from '@/data/manufacturers';

const VALID_SORT_ALIASES = {
  recommended: 'recommended',
  'price-asc': 'price-asc',
  'price-low': 'price-asc',
  'price-desc': 'price-desc',
  'price-high': 'price-desc',
  'name-asc': 'name-asc',
  name: 'name-asc',
  latest: 'latest',
  newest: 'latest',
};

let manufacturerCache = {
  data: null,
  fetchedAt: 0,
  promise: null,
};

const MANUFACTURER_CACHE_TTL_MS = 60_000;

export function normalizeSortOption(sortBy) {
  if (!sortBy || typeof sortBy !== 'string') return 'recommended';
  const key = sortBy.trim().toLowerCase();
  return VALID_SORT_ALIASES[key] || 'recommended';
}

function toStringArray(singleValue, multiValues) {
  const result = [];
  if (Array.isArray(multiValues)) {
    multiValues.forEach((v) => {
      const clean = String(v ?? '').trim();
      if (clean && !result.includes(clean)) result.push(clean);
    });
  }
  if (typeof singleValue === 'string' && singleValue.trim()) {
    const clean = singleValue.trim();
    if (!result.includes(clean)) result.push(clean);
  }
  return result;
}

function toFinitePrice(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.floor(num);
}

function toPgArrayLiteral(values) {
  const quoted = values.map(
    (v) => `"${String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
  );
  return `{${quoted.join(',')}}`;
}

function toPostgrestInList(values) {
  return values
    .map((v) => `"${String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`)
    .join(',');
}

function sanitizePostgrestPattern(term) {
  return String(term || '')
    .replace(/[,()%*\\"{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getLocalDataset(vehicleType) {
  if (vehicleType === 'car') return CARS;
  if (vehicleType === 'bike') return BIKES;
  return [...CARS, ...BIKES];
}

function getLocalManufacturers(vehicleType) {
  if (vehicleType === 'car') return CAR_MANUFACTURERS;
  if (vehicleType === 'bike') return BIKE_MANUFACTURERS;
  return Array.from(new Set([...CAR_MANUFACTURERS, ...BIKE_MANUFACTURERS])).sort();
}

/**
 * Maps a Supabase `vehicles` row (with joined `manufacturers`) to the unified
 * AutoVerse frontend vehicle schema, preserving slugs and legacy IDs.
 */
export function mapDbVehicleToModel(row) {
  if (!row) return null;
  const manufacturerName = row.manufacturers?.name || row.manufacturer || 'Unknown';

  return {
    id: row.legacy_id || row.id,
    dbId: row.id,
    slug: row.slug,
    vehicleType: row.vehicle_type,
    manufacturer: manufacturerName,
    manufacturerSlug: row.manufacturers?.slug || null,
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
        : row.transmission
          ? [row.transmission]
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
    soundPreviews:
      row.specifications?.soundPreviews && typeof row.specifications.soundPreviews === 'object'
        ? row.specifications.soundPreviews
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
    isActive: row.is_active !== false,
    updatedAt: row.updated_at || null,
  };
}

/**
 * Pure local filtering, searching, sorting, and pagination fallback matching
 * the Supabase database query semantics so offline/fallback mode is consistent.
 */
export function filterAndPaginateLocalVehicles(
  dataset,
  {
    search = '',
    manufacturers = [],
    categories = [],
    fuels = [],
    transmissions = [],
    seating = [],
    engineBrackets = [],
    minPrice = null,
    maxPrice = null,
    sortBy = 'recommended',
    page = null,
    pageSize = 24,
  } = {}
) {
  const normalizedSearch = String(search || '').trim().toLowerCase();
  const terms = normalizedSearch ? normalizedSearch.split(/\s+/).filter(Boolean) : [];
  const lowerManufacturers = manufacturers.map((m) => m.toLowerCase());
  const lowerCategories = categories.map((c) => c.toLowerCase());
  const lowerFuels = fuels.map((f) => f.toLowerCase());
  const lowerTransmissions = transmissions.map((t) => t.toLowerCase());
  const lowerBrackets = engineBrackets.map((b) => b.toLowerCase());

  const matched = dataset.filter((item) => {
    if (terms.length > 0) {
      const haystack = [
        item.manufacturer,
        item.model,
        item.name,
        item.variant,
        item.category,
        item.fuelType,
        ...(item.fuelOptions ?? []),
        item.transmission,
        item.engineBracket,
        item.description,
        ...(item.keywords ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      if (!terms.every((t) => haystack.includes(t))) return false;
    }

    if (lowerManufacturers.length > 0) {
      const mName = String(item.manufacturer || '').toLowerCase();
      const mSlug = String(item.manufacturerSlug || mName).toLowerCase().replace(/\s+/g, '-');
      if (!lowerManufacturers.some((m) => m === mName || m === mSlug)) return false;
    }

    if (lowerCategories.length > 0) {
      if (!lowerCategories.includes(String(item.category || '').toLowerCase())) {
        return false;
      }
    }

    if (lowerFuels.length > 0) {
      const itemFuels = (item.fuelOptions?.length ? item.fuelOptions : [item.fuelType])
        .filter(Boolean)
        .map((f) => String(f).toLowerCase());
      if (!lowerFuels.some((f) => itemFuels.includes(f))) return false;
    }

    if (lowerTransmissions.length > 0) {
      const itemTrans = (
        item.transmissionOptions?.length ? item.transmissionOptions : [item.transmission]
      )
        .filter(Boolean)
        .map((t) => String(t).toLowerCase());
      if (!lowerTransmissions.some((t) => itemTrans.includes(t))) return false;
    }

    if (seating.length > 0) {
      const seats = Number(item.seatingCapacity);
      const matchesSeat = seating.some((opt) =>
        opt === '7+' ? seats >= 7 : seats === Number(opt)
      );
      if (!matchesSeat) return false;
    }

    if (lowerBrackets.length > 0) {
      if (!lowerBrackets.includes(String(item.engineBracket || '').toLowerCase())) {
        return false;
      }
    }

    if (minPrice !== null && Number(item.price) < minPrice) return false;
    if (maxPrice !== null && Number(item.price) > maxPrice) return false;

    return true;
  });

  const safeSort = normalizeSortOption(sortBy);
  const sorted = [...matched];
  switch (safeSort) {
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price || a.name.localeCompare(b.name));
      break;
    case 'name-asc':
      sorted.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'latest':
      sorted.sort(
        (a, b) =>
          Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)) ||
          String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')) ||
          a.name.localeCompare(b.name)
      );
      break;
    case 'recommended':
    default:
      sorted.sort(
        (a, b) =>
          Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)) ||
          a.price - b.price ||
          a.name.localeCompare(b.name)
      );
      break;
  }

  const totalCount = sorted.length;
  const safePageSize = Math.min(Math.max(Number(pageSize) || 24, 1), 100);
  const isPaginated = typeof page === 'number' && Number.isFinite(page) && page >= 1;
  const totalPages = isPaginated ? Math.max(1, Math.ceil(totalCount / safePageSize)) : 1;
  const safePage = isPaginated ? Math.min(Math.floor(page), totalPages) : 1;
  const sliced = isPaginated
    ? sorted.slice((safePage - 1) * safePageSize, safePage * safePageSize)
    : sorted;

  return {
    vehicles: sliced,
    totalCount,
    catalogTotalCount: dataset.length,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
  };
}

async function getAllManufacturersCached() {
  if (!supabase) return [];
  const now = Date.now();
  if (
    manufacturerCache.data &&
    now - manufacturerCache.fetchedAt < MANUFACTURER_CACHE_TTL_MS
  ) {
    return manufacturerCache.data;
  }

  if (!manufacturerCache.promise) {
    manufacturerCache.promise = supabase
      .from('manufacturers')
      .select('id, name, slug')
      .order('name', { ascending: true })
      .then(({ data, error }) => {
        manufacturerCache.promise = null;
        if (error || !data) return manufacturerCache.data || [];
        manufacturerCache.data = data;
        manufacturerCache.fetchedAt = Date.now();
        return data;
      })
      .catch(() => {
        manufacturerCache.promise = null;
        return manufacturerCache.data || [];
      });
  }

  return manufacturerCache.promise;
}

/**
 * Fetches distinct active manufacturer names for a given vehicleType from Supabase
 * (with local fallback when offline/unconfigured).
 */
export async function fetchManufacturersByType(vehicleType) {
  if (!supabase) {
    return {
      manufacturers: getLocalManufacturers(vehicleType),
      source: 'local-fallback',
    };
  }

  try {
    let query = supabase
      .from('vehicles')
      .select('manufacturers!inner(name, slug)')
      .eq('is_active', true);

    if (vehicleType === 'car' || vehicleType === 'bike') {
      query = query.eq('vehicle_type', vehicleType);
    }

    const { data, error } = await query;
    if (error) throw error;

    const names = Array.from(
      new Set((data ?? []).map((row) => row.manufacturers?.name).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));

    if (names.length === 0) {
      return {
        manufacturers: getLocalManufacturers(vehicleType),
        source: 'local-fallback',
      };
    }

    return {
      manufacturers: names,
      source: 'supabase',
    };
  } catch {
    return {
      manufacturers: getLocalManufacturers(vehicleType),
      source: 'local-fallback',
    };
  }
}

/**
 * Queries active vehicles directly from Supabase PostgreSQL using database-level
 * search, multi-facet filtering, sorting, and exact-count range pagination.
 * Falls back cleanly to identical pure-JS local filtering if Supabase is unavailable.
 */
export async function fetchActiveVehicles({
  vehicleType,
  search = '',
  manufacturer = '',
  manufacturers = [],
  category = '',
  categories = [],
  fuelType = '',
  fuels = [],
  transmission = '',
  transmissions = [],
  seating = [],
  engineBrackets = [],
  minPrice = null,
  maxPrice = null,
  sortBy = 'recommended',
  page = null,
  pageSize = 24,
  signal = null,
} = {}) {
  const manufacturerFilters = toStringArray(manufacturer, manufacturers);
  const categoryFilters = toStringArray(category, categories);
  const fuelFilters = toStringArray(fuelType, fuels);
  const transmissionFilters = toStringArray(transmission, transmissions);
  const seatingFilters = toStringArray('', seating);
  const engineBracketFilters = toStringArray('', engineBrackets);
  const cleanMinPrice = toFinitePrice(minPrice);
  const cleanMaxPrice = toFinitePrice(maxPrice);
  const safeSort = normalizeSortOption(sortBy);
  const cleanSearch = String(search || '').trim();

  const hasActiveFilterOrSearch = Boolean(
    cleanSearch ||
      manufacturerFilters.length > 0 ||
      categoryFilters.length > 0 ||
      fuelFilters.length > 0 ||
      transmissionFilters.length > 0 ||
      seatingFilters.length > 0 ||
      engineBracketFilters.length > 0 ||
      cleanMinPrice !== null ||
      cleanMaxPrice !== null
  );

  const runLocalFallback = (errorMessage = null, reason = null) => {
    const dataset = getLocalDataset(vehicleType);
    const localResult = filterAndPaginateLocalVehicles(dataset, {
      search: cleanSearch,
      manufacturers: manufacturerFilters,
      categories: categoryFilters,
      fuels: fuelFilters,
      transmissions: transmissionFilters,
      seating: seatingFilters,
      engineBrackets: engineBracketFilters,
      minPrice: cleanMinPrice,
      maxPrice: cleanMaxPrice,
      sortBy: safeSort,
      page,
      pageSize,
    });

    return {
      ...localResult,
      source: 'local-fallback',
      error: errorMessage,
      reason,
    };
  };

  if (!supabase) {
    return runLocalFallback(null, 'Supabase is not configured.');
  }

  try {
    const allManufacturers = await getAllManufacturersCached();

    // Resolve manufacturer filter values (supporting both brand names & slugs)
    let resolvedManufacturerIds = null;
    if (manufacturerFilters.length > 0) {
      const targets = manufacturerFilters.map((v) => v.toLowerCase());
      const matched = allManufacturers.filter(
        (m) =>
          targets.includes(m.name.toLowerCase()) ||
          targets.includes(m.slug.toLowerCase())
      );

      if (allManufacturers.length > 0 && matched.length === 0) {
        // Explicit brand filter for an unknown manufacturer cleanly returns 0 results
        return {
          vehicles: [],
          totalCount: 0,
          catalogTotalCount: null,
          page: 1,
          pageSize: Math.min(Math.max(Number(pageSize) || 24, 1), 100),
          totalPages: 1,
          source: 'supabase',
          error: null,
          reason: null,
        };
      }

      if (matched.length > 0) {
        resolvedManufacturerIds = matched.map((m) => m.id);
      }
    }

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
        is_demo_data,
        source_note,
        updated_at,
        manufacturers!inner (
          name,
          slug
        )
      `,
        { count: 'exact' }
      )
      .eq('is_active', true);

    if (signal && typeof query.abortSignal === 'function') {
      query = query.abortSignal(signal);
    }

    if (vehicleType === 'car' || vehicleType === 'bike') {
      query = query.eq('vehicle_type', vehicleType);
    }

    if (resolvedManufacturerIds && resolvedManufacturerIds.length > 0) {
      query = query.in('manufacturer_id', resolvedManufacturerIds);
    } else if (manufacturerFilters.length > 0) {
      query = query.in('manufacturers.name', manufacturerFilters);
    }

    if (categoryFilters.length > 0) {
      query = query.in('category', categoryFilters);
    }

    if (fuelFilters.length > 0) {
      query = query.or(
        `fuel_type.in.(${toPostgrestInList(fuelFilters)}),fuel_options.ov.${toPgArrayLiteral(fuelFilters)}`
      );
    }

    if (transmissionFilters.length > 0) {
      query = query.or(
        `transmission.in.(${toPostgrestInList(transmissionFilters)}),transmission_options.ov.${toPgArrayLiteral(transmissionFilters)}`
      );
    }

    if (seatingFilters.length > 0) {
      const exactSeats = [];
      let includeSevenPlus = false;
      seatingFilters.forEach((opt) => {
        if (opt === '7+') {
          includeSevenPlus = true;
        } else {
          const parsed = Number(opt);
          if (Number.isInteger(parsed) && parsed > 0) {
            exactSeats.push(parsed);
          }
        }
      });

      const seatConditions = [];
      if (exactSeats.length > 0) {
        seatConditions.push(`seating_capacity.in.(${exactSeats.join(',')})`);
      }
      if (includeSevenPlus) {
        seatConditions.push('seating_capacity.gte.7');
      }

      if (seatConditions.length === 1) {
        if (exactSeats.length > 0) {
          query = query.in('seating_capacity', exactSeats);
        } else {
          query = query.gte('seating_capacity', 7);
        }
      } else if (seatConditions.length > 1) {
        query = query.or(seatConditions.join(','));
      }
    }

    if (engineBracketFilters.length > 0) {
      query = query.in('engine_bracket', engineBracketFilters);
    }

    if (cleanMinPrice !== null) {
      query = query.gte('starting_price', cleanMinPrice);
    }

    if (cleanMaxPrice !== null) {
      query = query.lte('starting_price', cleanMaxPrice);
    }

    if (cleanSearch) {
      const rawTerms = cleanSearch.split(/\s+/).filter(Boolean).slice(0, 5);
      rawTerms.forEach((rawTerm) => {
        const safeTerm = sanitizePostgrestPattern(rawTerm);
        if (!safeTerm) return;

        const lowerTerm = safeTerm.toLowerCase();
        const searchClauses = [
          `name.ilike.%${safeTerm}%`,
          `model.ilike.%${safeTerm}%`,
          `variant.ilike.%${safeTerm}%`,
          `category.ilike.%${safeTerm}%`,
          `fuel_type.ilike.%${safeTerm}%`,
          `description.ilike.%${safeTerm}%`,
          `engine_bracket.ilike.%${safeTerm}%`,
        ];

        // Match exact keyword tags (GIN-indexed TEXT[])
        if (/^[a-z0-9-]+$/i.test(lowerTerm)) {
          searchClauses.push(`keywords.cs.${toPgArrayLiteral([lowerTerm])}`);
        }

        // Match matching manufacturer IDs for this search term
        const matchingBrandIds = allManufacturers
          .filter(
            (m) =>
              m.name.toLowerCase().includes(lowerTerm) ||
              m.slug.toLowerCase().includes(lowerTerm)
          )
          .map((m) => m.id);

        if (matchingBrandIds.length > 0) {
          searchClauses.push(`manufacturer_id.in.(${matchingBrandIds.join(',')})`);
        }

        query = query.or(searchClauses.join(','));
      });
    }

    // Apply deterministic database sorting
    if (safeSort === 'price-asc') {
      query = query.order('starting_price', { ascending: true }).order('name', { ascending: true });
    } else if (safeSort === 'price-desc') {
      query = query.order('starting_price', { ascending: false }).order('name', { ascending: true });
    } else if (safeSort === 'name-asc') {
      query = query.order('name', { ascending: true });
    } else if (safeSort === 'latest') {
      query = query
        .order('is_new', { ascending: false })
        .order('updated_at', { ascending: false })
        .order('name', { ascending: true });
    } else {
      query = query
        .order('is_featured', { ascending: false })
        .order('starting_price', { ascending: true })
        .order('name', { ascending: true });
    }

    const safePageSize = Math.min(Math.max(Number(pageSize) || 24, 1), 100);
    const isPaginated = typeof page === 'number' && Number.isFinite(page) && page >= 1;
    const requestedPage = isPaginated ? Math.floor(page) : 1;

    if (isPaginated) {
      const from = (requestedPage - 1) * safePageSize;
      const to = from + safePageSize - 1;
      query = query.range(from, to);
    }

    const { data, count, error } = await query;

    if (error) {
      throw error;
    }

    const mapped = (data ?? []).map(mapDbVehicleToModel).filter(Boolean);
    const totalCount = typeof count === 'number' ? count : mapped.length;
    const totalPages = isPaginated ? Math.max(1, Math.ceil(totalCount / safePageSize)) : 1;

    // Only fall back to local demonstration array when the unfiltered DB catalog is completely empty
    if (!hasActiveFilterOrSearch && totalCount === 0) {
      return runLocalFallback(
        null,
        'Supabase catalog has 0 active rows; using local demonstration dataset.'
      );
    }

    return {
      vehicles: mapped,
      totalCount,
      catalogTotalCount: hasActiveFilterOrSearch ? null : totalCount,
      page: isPaginated ? requestedPage : 1,
      pageSize: safePageSize,
      totalPages,
      source: 'supabase',
      error: null,
      reason: null,
    };
  } catch (err) {
    if (err?.name === 'AbortError' || signal?.aborted) {
      const abortError = new Error('Vehicle search request aborted.');
      abortError.name = 'AbortError';
      throw abortError;
    }

    return runLocalFallback(
      err?.message || 'Unable to reach Supabase catalog.',
      'Supabase query failed; falling back to local dataset.'
    );
  }
}

export async function fetchVehicleBySlug(vehicleType, slug) {
  if (!slug) {
    return { vehicle: null, source: 'local-fallback', error: null };
  }

  if (!supabase) {
    const localMatch =
      getLocalDataset(vehicleType).find((item) => item.slug === slug) || null;
    return { vehicle: localMatch, source: 'local-fallback', error: null };
  }

  try {
    const { data, error } = await supabase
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
      .eq('slug', slug)
      .eq('vehicle_type', vehicleType)
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      // Check if DB has any active vehicles at all before treating as 404 vs unseeded fallback
      const { count } = await supabase
        .from('vehicles')
        .select('id', { count: 'exact', head: true })
        .eq('is_active', true);

      if (!count) {
        const localMatch =
          getLocalDataset(vehicleType).find((item) => item.slug === slug) || null;
        return { vehicle: localMatch, source: 'local-fallback', error: null };
      }

      return { vehicle: null, source: 'supabase', error: null };
    }

    return {
      vehicle: mapDbVehicleToModel(data),
      source: 'supabase',
      error: null,
    };
  } catch (err) {
    const localMatch =
      getLocalDataset(vehicleType).find((item) => item.slug === slug) || null;
    return {
      vehicle: localMatch,
      source: 'local-fallback',
      error: err?.message || 'Unable to load vehicle from Supabase.',
    };
  }
}

export async function resolveVehicleDbIdsBySlugs(slugs = []) {
  if (!supabase || slugs.length === 0) return new Map();

  const { data, error } = await supabase
    .from('vehicles')
    .select('id, slug')
    .in('slug', slugs)
    .eq('is_active', true);

  if (error || !data) return new Map();
  return new Map(data.map((row) => [row.slug, row.id]));
}
