import { Link } from 'react-router-dom';
import { ChevronRight, Plus, Trash2 } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/navigation';

export function CompareHeader({
  compareCount,
  maxCompareItems,
  compareType,
  onOpenAddModal,
  onClearComparison,
}) {
  const categoryLabel =
    compareType === 'bike'
      ? 'Motorcycles'
      : compareType === 'car'
        ? 'Cars'
        : 'No Category Locked';

  const isFull = compareCount >= maxCompareItems;

  return (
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
          <span className="text-[var(--av-text-primary)] font-medium">
            Compare
          </span>
        </nav>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5 mb-4">
              <Badge tone="electric">AUTOVERSE INTELLIGENCE</Badge>
              <Badge tone={compareType === 'bike' ? 'violet' : 'neutral'}>
                {categoryLabel}
              </Badge>
              <Badge tone="neutral">
                {compareCount} / {maxCompareItems} Selected
              </Badge>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-[-0.03em] leading-[1.08] text-[var(--av-text-primary)]">
              EVERY DETAIL. SIDE BY SIDE.
            </h1>

            <p className="mt-3 text-sm sm:text-base text-[var(--av-text-secondary)] leading-relaxed">
              Compare the machines that matter. Understand the differences. Make a
              smarter decision.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button
              type="button"
              onClick={onOpenAddModal}
              disabled={isFull}
              variant="primary"
              size="md"
              title={
                isFull
                  ? `Maximum ${maxCompareItems} vehicles selected. Remove or replace one first.`
                  : 'Add a vehicle to comparison'
              }
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{isFull ? 'Max 3 Selected' : 'Add Vehicle'}</span>
            </Button>

            {compareCount > 0 && (
              <Button
                type="button"
                onClick={onClearComparison}
                variant="secondary"
                size="md"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Clear Comparison</span>
              </Button>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
