import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, SlidersHorizontal } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  ActiveFilterBar,
  DiscoveryFallbackBanner,
  EmptyVehicleState,
  VehicleCard,
  VehicleFilters,
  VehicleGrid,
  VehicleGridSkeleton,
  VehiclePagination,
  VehicleSearch,
  VehicleSort,
} from '@/components/vehicles';
import { CARS } from '@/data/cars';
import { fetchManufacturersByType } from '@/services/vehicleService';
import { CAR_MANUFACTURERS } from '@/data/manufacturers';
import {
  CAR_BODY_TYPES,
  CAR_FUEL_TYPES,
  CAR_PRICE_PRESETS,
  CAR_SEATING_OPTIONS,
  CAR_TRANSMISSIONS,
} from '@/data/vehicleCategories';
import { useVehicleDiscovery } from '@/hooks/useVehicleDiscovery';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { ROUTES } from '@/constants/navigation';
import { cn } from '@/utils/cn';

const PAGE_SIZE = 9;

export function CarsPage() {
  useDocumentTitle('Cars Discovery', {
    description:
      'Discover cars in India by manufacturer, body type, fuel powertrain, transmission, seating capacity, and ex-showroom INR price range.',
    image: '/images/discovery-cars.jpg',
    canonicalPath: '/cars',
  });
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [manufacturerOptions, setManufacturerOptions] = useState(CAR_MANUFACTURERS);
  const resultsTopRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetchManufacturersByType('car').then((res) => {
      if (!active) return;
      if (Array.isArray(res.manufacturers) && res.manufacturers.length > 0) {
        setManufacturerOptions(res.manufacturers);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const optionSets = useMemo(
    () => ({
      manufacturers: manufacturerOptions,
      fuels: CAR_FUEL_TYPES,
      categories: CAR_BODY_TYPES,
      transmissions: CAR_TRANSMISSIONS,
      seating: CAR_SEATING_OPTIONS,
    }),
    [manufacturerOptions]
  );

  const {
    query,
    committedQuery,
    setQuery,
    clearSearch,
    filters,
    sortBy,
    setSortBy,
    page,
    pageSize,
    totalPages,
    setPage,
    vehicles,
    totalCount,
    catalogTotalCount,
    source,
    error,
    loading,
    isQuerying,
    retry,
    toggleMultiFilter,
    setPriceRange,
    clearFilterKey,
    clearAllFilters,
    resetAll,
    activeFilterChips,
    activeFilterCount,
  } = useVehicleDiscovery({
    vehicleType: 'car',
    fallbackDataset: CARS,
    pageSize: PAGE_SIZE,
    pricePresets: CAR_PRICE_PRESETS,
    optionSets,
  });

  const filterSections = useMemo(
    () => [
      {
        key: 'manufacturers',
        title: 'Manufacturer',
        options: manufacturerOptions,
        defaultOpen: true,
      },
      {
        key: 'fuels',
        title: 'Fuel / Powertrain',
        options: CAR_FUEL_TYPES,
        defaultOpen: true,
      },
      {
        key: 'categories',
        title: 'Body Type',
        options: CAR_BODY_TYPES,
        defaultOpen: true,
      },
      {
        key: 'transmissions',
        title: 'Transmission',
        options: CAR_TRANSMISSIONS,
        defaultOpen: false,
      },
      {
        key: 'seating',
        title: 'Seating Capacity',
        options: CAR_SEATING_OPTIONS,
        defaultOpen: false,
      },
    ],
    [manufacturerOptions]
  );

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    resultsTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="bg-[var(--av-bg-void)] pb-24">
      {/* Discovery Header */}
      <section className="border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] av-ambient-backdrop">
        <Container className="py-10 sm:py-12 lg:py-14">
          <nav
            aria-label="Breadcrumb"
            className="mb-5 flex items-center gap-2 text-xs text-[var(--av-text-muted)]"
          >
            <Link
              to={ROUTES.HOME}
              className="hover:text-[var(--av-text-primary)] transition-colors"
            >
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-[var(--av-text-primary)] font-medium">Cars</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5 mb-4">
                <Badge tone="electric">Four-Wheelers</Badge>
                <Badge tone="neutral">{catalogTotalCount} Models</Badge>
                <Badge tone={source === 'supabase' ? 'success' : 'neutral'}>
                  {loading
                    ? 'Querying Catalog...'
                    : source === 'supabase'
                      ? 'Supabase Live'
                      : 'Local Fallback'}
                </Badge>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-[-0.03em] leading-[1.08] text-[var(--av-text-primary)]">
                FIND YOUR NEXT MACHINE.
              </h1>

              <p className="mt-3 text-sm sm:text-base text-[var(--av-text-secondary)] leading-relaxed">
                Explore the latest cars, filter by powertrain and body style, and find
                the vehicle that fits your ambition.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
              <Button to={ROUTES.BIKES} variant="secondary" size="sm">
                <span>Switch to Motorcycles</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>

          {/* Search & Mobile Filter Trigger */}
          <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <VehicleSearch
              value={query}
              onChange={setQuery}
              onClear={clearSearch}
              loading={loading}
              label="Search cars"
              placeholder="Search cars by brand, model, variant, fuel, or keyword (e.g. Nexon, EV, Hybrid)..."
              className="flex-1 max-w-2xl"
            />

            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex lg:hidden h-11 items-center justify-center gap-2 px-4 rounded-[var(--av-radius-sm)] border border-[var(--av-border-default)] bg-[var(--av-bg-charcoal)] text-xs font-medium text-[var(--av-text-primary)] hover:border-[var(--av-border-accent)] transition-colors cursor-pointer"
            >
              <SlidersHorizontal
                className="h-4 w-4 text-[var(--av-accent-blue-bright)]"
                aria-hidden="true"
              />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--av-accent-blue)] px-1.5 font-mono text-[10px] text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </Container>
      </section>

      {/* Main Catalog Area */}
      <Container className="pt-8 lg:pt-10">
        <div
          ref={resultsTopRef}
          className="scroll-mt-24 flex flex-col lg:flex-row gap-7 lg:gap-8"
        >
          <VehicleFilters
            sections={filterSections}
            filters={filters}
            pricePresets={CAR_PRICE_PRESETS}
            activeFilterCount={activeFilterCount}
            onToggleMulti={toggleMultiFilter}
            onSelectPriceRange={setPriceRange}
            onClearAll={clearAllFilters}
            mobileOpen={mobileFiltersOpen}
            onCloseMobile={() => setMobileFiltersOpen(false)}
          />

          <div className="flex-1 min-w-0 space-y-5">
            <DiscoveryFallbackBanner error={error} onRetry={retry} />

            <VehicleSort
              value={sortBy}
              onChange={setSortBy}
              resultCount={vehicles.length}
              totalCount={totalCount}
              catalogTotalCount={catalogTotalCount}
              page={page}
              pageSize={pageSize}
              loading={loading}
            />

            <ActiveFilterBar
              chips={activeFilterChips}
              searchQuery={committedQuery}
              onClearSearch={clearSearch}
              onRemoveChip={clearFilterKey}
              onClearAll={resetAll}
            />

            {isQuerying && vehicles.length === 0 ? (
              <VehicleGridSkeleton count={6} />
            ) : vehicles.length > 0 ? (
              <>
                <VehicleGrid
                  columns={2}
                  className={cn(
                    'xl:grid-cols-3 transition-opacity duration-200',
                    isQuerying && 'opacity-65'
                  )}
                >
                  {vehicles.map((car, index) => (
                    <VehicleCard key={car.id} vehicle={car} index={index} />
                  ))}
                </VehicleGrid>

                <VehiclePagination
                  page={page}
                  totalPages={totalPages}
                  totalCount={totalCount}
                  pageSize={pageSize}
                  loading={isQuerying}
                  onPageChange={handlePageChange}
                />
              </>
            ) : (
              <EmptyVehicleState
                vehicleLabel="cars"
                hasSearch={Boolean(committedQuery.trim())}
                hasFilters={activeFilterCount > 0}
                onResetAll={resetAll}
              />
            )}

            <p className="pt-2 font-mono text-[11px] text-[var(--av-text-muted)]">
              Catalog note: Displayed INR ex-showroom starting prices and technical
              figures are illustrative sample figures for AutoVerse discovery.
            </p>
          </div>
        </div>
      </Container>
    </div>
  );
}

export default CarsPage;
