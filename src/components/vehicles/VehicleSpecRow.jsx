import { cn } from '@/utils/cn';

/**
 * Hairline specification row with graceful missing-data fallback.
 */
export function VehicleSpecRow({ label, value, highlight = false, className }) {
  const displayValue =
    value === null || value === undefined || value === '' ? 'Not specified' : value;

  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 py-3.5 px-4 border-b border-[var(--av-border-subtle)] last:border-b-0',
        className
      )}
    >
      <dt className="text-xs font-mono uppercase tracking-[0.08em] text-[var(--av-text-muted)]">
        {label}
      </dt>
      <dd
        className={cn(
          'font-mono text-sm sm:text-right',
          displayValue === 'Not specified'
            ? 'text-[var(--av-text-muted)] italic'
            : highlight
              ? 'text-[var(--av-accent-ice)] font-medium'
              : 'text-[var(--av-text-primary)]'
        )}
      >
        {displayValue}
      </dd>
    </div>
  );
}
