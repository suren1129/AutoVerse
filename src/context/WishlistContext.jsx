import { useCallback, useEffect, useMemo, useState } from 'react';
import { WishlistContext } from '@/context/contextInstances';
import { useAuth } from '@/hooks/useAuth';
import {
  addWishlistEntry,
  clearUserWishlist,
  fetchUserWishlist,
  mergeGuestWishlistToAccount,
  removeWishlistEntry,
} from '@/services/wishlistService';

const STORAGE_KEY = 'autoverse_wishlist_v1';

function loadStoredGuestWishlist() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveGuestWishlist(items) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function toWishlistSnapshot(vehicle) {
  return {
    id: vehicle.id,
    dbId: vehicle.dbId || null,
    slug: vehicle.slug,
    vehicleType: vehicle.vehicleType,
    manufacturer: vehicle.manufacturer,
    name: vehicle.name,
    category: vehicle.category,
    price: vehicle.price,
    fuelType: vehicle.fuelType,
    transmission: vehicle.transmission,
    image: vehicle.image,
    imageAlt: vehicle.imageAlt,
    addedAt: new Date().toISOString(),
  };
}

export function WishlistProvider({ children }) {
  const { user, isAuthenticated, authLoading, isConfigured } = useAuth();

  const [guestItems, setGuestItems] = useState(loadStoredGuestWishlist);
  const [accountItems, setAccountItems] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [wishlistError, setWishlistError] = useState('');
  const [mergeDismissedForUser, setMergeDismissedForUser] = useState(null);
  const [isMerging, setIsMerging] = useState(false);

  // Sync guest items to localStorage
  useEffect(() => {
    saveGuestWishlist(guestItems);
  }, [guestItems]);

  // Load or clear account wishlist when auth user changes
  useEffect(() => {
    if (authLoading) return undefined;

    if (!isAuthenticated || !user?.id || !isConfigured) {
      setAccountItems([]);
      setWishlistError('');
      setWishlistLoading(false);
      return undefined;
    }

    let active = true;
    setWishlistLoading(true);
    setWishlistError('');

    fetchUserWishlist(user.id)
      .then(({ items, error }) => {
        if (!active) return;
        if (error) {
          setWishlistError(error);
        } else {
          setAccountItems(items);
        }
        setWishlistLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setWishlistError(err?.message || 'Unable to load saved wishlist.');
        setWishlistLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, user?.id, isConfigured]);

  const activeItems = isAuthenticated && isConfigured ? accountItems : guestItems;

  const unmergedGuestItems = useMemo(() => {
    if (!isAuthenticated || !isConfigured || guestItems.length === 0) return [];
    const accountSlugs = new Set(accountItems.map((i) => i.slug));
    return guestItems.filter((g) => !accountSlugs.has(g.slug));
  }, [isAuthenticated, isConfigured, guestItems, accountItems]);

  const hasPendingGuestMerge =
    unmergedGuestItems.length > 0 && mergeDismissedForUser !== user?.id;

  const isWishlisted = useCallback(
    (vehicleType, slug) =>
      activeItems.some(
        (item) => item.vehicleType === vehicleType && item.slug === slug
      ),
    [activeItems]
  );

  const toggleWishlist = useCallback(
    async (vehicle) => {
      if (!vehicle?.slug || !vehicle?.vehicleType) return false;
      setWishlistError('');

      if (!isAuthenticated || !user?.id || !isConfigured) {
        let added = false;
        setGuestItems((prev) => {
          const exists = prev.some(
            (item) =>
              item.vehicleType === vehicle.vehicleType &&
              item.slug === vehicle.slug
          );
          if (exists) {
            added = false;
            return prev.filter(
              (item) =>
                !(
                  item.vehicleType === vehicle.vehicleType &&
                  item.slug === vehicle.slug
                )
            );
          }
          added = true;
          return [toWishlistSnapshot(vehicle), ...prev];
        });
        return added;
      }

      const exists = accountItems.some(
        (item) =>
          item.vehicleType === vehicle.vehicleType && item.slug === vehicle.slug
      );

      const previousItems = accountItems;
      if (exists) {
        // Optimistic remove with rollback
        setAccountItems((prev) =>
          prev.filter(
            (item) =>
              !(
                item.vehicleType === vehicle.vehicleType &&
                item.slug === vehicle.slug
              )
          )
        );
        const res = await removeWishlistEntry(user.id, vehicle);
        if (!res.ok) {
          setAccountItems(previousItems);
          setWishlistError(res.error || 'Failed to remove vehicle from wishlist.');
          return true;
        }
        return false;
      }

      // Optimistic add with rollback
      const optimisticSnapshot = toWishlistSnapshot(vehicle);
      setAccountItems((prev) => [optimisticSnapshot, ...prev]);
      const res = await addWishlistEntry(user.id, vehicle);
      if (!res.ok) {
        setAccountItems(previousItems);
        setWishlistError(res.error || 'Failed to save vehicle to wishlist.');
        return false;
      }
      if (res.vehicleDbId) {
        setAccountItems((prev) =>
          prev.map((item) =>
            item.slug === vehicle.slug ? { ...item, dbId: res.vehicleDbId } : item
          )
        );
      }
      return true;
    },
    [isAuthenticated, user?.id, isConfigured, accountItems]
  );

  const removeFromWishlist = useCallback(
    async (vehicleType, slug) => {
      setWishlistError('');
      if (!isAuthenticated || !user?.id || !isConfigured) {
        setGuestItems((prev) =>
          prev.filter(
            (item) => !(item.vehicleType === vehicleType && item.slug === slug)
          )
        );
        return;
      }

      const target = accountItems.find(
        (item) => item.vehicleType === vehicleType && item.slug === slug
      );
      if (!target) return;

      const previousItems = accountItems;
      setAccountItems((prev) =>
        prev.filter(
          (item) => !(item.vehicleType === vehicleType && item.slug === slug)
        )
      );

      const res = await removeWishlistEntry(user.id, target);
      if (!res.ok) {
        setAccountItems(previousItems);
        setWishlistError(res.error || 'Failed to remove wishlist item.');
      }
    },
    [isAuthenticated, user?.id, isConfigured, accountItems]
  );

  const clearWishlist = useCallback(async () => {
    setWishlistError('');
    if (!isAuthenticated || !user?.id || !isConfigured) {
      setGuestItems([]);
      return;
    }

    const previousItems = accountItems;
    setAccountItems([]);
    const res = await clearUserWishlist(user.id);
    if (!res.ok) {
      setAccountItems(previousItems);
      setWishlistError(res.error || 'Failed to clear wishlist.');
    }
  }, [isAuthenticated, user?.id, isConfigured, accountItems]);

  const mergeGuestWishlist = useCallback(async () => {
    if (!isAuthenticated || !user?.id || unmergedGuestItems.length === 0) {
      return { ok: true };
    }
    setIsMerging(true);
    setWishlistError('');

    const mergeRes = await mergeGuestWishlistToAccount(user.id, unmergedGuestItems);
    if (!mergeRes.ok) {
      setIsMerging(false);
      setWishlistError(
        mergeRes.error ||
          'Could not merge guest wishlist into your account. Your local items were preserved.'
      );
      return mergeRes;
    }

    const { items, error } = await fetchUserWishlist(user.id);
    setIsMerging(false);

    if (error) {
      setWishlistError(error);
      return { ok: false, error };
    }

    setAccountItems(items);
    // Clear guest storage only after verified merge success
    setGuestItems([]);
    return { ok: true, mergedCount: mergeRes.mergedCount };
  }, [isAuthenticated, user?.id, unmergedGuestItems]);

  const dismissGuestMerge = useCallback(() => {
    setMergeDismissedForUser(user?.id ?? 'dismissed');
  }, [user?.id]);

  const value = useMemo(
    () => ({
      wishlistItems: activeItems,
      wishlistCount: activeItems.length,
      wishlistLoading,
      wishlistError,
      hasPendingGuestMerge,
      pendingGuestCount: unmergedGuestItems.length,
      isMerging,
      isWishlisted,
      toggleWishlist,
      removeFromWishlist,
      clearWishlist,
      mergeGuestWishlist,
      dismissGuestMerge,
      storageMode: isAuthenticated && isConfigured ? 'supabase' : 'guest-local',
    }),
    [
      activeItems,
      wishlistLoading,
      wishlistError,
      hasPendingGuestMerge,
      unmergedGuestItems.length,
      isMerging,
      isWishlisted,
      toggleWishlist,
      removeFromWishlist,
      clearWishlist,
      mergeGuestWishlist,
      dismissGuestMerge,
      isAuthenticated,
      isConfigured,
    ]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}
