import { useCallback, useEffect, useMemo, useState } from 'react';
import { CompareContext, MAX_COMPARE_ITEMS } from '@/context/contextInstances';
import { useAuth } from '@/hooks/useAuth';
import {
  deleteSavedComparison,
  fetchSavedComparisons,
  renameSavedComparison,
  saveComparisonToSupabase,
} from '@/services/comparisonService';

const STORAGE_KEY = 'autoverse_compare_v1';

function loadStoredCompare() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_COMPARE_ITEMS) : [];
  } catch {
    return [];
  }
}

function toCompareSnapshot(vehicle) {
  return {
    id: vehicle.id,
    dbId: vehicle.dbId || null,
    slug: vehicle.slug,
    vehicleType: vehicle.vehicleType,
    manufacturer: vehicle.manufacturer,
    name: vehicle.name,
    variant: vehicle.variant ?? null,
    category: vehicle.category,
    price: vehicle.price,
    fuelType: vehicle.fuelType,
    transmission: vehicle.transmission,
    image: vehicle.image,
    imageAlt: vehicle.imageAlt,
  };
}

export function CompareProvider({ children }) {
  const { user, isAuthenticated, authLoading, isConfigured } = useAuth();

  const [compareItems, setCompareItems] = useState(loadStoredCompare);
  const [compareFeedback, setCompareFeedback] = useState(null);

  const [savedComparisons, setSavedComparisons] = useState([]);
  const [savedLoading, setSavedLoading] = useState(false);
  const [savedError, setSavedError] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compareItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [compareItems]);

  useEffect(() => {
    if (!compareFeedback) return undefined;
    const timer = window.setTimeout(() => setCompareFeedback(null), 4200);
    return () => window.clearTimeout(timer);
  }, [compareFeedback]);

  // Load saved comparisons when authenticated; clear user-specific list on logout
  useEffect(() => {
    if (authLoading) return undefined;

    if (!isAuthenticated || !user?.id || !isConfigured) {
      setSavedComparisons([]);
      setSavedError('');
      setSavedLoading(false);
      return undefined;
    }

    let active = true;
    setSavedLoading(true);
    setSavedError('');

    fetchSavedComparisons(user.id)
      .then(({ comparisons, error }) => {
        if (!active) return;
        if (error) setSavedError(error);
        else setSavedComparisons(comparisons);
        setSavedLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setSavedError(err?.message || 'Unable to fetch saved comparisons.');
        setSavedLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, user?.id, isConfigured]);

  const compareType = compareItems[0]?.vehicleType ?? null;

  const isInCompare = useCallback(
    (vehicleType, slug) =>
      compareItems.some(
        (item) => item.vehicleType === vehicleType && item.slug === slug
      ),
    [compareItems]
  );

  const addVehicle = useCallback(
    (vehicle) => {
      if (!vehicle?.slug || !vehicle?.vehicleType) {
        return { ok: false, reason: 'invalid' };
      }

      const exists = compareItems.some(
        (item) =>
          item.vehicleType === vehicle.vehicleType && item.slug === vehicle.slug
      );

      if (exists) {
        setCompareFeedback({
          type: 'info',
          message: `${vehicle.name} is already selected for comparison.`,
        });
        return { ok: false, reason: 'duplicate' };
      }

      if (compareType && compareType !== vehicle.vehicleType) {
        const currentLabel = compareType === 'car' ? 'Cars' : 'Motorcycles';
        const nextLabel = vehicle.vehicleType === 'car' ? 'Car' : 'Motorcycle';
        setCompareFeedback({
          type: 'warning',
          message: `Comparison currently holds ${currentLabel}. Clear selection before adding a ${nextLabel}.`,
        });
        return { ok: false, reason: 'type-mismatch' };
      }

      if (compareItems.length >= MAX_COMPARE_ITEMS) {
        setCompareFeedback({
          type: 'warning',
          message: `You can compare up to ${MAX_COMPARE_ITEMS} vehicles at a time. Remove or replace one to add another.`,
        });
        return { ok: false, reason: 'limit-reached' };
      }

      setCompareItems((prev) => [...prev, toCompareSnapshot(vehicle)]);
      setCompareFeedback({
        type: 'info',
        message: `${vehicle.name} added to comparison.`,
      });
      return { ok: true, action: 'added' };
    },
    [compareItems, compareType]
  );

  const toggleCompare = useCallback(
    (vehicle) => {
      if (!vehicle?.slug || !vehicle?.vehicleType) {
        return { ok: false, reason: 'invalid' };
      }

      const exists = compareItems.some(
        (item) =>
          item.vehicleType === vehicle.vehicleType && item.slug === vehicle.slug
      );

      if (exists) {
        setCompareItems((prev) =>
          prev.filter(
            (item) =>
              !(
                item.vehicleType === vehicle.vehicleType &&
                item.slug === vehicle.slug
              )
          )
        );
        setCompareFeedback({
          type: 'info',
          message: `${vehicle.name} removed from comparison.`,
        });
        return { ok: true, action: 'removed' };
      }

      return addVehicle(vehicle);
    },
    [compareItems, addVehicle]
  );

  const removeFromCompare = useCallback((vehicleType, slug) => {
    setCompareItems((prev) => {
      const target = prev.find(
        (item) => item.vehicleType === vehicleType && item.slug === slug
      );
      if (target) {
        setCompareFeedback({
          type: 'info',
          message: `${target.name} removed from comparison.`,
        });
      }
      return prev.filter(
        (item) => !(item.vehicleType === vehicleType && item.slug === slug)
      );
    });
  }, []);

  const replaceVehicle = useCallback(
    (targetSlug, newVehicle) => {
      if (!targetSlug || !newVehicle?.slug || !newVehicle?.vehicleType) {
        return { ok: false, reason: 'invalid' };
      }

      const targetIndex = compareItems.findIndex(
        (item) => item.slug === targetSlug
      );
      if (targetIndex === -1) {
        return { ok: false, reason: 'target-not-found' };
      }

      if (compareType && compareType !== newVehicle.vehicleType) {
        const currentLabel = compareType === 'car' ? 'Cars' : 'Motorcycles';
        const nextLabel =
          newVehicle.vehicleType === 'car' ? 'Car' : 'Motorcycle';
        setCompareFeedback({
          type: 'warning',
          message: `Cannot replace with a ${nextLabel} while comparing ${currentLabel}.`,
        });
        return { ok: false, reason: 'type-mismatch' };
      }

      const duplicateElsewhere = compareItems.some(
        (item, idx) =>
          idx !== targetIndex &&
          item.vehicleType === newVehicle.vehicleType &&
          item.slug === newVehicle.slug
      );

      if (duplicateElsewhere) {
        setCompareFeedback({
          type: 'info',
          message: `${newVehicle.name} is already in another comparison slot.`,
        });
        return { ok: false, reason: 'duplicate' };
      }

      setCompareItems((prev) =>
        prev.map((item, idx) =>
          idx === targetIndex ? toCompareSnapshot(newVehicle) : item
        )
      );
      setCompareFeedback({
        type: 'info',
        message: `Replaced slot with ${newVehicle.name}.`,
      });
      return { ok: true, action: 'replaced' };
    },
    [compareItems, compareType]
  );

  const reorderVehicles = useCallback((fromIndex, toIndex) => {
    setCompareItems((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, []);

  const clearComparison = useCallback(() => {
    setCompareItems([]);
    setCompareFeedback(null);
  }, []);

  const dismissFeedback = useCallback(() => {
    setCompareFeedback(null);
  }, []);

  // Supabase Saved Comparisons actions
  const saveCurrentComparison = useCallback(
    async (name) => {
      if (!isAuthenticated || !user?.id || !isConfigured) {
        return { ok: false, error: 'Sign in to save comparisons to your account.' };
      }
      if (compareItems.length === 0 || !compareType) {
        return { ok: false, error: 'Select at least one vehicle to save.' };
      }

      setSavedError('');
      const { comparison, error } = await saveComparisonToSupabase(user.id, {
        name,
        vehicleType: compareType,
        vehicles: compareItems,
      });

      if (error || !comparison) {
        setSavedError(error || 'Failed to save comparison.');
        return { ok: false, error };
      }

      setSavedComparisons((prev) => [comparison, ...prev]);
      setCompareFeedback({
        type: 'info',
        message: `Saved comparison "${comparison.name}".`,
      });
      return { ok: true, comparison };
    },
    [isAuthenticated, user?.id, isConfigured, compareItems, compareType]
  );

  const loadSavedComparison = useCallback(
    (comparisonId) => {
      const target = savedComparisons.find((c) => c.id === comparisonId);
      if (!target || !target.vehicles?.length) return false;
      setCompareItems(target.vehicles.slice(0, MAX_COMPARE_ITEMS).map(toCompareSnapshot));
      setCompareFeedback({
        type: 'info',
        message: `Loaded "${target.name}".`,
      });
      return true;
    },
    [savedComparisons]
  );

  const renameSavedComparisonById = useCallback(
    async (comparisonId, newName) => {
      if (!isAuthenticated || !user?.id) return { ok: false, error: 'Not signed in.' };
      const res = await renameSavedComparison(user.id, comparisonId, newName);
      if (res.ok) {
        setSavedComparisons((prev) =>
          prev.map((c) =>
            c.id === comparisonId ? { ...c, name: newName.trim() } : c
          )
        );
      } else {
        setSavedError(res.error);
      }
      return res;
    },
    [isAuthenticated, user?.id]
  );

  const deleteSavedComparisonById = useCallback(
    async (comparisonId) => {
      if (!isAuthenticated || !user?.id) return { ok: false, error: 'Not signed in.' };
      const prevList = savedComparisons;
      setSavedComparisons((prev) => prev.filter((c) => c.id !== comparisonId));
      const res = await deleteSavedComparison(user.id, comparisonId);
      if (!res.ok) {
        setSavedComparisons(prevList);
        setSavedError(res.error);
      }
      return res;
    },
    [isAuthenticated, user?.id, savedComparisons]
  );

  const value = useMemo(
    () => ({
      compareItems,
      compareCount: compareItems.length,
      compareType,
      maxCompareItems: MAX_COMPARE_ITEMS,
      isInCompare,
      addVehicle,
      toggleCompare,
      removeFromCompare,
      replaceVehicle,
      reorderVehicles,
      clearCompare: clearComparison,
      clearComparison,
      compareFeedback,
      dismissFeedback,
      savedComparisons,
      savedLoading,
      savedError,
      saveCurrentComparison,
      loadSavedComparison,
      renameSavedComparisonById,
      deleteSavedComparisonById,
    }),
    [
      compareItems,
      compareType,
      isInCompare,
      addVehicle,
      toggleCompare,
      removeFromCompare,
      replaceVehicle,
      reorderVehicles,
      clearComparison,
      compareFeedback,
      dismissFeedback,
      savedComparisons,
      savedLoading,
      savedError,
      saveCurrentComparison,
      loadSavedComparison,
      renameSavedComparisonById,
      deleteSavedComparisonById,
    ]
  );

  return (
    <CompareContext.Provider value={value}>{children}</CompareContext.Provider>
  );
}
