import { formatCurrencyINR } from '@/utils/calculators/currencyFormatter';

/**
 * Hairline breakdown list displaying line items, INR amounts, and optional % shares.
 */
export function CalculatorBreakdown({ title = 'Detailed Breakdown', items = [] }) {
  return (
    <div className="rounded-[var(--av-radius-md)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)] overflow-hidden">
      <div className="px-5 py-3.5 border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-elevated)]/60">
        <h3 className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-[var(--av-text-primary)]">
          {title}
        </h3>
      </div>

      <dl className="divide-y divide-[var(--av-border-subtle)]">
        {items.map((item) => (
          <div
            key={item.id || item.label}
            className="flex items-center justify-between gap-4 px-5 py-3 text-xs sm:text-sm"
          >
            <dt className="flex items-center gap-2.5 text-[var(--av-text-secondary)] min-w-0">
              {item.color && (
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
              )}
              <span className="truncate">{item.label}</span>
            </dt>

            <dd className="flex items-baseline gap-2.5 shrink-0 font-mono">
              {typeof item.percent === 'number' && (
                <span className="text-[11px] text-[var(--av-text-muted)]">
                  {item.percent.toFixed(1)}%
                </span>
              )}
              <span className="font-medium text-[var(--av-text-primary)]">
                {item.formattedValue ?? formatCurrencyINR(item.amount, 0)}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
