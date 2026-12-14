import { Loader2, Search, X } from 'lucide-react';
import { cn } from '@/utils/cn';

/**
 * Debounced case-insensitive search input for database-driven vehicle discovery pages.
 */
export function VehicleSearch({
  value,
  onChange,
  onClear,
  loading = false,
  placeholder = 'Search manufacturer, model, or keyword...',
  label = 'Search vehicles',
  className,
}) {
  return (
    <div className={cn('relative w-full', className)}>
      <label htmlFor="vehicle-discovery-search" className="sr-only">
        {label}
      </label>
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--av-text-muted)]"
        aria-hidden="true"
      />
      <input
        id="vehicle-discovery-search"
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className={cn(
          'h-11 w-full rounded-[var(--av-radius-sm)] pl-10 text-sm',
          loading && value ? 'pr-16' : 'pr-10',
          'bg-[var(--av-bg-charcoal)] text-[var(--av-text-primary)] placeholder:text-[var(--av-text-muted)]',
          'border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none',
          'transition-colors'
        )}
      />

      <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
        {loading && (
          <Loader2
            className="h-4 w-4 animate-spin text-[var(--av-accent-blue-bright)]"
            aria-label="Searching catalog"
          />
        )}
        {value && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search query"
            className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--av-radius-xs)] text-[var(--av-text-muted)] hover:text-[var(--av-text-primary)] hover:bg-white/[0.05] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
