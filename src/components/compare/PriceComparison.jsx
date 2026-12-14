import { m } from 'motion/react';
import { AnimatedCounter } from '@/components/motion';
import { Badge } from '@/components/ui/Badge';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { AV_EASING } from '@/lib/motion/transitions';
import { formatINR } from '@/utils/formatters';

export function PriceComparison({ priceSummary, vehicleCount }) {
  const prefersReducedMotion = useReducedMotion();
  if (!priceSummary) return null;

  const {
    lowestPrice,
    highestPrice,
    priceGap,
    relativeDifferencePercent,
    lowestVehicleNames,
    highestVehicleNames,
    perVehicle,
  } = priceSummary;

  const exactRupee = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <section
      aria-labelledby="price-comparison-heading"
      className="av-surface-panel p-6 sm:p-7"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-[var(--av-border-subtle)]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--av-accent-ice)] mb-1.5">
            INR Pricing Breakdown · Sample Data
          </p>
          <h2
            id="price-comparison-heading"
            className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[var(--av-text-primary)]"
          >
            Starting Ex-Showroom Price Comparison
          </h2>
        </div>

        <p className="font-mono text-[11px] text-[var(--av-text-muted)]">
          Demonstration values only · Not live dealer quotes
        </p>
      </div>

      {/* Summary KPI blocks */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
            Lowest Starting Price
          </p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-[var(--av-text-primary)]">
            <AnimatedCounter
              value={Number(lowestPrice) || 0}
              duration={0.7}
              formatValue={(n) => formatINR(Math.round(n))}
            />
          </p>
          <p className="mt-1 text-xs text-[var(--av-text-secondary)] truncate">
            {lowestVehicleNames.join(', ')}
          </p>
        </div>

        <div className="rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
            Highest Starting Price
          </p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-[var(--av-text-primary)]">
            <AnimatedCounter
              value={Number(highestPrice) || 0}
              duration={0.7}
              formatValue={(n) => formatINR(Math.round(n))}
            />
          </p>
          <p className="mt-1 text-xs text-[var(--av-text-secondary)] truncate">
            {highestVehicleNames.join(', ')}
          </p>
        </div>

        <div className="rounded-[var(--av-radius-sm)] border border-[var(--av-border-accent)] bg-[var(--av-accent-blue-soft)]/35 p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-accent-ice)]">
            Price Gap
          </p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-[var(--av-text-primary)]">
            {vehicleCount >= 2 ? formatINR(priceGap) : 'Add 2nd vehicle'}
          </p>
          <p className="mt-1 font-mono text-xs text-[var(--av-text-secondary)]">
            {vehicleCount >= 2 && priceGap > 0
              ? `${relativeDifferencePercent}% spread vs lowest`
              : vehicleCount >= 2
                ? 'Identical starting price'
                : 'Gap calculated with 2+ vehicles'}
          </p>
        </div>
      </div>

      {/* Animated per-vehicle visual bar comparison */}
      <div className="mt-6 space-y-3">
        {perVehicle.map((item, idx) => {
          const widthPct =
            highestPrice > 0
              ? Math.max(12, Math.round((item.price / highestPrice) * 100))
              : 100;
          const isBestValue = vehicleCount >= 2 && item.deltaFromLowest === 0;

          return (
            <div
              key={item.slug}
              className="rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-3.5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[var(--av-text-primary)]">
                    {item.name}
                  </span>
                  {isBestValue && (
                    <Badge tone="success">Lowest Entry Price</Badge>
                  )}
                </div>
                <div className="flex items-baseline gap-3 font-mono text-xs">
                  <span className="text-[var(--av-text-primary)] font-medium">
                    {formatINR(item.price)}
                  </span>
                  <span className="text-[var(--av-text-muted)]">
                    ({exactRupee(item.price)})
                  </span>
                  {vehicleCount >= 2 && (
                    <span className="text-[var(--av-accent-ice)]">
                      {item.deltaFromLowest === 0
                        ? 'Baseline'
                        : `+${formatINR(item.deltaFromLowest)}`}
                    </span>
                  )}
                </div>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--av-bg-elevated)]">
                <m.div
                  initial={prefersReducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: prefersReducedMotion ? 0.01 : 0.55,
                    delay: prefersReducedMotion ? 0 : idx * 0.08,
                    ease: AV_EASING,
                  }}
                  className={
                    isBestValue
                      ? 'h-full origin-left rounded-full bg-gradient-to-r from-emerald-500 to-[var(--av-accent-blue-bright)]'
                      : 'h-full origin-left rounded-full bg-[var(--av-gradient-accent)]'
                  }
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
