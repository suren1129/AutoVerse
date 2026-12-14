import { normalizeSortOption } from '@/services/vehicleService';

const DEFAULT_DISCOVERY_STATE = {
  search: '',
  manufacturers: [],
  categories: [],
  fuels: [],
  transmissions: [],
  seating: [],
  engineBrackets: [],
  minPrice: '',
  maxPrice: '',
  sortBy: 'recommended',
  page: 1,
};

function normalizeOptionValue(opt) {
  if (typeof opt === 'string') return { value: opt, label: opt };
  const value = String(opt?.value ?? opt?.id ?? opt?.label ?? '');
  const label = String(opt?.label ?? value);
  return { value, label };
}

function parseMultiParam(searchParams, keys = [], allowedOptions = null) {
  const rawTokens = [];
  keys.forEach((key) => {
    const allValues = searchParams.getAll(key);
    allValues.forEach((entry) => {
      String(entry || '')
        .split(',')
        .forEach((part) => {
          const clean = part.trim();
          if (clean) rawTokens.push(clean);
        });
    });
  });

  if (rawTokens.length === 0) return [];

  const normalizedOptions = Array.isArray(allowedOptions)
    ? allowedOptions.map(normalizeOptionValue)
    : null;

  const result = [];
  rawTokens.forEach((token) => {
    let resolved = token;

    if (normalizedOptions && normalizedOptions.length > 0) {
      const lower = token.toLowerCase();
      const slugForm = lower.replace(/-/g, ' ');
      const match = normalizedOptions.find((opt) => {
        const valLower = opt.value.toLowerCase();
        const labelLower = opt.label.toLowerCase();
        return (
          valLower === lower ||
          valLower.replace(/\s+/g, '-') === lower ||
          valLower === slugForm ||
          labelLower === lower
        );
      });
      if (!match) {
        // Invalid/nonexistent filter option in URL is safely ignored unless manufacturers are dynamic
        return;
      }
      resolved = match.value;
    }

    if (!result.includes(resolved)) {
      result.push(resolved);
    }
  });

  return result;
}

function parsePriceParam(rawValue) {
  if (rawValue === null || rawValue === undefined || rawValue === '') return '';
  const trimmed = String(rawValue).trim();
  if (!/^\d+$/.test(trimmed)) return '';
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0 || num > 1_000_000_000) return '';
  return String(Math.floor(num));
}

function parsePageParam(rawValue) {
  if (!rawValue) return 1;
  const parsed = Number(rawValue);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 10_000) return 1;
  return parsed;
}

/**
 * Parses URLSearchParams into validated discovery state, supporting human-friendly
 * aliases (brand/manufacturer, type/category, fuel, seats, engine, sort, page, q/search)
 * while safely sanitizing invalid or tampered query values.
 */
export function parseDiscoverySearchParams(searchParams, optionSets = {}) {
  const params =
    searchParams instanceof URLSearchParams
      ? searchParams
      : new URLSearchParams(searchParams || '');

  const rawSearch = params.get('search') ?? params.get('q') ?? '';
  const search = String(rawSearch).slice(0, 120);

  const manufacturers = parseMultiParam(
    params,
    ['brand', 'brands', 'manufacturer', 'manufacturers'],
    optionSets.manufacturers || null
  );
  const categories = parseMultiParam(
    params,
    ['category', 'categories', 'type'],
    optionSets.categories || null
  );
  const fuels = parseMultiParam(
    params,
    ['fuel', 'fuels'],
    optionSets.fuels || null
  );
  const transmissions = parseMultiParam(
    params,
    ['transmission', 'transmissions'],
    optionSets.transmissions || null
  );
  const seating = parseMultiParam(
    params,
    ['seats', 'seating'],
    optionSets.seating || null
  );
  const engineBrackets = parseMultiParam(
    params,
    ['engine', 'engineBracket', 'engineBrackets'],
    optionSets.engineBrackets || null
  );

  const minPrice = parsePriceParam(params.get('minPrice'));
  const maxPrice = parsePriceParam(params.get('maxPrice'));
  const sortBy = normalizeSortOption(params.get('sort'));
  const page = parsePageParam(params.get('page'));

  return {
    ...DEFAULT_DISCOVERY_STATE,
    search,
    manufacturers,
    categories,
    fuels,
    transmissions,
    seating,
    engineBrackets,
    minPrice,
    maxPrice,
    sortBy,
    page,
  };
}

/**
 * Serializes canonical discovery state to URLSearchParams, omitting defaults
 * so unfiltered pages keep clean URLs.
 */
export function serializeDiscoverySearchParams(state = {}) {
  const next = new URLSearchParams();

  const trimmedSearch = String(state.search || '').trim();
  if (trimmedSearch) next.set('search', trimmedSearch);

  if (state.manufacturers?.length) {
    next.set('brand', state.manufacturers.join(','));
  }
  if (state.categories?.length) {
    next.set('category', state.categories.join(','));
  }
  if (state.fuels?.length) {
    next.set('fuel', state.fuels.join(','));
  }
  if (state.transmissions?.length) {
    next.set('transmission', state.transmissions.join(','));
  }
  if (state.seating?.length) {
    next.set('seats', state.seating.join(','));
  }
  if (state.engineBrackets?.length) {
    next.set('engine', state.engineBrackets.join(','));
  }
  if (state.minPrice !== '' && state.minPrice !== null && state.minPrice !== undefined) {
    next.set('minPrice', String(state.minPrice));
  }
  if (state.maxPrice !== '' && state.maxPrice !== null && state.maxPrice !== undefined) {
    next.set('maxPrice', String(state.maxPrice));
  }

  const safeSort = normalizeSortOption(state.sortBy);
  if (safeSort !== 'recommended') {
    next.set('sort', safeSort);
  }

  const pageNum = Number(state.page) || 1;
  if (pageNum > 1) {
    next.set('page', String(pageNum));
  }

  return next;
}

export function matchPricePresetId(minPrice, maxPrice, pricePresets = []) {
  const normMin = minPrice === null || minPrice === undefined ? '' : String(minPrice);
  const normMax = maxPrice === null || maxPrice === undefined ? '' : String(maxPrice);
  if (normMin === '' && normMax === '') return '';

  const found = pricePresets.find((preset) => {
    const presetMin =
      preset.min === null || preset.min === undefined ? '' : String(preset.min);
    const presetMax =
      preset.max === null || preset.max === undefined ? '' : String(preset.max);
    return presetMin === normMin && presetMax === normMax;
  });

  return found?.id || '';
}

export function formatChipPrice(rupees) {
  const num = Number(rupees);
  if (!Number.isFinite(num)) return '';
  if (num === 0) return '₹0';
  if (num >= 100000) {
    return `₹${(num / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  }
  return `₹${num.toLocaleString('en-IN')}`;
}
