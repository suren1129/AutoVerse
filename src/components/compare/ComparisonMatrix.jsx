import { m } from 'motion/react';
import { ArrowLeftRight, Info } from 'lucide-react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { AV_EASING } from '@/lib/motion/transitions';
import { ComparisonCategory } from '@/components/compare/ComparisonCategory';
import { Button } from '@/components/ui/Button';

export function ComparisonMatrix({
  vehicles = [],
  categories = [],
  highlightDifferences = true,
  showOnlyDifferences = false,
  onResetVisibility,
}) {
  const prefersReducedMotion = useReducedMotion();
  if (vehicles.length === 0) return null;

  return (
    <m.section
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0.01 : 0.35, ease: AV_EASING }}
      aria-label="Specification comparison matrix"
      className="space-y-3"
    >
      {/* Mobile scroll cue */}
      {vehicles.length >= 2 && (
        <div className="flex md:hidden items-center justify-between gap-2 px-3 py-2 rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)] font-mono text-[11px] text-[var(--av-text-muted)]">
          <span>Sticky spec labels · Scroll horizontally to compare</span>
          <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 text-[var(--av-accent-ice)]" aria-hidden="true" />
        </div>
      )}

      {categories.length > 0 ? (
        <div className="overflow-x-auto rounded-[var(--av-radius-md)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)]">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--av-border-default)] bg-[var(--av-bg-primary)]">
                <th
                  scope="col"
                  className="sticky left-0 z-20 min-w-[155px] sm:min-w-[210px] border-r border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] px-4 py-3.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--av-text-muted)]"
                >
                  Specification
                </th>
                {vehicles.map((vehicle) => (
                  <th
                    key={vehicle.slug}
                    scope="col"
                    className="min-w-[200px] px-4 py-3.5"
                  >
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
                      {vehicle.manufacturer}
                    </p>
                    <p className="font-display text-sm font-semibold text-[var(--av-text-primary)]">
                      {vehicle.name}
                    </p>
                  </th>
                ))}
              </tr>
            </thead>

            {categories.map((category) => (
              <ComparisonCategory
                key={category.id}
                category={category}
                columnCount={vehicles.length}
                highlightDifferences={highlightDifferences}
              />
            ))}
          </table>
        </div>
      ) : (
        <div className="av-surface-panel p-8 text-center">
          <p className="text-sm text-[var(--av-text-secondary)]">
            {showOnlyDifferences
              ? 'All populated specifications across your selected vehicles match.'
              : 'No comparable specification records available.'}
          </p>
          {showOnlyDifferences && onResetVisibility && (
            <div className="mt-4 flex justify-center">
              <Button onClick={onResetVisibility} variant="secondary" size="sm">
                Show All Specifications
              </Button>
            </div>
          )}
        </div>
      )}

      <div className="flex items-start gap-2.5 px-1 text-[11px] text-[var(--av-text-muted)]">
        <Info className="h-3.5 w-3.5 shrink-0 text-[var(--av-accent-blue-bright)] mt-0.5" aria-hidden="true" />
        <p>
          Only specification fields present in the AutoVerse demonstration dataset are shown. Missing individual fields display &ldquo;Not specified&rdquo;.
        </p>
      </div>
    </m.section>
  );
}
