import { BarChart3 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

export function ComparisonInsights({ insights = [], vehicleCount = 0 }) {
  if (vehicleCount < 2) {
    return null;
  }

  return (
    <section
      aria-labelledby="comparison-insights-heading"
      className="av-surface-panel p-6 sm:p-7"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-[var(--av-border-subtle)]">
        <div>
          <Badge tone="violet" className="mb-3">
            <BarChart3 className="h-3 w-3" aria-hidden="true" />
            <span>Data-Driven Summary</span>
          </Badge>
          <h2
            id="comparison-insights-heading"
            className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[var(--av-text-primary)]"
          >
            THE DIFFERENCES THAT MATTER.
          </h2>
        </div>
      </div>

      {insights.length > 0 ? (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights.map((insight) => (
            <article
              key={insight.id}
              className="rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-4 sm:p-5"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-accent-ice)] mb-1.5">
                Compared Axis · {insight.axis}
              </p>
              <h3 className="font-display text-sm sm:text-base font-semibold text-[var(--av-text-primary)]">
                {insight.title}
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-[var(--av-text-secondary)] leading-relaxed">
                {insight.detail}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-5 text-sm text-[var(--av-text-secondary)]">
          No numeric specification deltas could be derived from the currently populated fields.
        </p>
      )}

      <p className="mt-5 pt-4 border-t border-[var(--av-border-subtle)] font-mono text-[11px] text-[var(--av-text-muted)]">
        Objective spec note: Numerical superiority on an individual specification reflects stated sample data only and does not determine overall suitability for your driving needs.
      </p>
    </section>
  );
}
