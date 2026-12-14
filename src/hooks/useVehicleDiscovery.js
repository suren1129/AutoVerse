import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchActiveVehicles } from '@/services/vehicleService';
import {
  formatChipPrice,
  matchPricePresetId,
  parseDiscoverySearchParams,
  serializeDiscoverySearchParams,
} from '@/utils/discoveryQuery';

const SEARCH_DEBOUNCE_MS = 280;

/**
 * Database-driven vehicle discovery hook for /cars and /bikes.
 * Synchronizes search, multi-facet filters, sorting, and pagination bidirectionally
 * with URL query parameters while protecting against stale/out-of-order responses.
 */
export function useVehicleDiscovery({
  vehicleType,
  fallbackDataset = [],
  pageSize = 9,
  pricePresets = [],
  optionSets = {},
}) {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlState = useMemo(
    () => parseDiscoverySearchParams(searchParams, optionSets),
    [searchParams, optionSets]
  );

  // Controlled search input state (updates immediately as user types; URL + DB debounce 280ms)
  const [searchInput, setSearchInput] = useState(urlState.search);
  const lastCommittedSearchRef = useRef(urlState.search);

  // Keep input synchronized on browser back/forward navigation or external URL resets
  useEffect(() => {
    if (urlState.search !== lastCommittedSearchRef.current) {
      lastCommittedSearchRef.current = urlState.search;
      setSearchInput(urlState.search);
    }
  }, [urlState.search]);

  const commitStateToUrl = useCallback(
    (nextPartialState, { replace = false } = {}) => {
      const merged = {
        ...urlState,
        ...nextPartialState,
      };
      const serialized = serializeDiscoverySearchParams(merged);
      lastCommittedSearchRef.current = merged.search?.trim() || '';
      setSearchParams(serialized, { replace });
    },
    [urlState, setSearchParams]
  );

  // Debounce typing in search input before pushing to URL + fetching from Supabase
  useEffect(() => {
    const trimmedInput = searchInput.trim();
    const trimmedUrl = urlState.search.trim();
    if (trimmedInput === trimmedUrl) return undefined;

    const timer = window.setTimeout(() => {
      lastCommittedSearchRef.current = trimmedInput;
      const serialized = serializeDiscoverySearchParams({
        ...urlState,
        search: trimmedInput,
        page: 1,
      });
      setSearchParams(serialized, { replace: true });
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [searchInput, urlState, setSearchParams]);

  const [vehicles, setVehicles] = useState(fallbackDataset.slice(0, pageSize));
  const [totalCount, setTotalCount] = useState(fallbackDataset.length);
  const [catalogTotalCount, setCatalogTotalCount] = useState(fallbackDataset.length);
  const [totalPages, setTotalPages] = useState(
    Math.max(1, Math.ceil(fallbackDataset.length / pageSize))
  );
  const [source, setSource] = useState('local-fallback');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retryToken, setRetryToken] = useState(0);

  const requestSeqRef = useRef(0);
  const abortControllerRef = useRef(null);

  const queryFilterKey = useMemo(
    () =>
      JSON.stringify({
        vehicleType,
        search: urlState.search.trim(),
        manufacturers: urlState.manufacturers,
        categories: urlState.categories,
        fuels: urlState.fuels,
        transmissions: urlState.transmissions,
        seating: urlState.seating,
        engineBrackets: urlState.engineBrackets,
        minPrice: urlState.minPrice,
        maxPrice: urlState.maxPrice,
        sortBy: urlState.sortBy,
        page: urlState.page,
        pageSize,
        retryToken,
      }),
    [vehicleType, urlState, pageSize, retryToken]
  );

  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const seq = ++requestSeqRef.current;

    setLoading(true);
    setError(null);

    const parsedMinPrice =
      urlState.minPrice !== '' ? Number(urlState.minPrice) : null;
    const parsedMaxPrice =
      urlState.maxPrice !== '' ? Number(urlState.maxPrice) : null;

    fetchActiveVehicles({
      vehicleType,
      search: urlState.search,
      manufacturers: urlState.manufacturers,
      categories: urlState.categories,
      fuels: urlState.fuels,
      transmissions: urlState.transmissions,
      seating: urlState.seating,
      engineBrackets: urlState.engineBrackets,
      minPrice: parsedMinPrice,
      maxPrice: parsedMaxPrice,
      sortBy: urlState.sortBy,
      page: urlState.page,
      pageSize,
      signal: controller.signal,
    })
      .then((res) => {
        if (controller.signal.aborted || seq !== requestSeqRef.current) return;

        // If user navigated to a ?page= beyond available totalPages, clamp cleanly
        if (res.totalCount > 0 && urlState.page > res.totalPages) {
          const clampedParams = serializeDiscoverySearchParams({
            ...urlState,
            page: res.totalPages,
          });
          setSearchParams(clampedParams, { replace: true });
          return;
        }

        setVehicles(res.vehicles);
        setTotalCount(res.totalCount);
        if (typeof res.catalogTotalCount === 'number') {
          setCatalogTotalCount(res.catalogTotalCount);
        }
        setTotalPages(res.totalPages);
        setSource(res.source);
        setError(res.error || null);
        setLoading(false);
      })
      .catch((err) => {
        if (err?.name === 'AbortError' || controller.signal.aborted) return;
        if (seq !== requestSeqRef.current) return;
        setError(err?.message || 'Unable to load vehicles.');
        setLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [queryFilterKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ensure hero catalogTotalCount reflects true DB total even when arriving on a pre-filtered URL
  useEffect(() => {
    const hasFilter =
      Boolean(urlState.search.trim()) ||
      urlState.manufacturers.length > 0 ||
      urlState.categories.length > 0 ||
      urlState.fuels.length > 0 ||
      urlState.transmissions.length > 0 ||
      urlState.seating.length > 0 ||
      urlState.engineBrackets.length > 0 ||
      urlState.minPrice !== '' ||
      urlState.maxPrice !== '';

    if (!hasFilter) return undefined;

    let active = true;
    fetchActiveVehicles({ vehicleType, page: 1, pageSize: 1 })
      .then((res) => {
        if (!active) return;
        if (typeof res.totalCount === 'number' && res.totalCount > 0) {
          setCatalogTotalCount(res.totalCount);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [vehicleType]); // eslint-disable-line react-hooks/exhaustive-deps

  const clearSearch = useCallback(() => {
    lastCommittedSearchRef.current = '';
    setSearchInput('');
    commitStateToUrl({ search: '', page: 1 }, { replace: false });
  }, [commitStateToUrl]);

  const toggleMultiFilter = useCallback(
    (key, value) => {
      const current = Array.isArray(urlState[key]) ? urlState[key] : [];
      const exists = current.includes(value);
      const nextArray = exists
        ? current.filter((entry) => entry !== value)
        : [...current, value];
      commitStateToUrl({ [key]: nextArray, page: 1 }, { replace: false });
    },
    [urlState, commitStateToUrl]
  );

  const setPriceRange = useCallback(
    (minPrice, maxPrice) => {
      const cleanMin =
        minPrice === null || minPrice === undefined || minPrice === ''
          ? ''
          : String(minPrice).replace(/[^0-9]/g, '');
      const cleanMax =
        maxPrice === null || maxPrice === undefined || maxPrice === ''
          ? ''
          : String(maxPrice).replace(/[^0-9]/g, '');

      commitStateToUrl(
        { minPrice: cleanMin, maxPrice: cleanMax, page: 1 },
        { replace: false }
      );
    },
    [commitStateToUrl]
  );

  const clearFilterKey = useCallback(
    (key, value = null) => {
      if (key === 'price') {
        commitStateToUrl({ minPrice: '', maxPrice: '', page: 1 });
        return;
      }
      const current = urlState[key];
      if (Array.isArray(current) && value !== null) {
        commitStateToUrl({
          [key]: current.filter((entry) => entry !== value),
          page: 1,
        });
        return;
      }
      commitStateToUrl({
        [key]: Array.isArray(current) ? [] : '',
        page: 1,
      });
    },
    [urlState, commitStateToUrl]
  );

  const clearAllFilters = useCallback(() => {
    commitStateToUrl({
      manufacturers: [],
      categories: [],
      fuels: [],
      transmissions: [],
      seating: [],
      engineBrackets: [],
      minPrice: '',
      maxPrice: '',
      page: 1,
    });
  }, [commitStateToUrl]);

  const resetAll = useCallback(() => {
    lastCommittedSearchRef.current = '';
    setSearchInput('');
    setSearchParams(new URLSearchParams(), { replace: false });
  }, [setSearchParams]);

  const setSortBy = useCallback(
    (nextSort) => {
      commitStateToUrl({ sortBy: nextSort, page: 1 });
    },
    [commitStateToUrl]
  );

  const setPage = useCallback(
    (nextPage) => {
      const clamped = Math.max(1, Math.min(Number(nextPage) || 1, totalPages));
      commitStateToUrl({ page: clamped });
    },
    [commitStateToUrl, totalPages]
  );

  const retry = useCallback(() => {
    setRetryToken((prev) => prev + 1);
  }, []);

  const filters = useMemo(
    () => ({
      manufacturers: urlState.manufacturers,
      categories: urlState.categories,
      fuels: urlState.fuels,
      transmissions: urlState.transmissions,
      seating: urlState.seating,
      engineBrackets: urlState.engineBrackets,
      minPrice: urlState.minPrice,
      maxPrice: urlState.maxPrice,
      pricePresetId: matchPricePresetId(
        urlState.minPrice,
        urlState.maxPrice,
        pricePresets
      ),
    }),
    [urlState, pricePresets]
  );

  const activeFilterChips = useMemo(() => {
    const chips = [];
    filters.manufacturers.forEach((v) =>
      chips.push({ key: 'manufacturers', value: v, label: v })
    );
    filters.categories.forEach((v) =>
      chips.push({ key: 'categories', value: v, label: v })
    );
    filters.fuels.forEach((v) =>
      chips.push({ key: 'fuels', value: v, label: v })
    );
    filters.transmissions.forEach((v) =>
      chips.push({ key: 'transmissions', value: v, label: v })
    );
    filters.seating.forEach((v) =>
      chips.push({ key: 'seating', value: v, label: `${v} Seats` })
    );
    filters.engineBrackets.forEach((v) => {
      const matched = optionSets.engineBrackets?.find(
        (opt) => (opt.id ?? opt.value) === v
      );
      chips.push({
        key: 'engineBrackets',
        value: v,
        label: matched?.label || v,
      });
    });

    if (filters.minPrice !== '' || filters.maxPrice !== '') {
      const minLabel = filters.minPrice ? formatChipPrice(filters.minPrice) : '₹0';
      const maxLabel = filters.maxPrice ? formatChipPrice(filters.maxPrice) : '+';
      chips.push({
        key: 'price',
        value: 'price',
        label: `Price: ${minLabel} – ${maxLabel}`,
      });
    }

    return chips;
  }, [filters, optionSets.engineBrackets]);

  const isSearchingPending = searchInput.trim() !== urlState.search.trim();

  return {
    query: searchInput,
    committedQuery: urlState.search,
    setQuery: setSearchInput,
    clearSearch,
    filters,
    sortBy: urlState.sortBy,
    setSortBy,
    page: urlState.page,
    pageSize,
    totalPages,
    setPage,
    vehicles,
    totalCount,
    catalogTotalCount,
    source,
    error,
    loading: loading || isSearchingPending,
    isQuerying: loading,
    retry,
    toggleMultiFilter,
    setPriceRange,
    clearFilterKey,
    clearAllFilters,
    resetAll,
    activeFilterChips,
    activeFilterCount: activeFilterChips.length,
  };
}
