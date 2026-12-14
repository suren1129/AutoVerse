import { useMemo, useState } from 'react';

/**
 * Reusable live case-insensitive search hook across vehicle manufacturer,
 * model, name, category, fuel type, and keyword tags.
 */
export function useVehicleSearch(items = [], initialQuery = '') {
  const [query, setQuery] = useState(initialQuery);

  const searchedItems = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return items;

    const terms = normalized.split(/\s+/).filter(Boolean);

    return items.filter((item) => {
      const haystack = [
        item.manufacturer,
        item.model,
        item.name,
        item.variant,
        item.category,
        item.fuelType,
        ...(item.keywords ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return terms.every((term) => haystack.includes(term));
    });
  }, [items, query]);

  const clearSearch = () => setQuery('');

  return {
    query,
    setQuery,
    clearSearch,
    searchedItems,
  };
}
