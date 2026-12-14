import { Link } from 'react-router-dom';
import { ArrowRight, Car, GitCompareArrows, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/navigation';

export function CompareEmptyState({ maxCompareItems, onAddCar, onAddBike }) {
  return (
    <div className="av-surface-panel p-8 sm:p-12 lg:p-14">
      <div className="mx-auto max-w-2xl text-center">
        <div className="mx-auto mb-5 inline-flex h-12 w-12 items-center justify-center rounded-[var(--av-radius-sm)] bg-[var(--av-bg-elevated)] border border-[var(--av-border-default)] text-[var(--av-accent-blue-bright)]">
          <GitCompareArrows className="h-5 w-5" aria-hidden="true" />
        </div>

        <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--av-text-primary)]">
          Start a Side-by-Side Comparison
        </h2>

        <p className="mt-3 text-sm sm:text-base text-[var(--av-text-secondary)] leading-relaxed">
          Select up to {maxCompareItems} cars or {maxCompareItems} motorcycles to
          inspect pricing, powertrain telemetry, dimensions, and objective
          differences. Cars and motorcycles cannot be mixed in one comparison.
        </p>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
          {[
            {
              step: '01',
              title: 'Pick Your First Machine',
              copy: 'Choose a car or motorcycle using the picker below or any listing card.',
            },
            {
              step: '02',
              title: 'Add Up to 3 Models',
              copy: 'Compare 2 or 3 same-category vehicles side by side with live reordering.',
            },
            {
              step: '03',
              title: 'Isolate Differences',
              copy: 'Toggle difference highlighting and review INR pricing gaps instantly.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-4"
            >
              <span className="font-mono text-[11px] text-[var(--av-accent-ice)]">
                STEP {item.step}
              </span>
              <p className="mt-1 font-display text-sm font-semibold text-[var(--av-text-primary)]">
                {item.title}
              </p>
              <p className="mt-1 text-xs text-[var(--av-text-muted)] leading-relaxed">
                {item.copy}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button type="button" onClick={onAddCar} variant="primary" size="lg">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add a Car</span>
          </Button>
          <Button type="button" onClick={onAddBike} variant="secondary" size="lg">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add a Motorcycle</span>
          </Button>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-xs text-[var(--av-text-muted)]">
          <Link
            to={ROUTES.CARS}
            className="inline-flex items-center gap-1.5 hover:text-[var(--av-text-primary)] transition-colors"
          >
            <Car className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Browse Cars Catalogue</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
          <Link
            to={ROUTES.BIKES}
            className="inline-flex items-center gap-1.5 hover:text-[var(--av-text-primary)] transition-colors"
          >
            <span>Browse Bikes Catalogue</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
