import { useCallback, useMemo, useState } from 'react';

const DEFAULT_FILTERS = {
  manufacturers: [],
  fuels: [],
  categories: [],
  transmissions: [],
  seating: [],
  engineBrackets: [],
  minPrice: '',
  maxPrice: '',
  pricePresetId: '',
};

/**
 * Reusable multi-facet vehicle filter & sorting hook supporting both
 * Cars and Motorcycles discovery pages.
 */
export function useVehicleFilters(items = [], initialSort = 'recommended') {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortBy, setSortBy] = useState(initialSort);

  const toggleMultiFilter = useCallback((key, value) => {
    setFilters((prev) => {
      const current = prev[key] ?? [];
      const exists = current.includes(value);
      return {
        ...prev,
        [key]: exists
          ? current.filter((entry) => entry !== value)
          : [...current, value],
      };
    });
  }, []);

  const setPriceRange = useCallback((minPrice, maxPrice, pricePresetId = '') => {
    setFilters((prev) => ({
      ...prev,
      minPrice: minPrice === null || minPrice === '' ? '' : String(minPrice),
      maxPrice: maxPrice === null || maxPrice === '' ? '' : String(maxPrice),
      pricePresetId,
    }));
  }, []);

  const clearFilterKey = useCallback((key, value = null) => {
    setFilters((prev) => {
      if (key === 'price') {
        return { ...prev, minPrice: '', maxPrice: '', pricePresetId: '' };
      }
      if (Array.isArray(prev[key]) && value !== null) {
        return {
          ...prev,
          [key]: prev[key].filter((item) => item !== value),
        };
      }
      return {
        ...prev,
        [key]: Array.isArray(prev[key]) ? [] : '',
      };
    });
  }, []);

  const clearAllFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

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
    filters.engineBrackets.forEach((v) =>
      chips.push({ key: 'engineBrackets', value: v, label: v })
    );
    if (filters.minPrice !== '' || filters.maxPrice !== '') {
      const minLabel = filters.minPrice
        ? `₹${(Number(filters.minPrice) / 100000).toFixed(1).replace(/\.0$/, '')}L`
        : '₹0';
      const maxLabel = filters.maxPrice
        ? `₹${(Number(filters.maxPrice) / 100000).toFixed(1).replace(/\.0$/, '')}L`
        : '+';
      chips.push({
        key: 'price',
        value: 'price',
        label: `Price: ${minLabel} – ${maxLabel}`,
      });
    }
    return chips;
  }, [filters]);

  const filteredItems = useMemo(() => {
    const min = filters.minPrice !== '' ? Number(filters.minPrice) : null;
    const max = filters.maxPrice !== '' ? Number(filters.maxPrice) : null;

    const matched = items.filter((item) => {
      if (
        filters.manufacturers.length > 0 &&
        !filters.manufacturers.includes(item.manufacturer)
      ) {
        return false;
      }

      if (
        filters.categories.length > 0 &&
        !filters.categories.includes(item.category)
      ) {
        return false;
      }

      if (filters.fuels.length > 0) {
        const itemFuels = item.fuelOptions?.length
          ? item.fuelOptions
          : [item.fuelType];
        const matchesFuel = filters.fuels.some((f) => itemFuels.includes(f));
        if (!matchesFuel) return false;
      }

      if (filters.transmissions.length > 0) {
        const itemTrans = item.transmissionOptions?.length
          ? item.transmissionOptions
          : [item.transmission];
        const matchesTrans = filters.transmissions.some((t) =>
          itemTrans.includes(t)
        );
        if (!matchesTrans) return false;
      }

      if (filters.seating.length > 0) {
        const seats = Number(item.seatingCapacity);
        const matchesSeat = filters.seating.some((opt) =>
          opt === '7+' ? seats >= 7 : seats === Number(opt)
        );
        if (!matchesSeat) return false;
      }

      if (
        filters.engineBrackets.length > 0 &&
        !filters.engineBrackets.includes(item.engineBracket)
      ) {
        return false;
      }

      if (min !== null && !Number.isNaN(min) && item.price < min) {
        return false;
      }

      if (max !== null && !Number.isNaN(max) && item.price > max) {
        return false;
      }

      return true;
    });

    const sorted = [...matched];
    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'name-asc':
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'latest':
        sorted.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
        break;
      case 'recommended':
      default:
        sorted.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
        break;
    }

    return sorted;
  }, [items, filters, sortBy]);

  return {
    filters,
    sortBy,
    setSortBy,
    toggleMultiFilter,
    setPriceRange,
    clearFilterKey,
    clearAllFilters,
    activeFilterChips,
    activeFilterCount: activeFilterChips.length,
    filteredItems,
  };
}
