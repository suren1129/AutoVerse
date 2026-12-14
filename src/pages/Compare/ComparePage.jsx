import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { ArrowLeft, Heart, Plus } from 'lucide-react';
import { useAudio } from '@/hooks/useAudio';
import { Container } from '@/components/layout/Container';
import {
  AddVehicleModal,
  CompareEmptyState,
  CompareHeader,
  CompareVehicleCard,
  ComparisonInsights,
  ComparisonMatrix,
  DifferenceToggle,
  PriceComparison,
  SavedComparisonsPanel,
} from '@/components/compare';
import { useVehicleComparison } from '@/hooks/useVehicleComparison';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { ROUTES } from '@/constants/navigation';

export function ComparePage() {
  useDocumentTitle('Vehicle Comparison', {
    description:
      'Compare up to three Indian-market cars or motorcycles side by side across price, powertrain, dimensions, and key differences.',
    canonicalPath: '/compare',
  });

  const {
    hydratedVehicles,
    compareCount,
    compareType,
    maxCompareItems,
    addVehicle,
    removeFromCompare,
    replaceVehicle,
    reorderVehicles,
    clearComparison,
    visibleCategories,
    totalSpecRows,
    differentSpecRows,
    priceSummary,
    insights,
    highlightDifferences,
    setHighlightDifferences,
    showOnlyDifferences,
    setShowOnlyDifferences,
  } = useVehicleComparison();

  const { playSound } = useAudio();
  const [modalState, setModalState] = useState({
    isOpen: false,
    mode: 'add',
    replaceTarget: null,
    initialTab: 'car',
  });

  const openAddModal = (initialTab = compareType ?? 'car') => {
    playSound('uiClick');
    setModalState({
      isOpen: true,
      mode: 'add',
      replaceTarget: null,
      initialTab,
    });
  };

  const openReplaceModal = (vehicle) => {
    setModalState({
      isOpen: true,
      mode: 'replace',
      replaceTarget: vehicle,
      initialTab: vehicle.vehicleType ?? 'car',
    });
  };

  const closeModal = () => {
    setModalState((prev) => ({ ...prev, isOpen: false }));
  };

  const handleSelectVehicle = (vehicle) => {
    if (modalState.mode === 'replace' && modalState.replaceTarget) {
      const res = replaceVehicle(modalState.replaceTarget.slug, vehicle);
      if (res.ok) closeModal();
      return;
    }

    const res = addVehicle(vehicle);
    if (res.ok) closeModal();
  };

  const handleClearAndSwitch = (nextTab) => {
    clearComparison();
    setModalState({
      isOpen: true,
      mode: 'add',
      replaceTarget: null,
      initialTab: nextTab,
    });
  };

  const selectedSlugs = hydratedVehicles.map((v) => v.slug);

  return (
    <div className="bg-[var(--av-bg-void)] pb-24">
      <CompareHeader
        compareCount={compareCount}
        maxCompareItems={maxCompareItems}
        compareType={compareType}
        onOpenAddModal={() => openAddModal()}
        onClearComparison={clearComparison}
      />

      <Container className="pt-8 lg:pt-10 space-y-8 lg:space-y-10">
        {compareCount === 0 ? (
          <CompareEmptyState
            maxCompareItems={maxCompareItems}
            onAddCar={() => openAddModal('car')}
            onAddBike={() => openAddModal('bike')}
          />
        ) : (
          <>
            {/* Selected Vehicle Header Cards + Optional Empty Slot */}
            <section aria-label="Selected vehicles for comparison">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
                <AnimatePresence mode="popLayout">
                  {hydratedVehicles.map((vehicle, index) => (
                    <CompareVehicleCard
                      key={`${vehicle.vehicleType}-${vehicle.slug}`}
                      vehicle={vehicle}
                      index={index}
                      totalCount={compareCount}
                      onRemove={removeFromCompare}
                      onReplace={openReplaceModal}
                      onMoveLeft={(idx) => reorderVehicles(idx, idx - 1)}
                      onMoveRight={(idx) => reorderVehicles(idx, idx + 1)}
                    />
                  ))}
                </AnimatePresence>

                {compareCount < maxCompareItems && (
                  <button
                    type="button"
                    onClick={() => openAddModal()}
                    className="group flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-[var(--av-radius-md)] border border-dashed border-[var(--av-border-default)] bg-[var(--av-bg-primary)]/60 p-6 text-center hover:border-[var(--av-border-accent)] hover:bg-[var(--av-bg-charcoal)] transition-colors cursor-pointer"
                  >
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--av-radius-sm)] border border-[var(--av-border-default)] bg-[var(--av-bg-elevated)] text-[var(--av-accent-blue-bright)] group-hover:border-[var(--av-border-accent)] transition-colors">
                      <Plus className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-display text-base font-semibold text-[var(--av-text-primary)]">
                        Add Another {compareType === 'bike' ? 'Motorcycle' : 'Car'}
                      </p>
                      <p className="mt-1 text-xs text-[var(--av-text-muted)] max-w-[220px]">
                        Slot {compareCount + 1} of {maxCompareItems} available
                      </p>
                    </div>
                  </button>
                )}
              </div>

              {compareCount === 1 && (
                <div className="mt-4 rounded-[var(--av-radius-sm)] border border-[var(--av-border-accent)] bg-[var(--av-accent-blue-soft)]/35 px-4 py-3 text-xs text-[var(--av-accent-ice)]">
                  One {compareType === 'bike' ? 'motorcycle' : 'car'} selected. Add a second vehicle to activate side-by-side difference highlighting, price gaps, and comparison insights.
                </div>
              )}
            </section>

            {/* Difference Controls + Matrix */}
            <div className="space-y-4">
              <DifferenceToggle
                highlightDifferences={highlightDifferences}
                onToggleHighlight={setHighlightDifferences}
                showOnlyDifferences={showOnlyDifferences}
                onSetShowOnlyDifferences={setShowOnlyDifferences}
                totalSpecRows={totalSpecRows}
                differentSpecRows={differentSpecRows}
                canCompareMultiple={compareCount >= 2}
              />

              <ComparisonMatrix
                vehicles={hydratedVehicles}
                categories={visibleCategories}
                highlightDifferences={highlightDifferences}
                showOnlyDifferences={showOnlyDifferences}
                onResetVisibility={() => setShowOnlyDifferences(false)}
              />
            </div>

            {/* Price Analytics */}
            <PriceComparison
              priceSummary={priceSummary}
              vehicleCount={compareCount}
            />

            {/* Data-Driven Insights */}
            <ComparisonInsights
              insights={insights}
              vehicleCount={compareCount}
            />
          </>
        )}

        <SavedComparisonsPanel />

        {compareCount > 0 && (
          <>
            {/* Bottom Cross-Navigation */}
            <div className="pt-4 border-t border-[var(--av-border-subtle)] flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--av-text-secondary)]">
              <div className="flex flex-wrap items-center gap-5">
                <Link
                  to={ROUTES.CARS}
                  className="inline-flex items-center gap-1.5 hover:text-[var(--av-text-primary)] transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Explore Cars Catalogue</span>
                </Link>
                <Link
                  to={ROUTES.BIKES}
                  className="inline-flex items-center gap-1.5 hover:text-[var(--av-text-primary)] transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Explore Bikes Catalogue</span>
                </Link>
              </div>

              <Link
                to={ROUTES.WISHLIST}
                className="inline-flex items-center gap-1.5 hover:text-[var(--av-text-primary)] transition-colors"
              >
                <Heart className="h-3.5 w-3.5 text-[var(--av-accent-violet-bright)]" aria-hidden="true" />
                <span>View Saved Wishlist</span>
              </Link>
            </div>
          </>
        )}
      </Container>

      <AddVehicleModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        replaceTarget={modalState.replaceTarget}
        lockedType={compareType}
        initialTab={modalState.initialTab}
        selectedSlugs={selectedSlugs}
        onSelectVehicle={handleSelectVehicle}
        onClearAndSwitch={handleClearAndSwitch}
        onClose={closeModal}
      />
    </div>
  );
}

export default ComparePage;
