import { ArrowUpDown, Loader2 } from 'lucide-react';
import { SORT_OPTIONS } from '@/data/vehicleCategories';
import { cn } from '@/utils/cn';

/**
 * Accessible sorting selector paired with live database result range and total count.
 */
export function VehicleSort({
  value,
  onChange,
  resultCount = 0,
  totalCount = 0,
  catalogTotalCount = null,
  page = 1,
  pageSize = 9,
  loading = false,
  className,
}) {
  const startItem = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = totalCount === 0 ? 0 : Math.min(startItem + resultCount - 1, totalCount);

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3',
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--av-text-secondary)]">
        {totalCount > 0 ? (
          <p>
            Showing{' '}
            <span className="font-medium text-[var(--av-text-primary)]">
              {startItem}–{endItem}
            </span>{' '}
            of{' '}
            <span className="font-medium text-[var(--av-text-primary)]">
              {totalCount}
            </span>{' '}
            matching {totalCount === 1 ? 'model' : 'models'}
            {typeof catalogTotalCount === 'number' && catalogTotalCount > totalCount && (
              <span className="text-[var(--av-text-muted)]">
                {' '}
                ({catalogTotalCount} total)
              </span>
            )}
          </p>
        ) : (
          <p>
            <span className="font-medium text-[var(--av-text-primary)]">0</span>{' '}
            matching models
          </p>
        )}

        {loading && (
          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--av-accent-ice)]">
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            <span>Updating...</span>
          </span>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        <label
          htmlFor="vehicle-sort-select"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]"
        >
          <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sort</span>
        </label>
        <select
          id="vehicle-sort-select"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            'h-9 rounded-[var(--av-radius-sm)] px-3 text-xs font-medium',
            'bg-[var(--av-bg-charcoal)] text-[var(--av-text-primary)]',
            'border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none',
            'cursor-pointer'
          )}
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
