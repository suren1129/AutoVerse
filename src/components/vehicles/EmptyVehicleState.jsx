import { AlertTriangle, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { VehicleGrid } from '@/components/vehicles/VehicleGrid';
import { cn } from '@/utils/cn';

/**
 * Skeleton placeholder grid displayed during database queries.
 */
export function VehicleGridSkeleton({ count = 6 }) {
  return (
    <VehicleGrid columns={2} className="xl:grid-cols-3" aria-busy="true" aria-label="Loading vehicles">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="av-surface-panel overflow-hidden animate-pulse"
        >
          <div className="aspect-[16/10] w-full bg-[var(--av-bg-elevated)]" />
          <div className="p-5 space-y-3">
            <div className="h-3 w-24 rounded bg-[var(--av-bg-elevated)]" />
            <div className="h-5 w-3/4 rounded bg-[var(--av-bg-elevated)]" />
            <div className="h-4 w-1/2 rounded bg-[var(--av-bg-elevated)]" />
            <div className="grid grid-cols-2 gap-2 pt-2">
              <div className="h-8 rounded bg-[var(--av-bg-elevated)]" />
              <div className="h-8 rounded bg-[var(--av-bg-elevated)]" />
            </div>
          </div>
        </div>
      ))}
    </VehicleGrid>
  );
}

/**
 * Transparent notice when Supabase encounters an error and local fallback is active.
 */
export function DiscoveryFallbackBanner({ error, onRetry }) {
  if (!error) return null;

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--av-radius-sm)] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200"
    >
      <div className="flex items-center gap-2.5">
        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
        <span>
          Live database query unavailable ({error}). Showing local demonstration fallback results.
        </span>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-[var(--av-radius-xs)] border border-amber-400/40 bg-amber-500/15 px-3 py-1 font-mono text-[11px] text-amber-100 hover:bg-amber-500/25 transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}

/**
 * Clean zero-results state when search or filter combinations yield no matches.
 */
export function EmptyVehicleState({
  vehicleLabel = 'vehicles',
  hasSearch = false,
  hasFilters = false,
  onResetAll,
}) {
  return (
    <div className="av-surface-panel p-10 sm:p-14 text-center">
      <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-[var(--av-radius-sm)] bg-[var(--av-bg-elevated)] border border-[var(--av-border-default)] text-[var(--av-text-muted)]">
        <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
      </div>

      <h3 className="font-display text-xl font-semibold text-[var(--av-text-primary)]">
        No matching {vehicleLabel} found
      </h3>

      <p className="mt-2 mx-auto max-w-md text-sm text-[var(--av-text-secondary)] leading-relaxed">
        {hasSearch && hasFilters
          ? 'Your search query and active filter combination returned no matching catalog models.'
          : hasSearch
            ? 'No models matched your search keywords. Try a different manufacturer, model, or powertrain.'
            : 'No models matched your selected filters. Try broadening the price range or clearing a category.'}
      </p>

      <div className="mt-6 flex justify-center">
        <Button onClick={onResetAll} variant="secondary">
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Reset Search &amp; Filters</span>
        </Button>
      </div>
    </div>
  );
}

/**
 * Active search & filter indicator strip displayed above vehicle results.
 */
export function ActiveFilterBar({
  chips = [],
  searchQuery = '',
  onClearSearch,
  onRemoveChip,
  onClearAll,
  className,
}) {
  const hasSearch = Boolean(searchQuery && searchQuery.trim());
  if (chips.length === 0 && !hasSearch) return null;

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-2 py-3 px-4 rounded-[var(--av-radius-sm)] bg-[var(--av-bg-charcoal)] border border-[var(--av-border-subtle)]',
        className
      )}
    >
      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)] mr-1">
        Active Filters:
      </span>

      {hasSearch && (
        <button
          type="button"
          onClick={onClearSearch}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--av-radius-xs)] bg-white/[0.06] border border-[var(--av-border-default)] font-mono text-[11px] text-[var(--av-text-primary)] hover:bg-white/[0.1] transition-colors cursor-pointer"
        >
          <span>Search: &ldquo;{searchQuery.trim()}&rdquo;</span>
          <X aria-hidden="true" className="h-3 w-3" />
        </button>
      )}

      {chips.map((chip) => (
        <button
          key={`${chip.key}-${chip.value}`}
          type="button"
          onClick={() => onRemoveChip(chip.key, chip.value)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--av-radius-xs)] bg-[var(--av-accent-blue-soft)] border border-[var(--av-border-accent)] font-mono text-[11px] text-[var(--av-accent-ice)] hover:bg-[var(--av-accent-blue)]/25 transition-colors cursor-pointer"
        >
          <span>{chip.label}</span>
          <span aria-hidden="true" className="text-xs leading-none">
            ×
          </span>
        </button>
      ))}

      <button
        type="button"
        onClick={onClearAll}
        className="ml-auto font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--av-text-muted)] hover:text-[var(--av-text-primary)] transition-colors cursor-pointer"
      >
        Reset All
      </button>
    </div>
  );
}
