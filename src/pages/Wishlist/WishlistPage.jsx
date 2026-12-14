import { useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { AlertCircle, CheckCircle2, Heart, RefreshCw, Trash2 } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { AnimatedCounter } from '@/components/motion';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { VehicleCard, VehicleGrid } from '@/components/vehicles';
import { useAudio } from '@/hooks/useAudio';
import { useWishlist } from '@/hooks/useWishlist';
import { useAuth } from '@/hooks/useAuth';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { AV_EASING } from '@/lib/motion/transitions';
import { ROUTES } from '@/constants/navigation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function WishlistPage() {
  useDocumentTitle('Wishlist', {
    description: 'Your saved AutoVerse cars and motorcycles.',
    noindex: true,
    canonicalPath: '/wishlist',
  });
  const { isAuthenticated, isConfigured } = useAuth();
  const { playSound } = useAudio();
  const prefersReducedMotion = useReducedMotion();
  const {
    wishlistItems,
    wishlistCount,
    wishlistLoading,
    wishlistError,
    hasPendingGuestMerge,
    pendingGuestCount,
    isMerging,
    mergeGuestWishlist,
    dismissGuestMerge,
    clearWishlist,
    storageMode,
  } = useWishlist();

  const [mergeFeedback, setMergeFeedback] = useState('');

  const handleMerge = async () => {
    playSound('uiClick');
    setMergeFeedback('');
    const res = await mergeGuestWishlist();
    if (res.ok) {
      playSound('wishlistSuccess');
      setMergeFeedback(
        `Merged ${res.mergedCount} guest vehicle${res.mergedCount === 1 ? '' : 's'} into your account.`
      );
    }
  };

  return (
    <div className="bg-[var(--av-bg-void)] pb-24">
      <section className="border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] av-ambient-backdrop">
        <Container className="py-12 lg:py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5 mb-4">
                <Badge tone="violet">Garage · Shortlist</Badge>
                <Badge tone="neutral">
                  <AnimatedCounter
                    value={wishlistCount}
                    duration={0.5}
                    formatValue={(n) => `${Math.round(n)} Saved`}
                  />
                </Badge>
                <Badge tone={storageMode === 'supabase' ? 'success' : 'neutral'}>
                  {storageMode === 'supabase' ? 'Account Synced' : 'Guest Local'}
                </Badge>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[var(--av-text-primary)]">
                Saved Wishlist
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[var(--av-text-secondary)]">
                {isAuthenticated && isConfigured
                  ? 'Your shortlisted cars and motorcycles synced across sessions with your AutoVerse account.'
                  : 'Your locally saved garage of shortlisted cars and motorcycles. Sign in to sync across devices.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!isAuthenticated && (
                <Button
                  to={`${ROUTES.LOGIN}?redirect=${encodeURIComponent(ROUTES.WISHLIST)}`}
                  variant="secondary"
                  size="sm"
                >
                  Sign In to Sync
                </Button>
              )}

              {wishlistCount > 0 && (
                <Button
                  onClick={() => {
                    playSound('uiClick');
                    clearWishlist();
                  }}
                  variant="secondary"
                  size="sm"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear Wishlist</span>
                </Button>
              )}
            </div>
          </div>
        </Container>
      </section>

      <Container className="pt-10 space-y-6">
        {hasPendingGuestMerge && (
          <div className="rounded-[var(--av-radius-md)] border border-[var(--av-border-accent)] bg-[var(--av-accent-blue-soft)]/35 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs sm:text-sm text-[var(--av-text-primary)]">
              <p className="font-medium">
                Merge {pendingGuestCount} guest wishlist vehicle{pendingGuestCount === 1 ? '' : 's'} into your account?
              </p>
              <p className="mt-0.5 text-xs text-[var(--av-text-secondary)]">
                Duplicates are automatically prevented. Local guest items remain untouched if merge fails.
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <Button
                onClick={handleMerge}
                disabled={isMerging}
                variant="primary"
                size="sm"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isMerging ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{isMerging ? 'Merging...' : 'Merge to Account'}</span>
              </Button>
              <Button onClick={dismissGuestMerge} variant="ghost" size="sm">
                Dismiss
              </Button>
            </div>
          </div>
        )}

        {mergeFeedback && (
          <div role="status" className="flex items-center gap-2 rounded-[var(--av-radius-sm)] border border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.09)] px-4 py-3 text-xs text-[#6ee7b7]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{mergeFeedback}</span>
          </div>
        )}

        {wishlistError && (
          <div role="alert" className="flex items-center gap-2 rounded-[var(--av-radius-sm)] border border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] px-4 py-3 text-xs text-[#fecaca]">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{wishlistError}</span>
          </div>
        )}

        {wishlistLoading ? (
          <div className="av-surface-panel p-10 text-center font-mono text-xs uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
            Loading synced wishlist...
          </div>
        ) : wishlistCount > 0 ? (
          <VehicleGrid columns={3}>
            <AnimatePresence mode="popLayout">
              {wishlistItems.map((item, index) => (
                <m.div
                  key={`${item.vehicleType}-${item.slug}`}
                  layout={!prefersReducedMotion}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                  transition={{ duration: prefersReducedMotion ? 0.01 : 0.24, ease: AV_EASING }}
                >
                  <VehicleCard vehicle={item} index={index} />
                </m.div>
              ))}
            </AnimatePresence>
          </VehicleGrid>
        ) : (
          <m.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.3, ease: AV_EASING }}
            className="av-surface-panel p-10 sm:p-14 text-center max-w-2xl mx-auto"
          >
            <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-[var(--av-radius-sm)] bg-red-500/10 border border-red-500/30 text-red-400">
              <Heart className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl font-semibold text-[var(--av-text-primary)]">
              Your wishlist is empty
            </h2>
            <p className="mt-2 text-sm text-[var(--av-text-secondary)] leading-relaxed">
              Save any car or motorcycle from the discovery catalogues or vehicle detail
              pages to shortlist it here.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button to={ROUTES.CARS} variant="primary" onClick={() => playSound('uiClick')}>
                Explore Cars
              </Button>
              <Button to={ROUTES.BIKES} variant="secondary" onClick={() => playSound('uiClick')}>
                Explore Bikes
              </Button>
            </div>
          </m.div>
        )}
      </Container>
    </div>
  );
}

export default WishlistPage;
