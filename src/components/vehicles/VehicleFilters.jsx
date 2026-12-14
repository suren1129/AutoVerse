import { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { VehiclePriceRange } from '@/components/vehicles/VehiclePriceRange';
import { cn } from '@/utils/cn';

function FilterGroup({ title, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-[var(--av-border-subtle)] py-4 first:pt-0 last:border-b-0 last:pb-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between text-left cursor-pointer group"
      >
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--av-text-secondary)] group-hover:text-[var(--av-text-primary)] transition-colors">
          {title}
        </span>
        {open ? (
          <ChevronUp className="h-3.5 w-3.5 text-[var(--av-text-muted)]" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-[var(--av-text-muted)]" aria-hidden="true" />
        )}
      </button>

      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}

function CheckboxPillList({ options, selected, onToggle }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const value = typeof opt === 'string' ? opt : opt.value ?? opt.id;
        const label = typeof opt === 'string' ? opt : opt.label;
        const active = selected.includes(value);

        return (
          <button
            key={value}
            type="button"
            onClick={() => onToggle(value)}
            aria-pressed={active}
            className={cn(
              'px-2.5 py-1.5 rounded-[var(--av-radius-xs)] text-xs border transition-colors cursor-pointer',
              active
                ? 'bg-[var(--av-accent-blue-soft)] text-[var(--av-accent-ice)] border-[var(--av-border-accent)] font-medium'
                : 'bg-[var(--av-bg-primary)] text-[var(--av-text-secondary)] border-[var(--av-border-subtle)] hover:border-[var(--av-border-default)] hover:text-[var(--av-text-primary)]'
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Reusable multi-facet filter sidebar supporting both Cars and Motorcycles
 * plus a mobile slide-over drawer.
 */
export function VehicleFilters({
  sections = [],
  filters,
  pricePresets = [],
  activeFilterCount = 0,
  onToggleMulti,
  onSelectPriceRange,
  onClearAll,
  mobileOpen = false,
  onCloseMobile,
}) {
  const filterContent = (
    <div>
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-[var(--av-border-subtle)]">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-sm font-semibold uppercase tracking-[0.06em] text-[var(--av-text-primary)]">
            Filters
          </h2>
          {activeFilterCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--av-accent-blue)] px-1.5 font-mono text-[10px] font-medium text-white">
              {activeFilterCount}
            </span>
          )}
        </div>

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--av-text-muted)] hover:text-[var(--av-text-primary)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset</span>
          </button>
        )}
      </div>

      <FilterGroup title="Price Range (INR)" defaultOpen>
        <VehiclePriceRange
          presets={pricePresets}
          minPrice={filters.minPrice}
          maxPrice={filters.maxPrice}
          selectedPresetId={filters.pricePresetId}
          onSelectRange={onSelectPriceRange}
        />
      </FilterGroup>

      {sections.map((section) => (
        <FilterGroup
          key={section.key}
          title={section.title}
          defaultOpen={section.defaultOpen ?? true}
        >
          <CheckboxPillList
            options={section.options}
            selected={filters[section.key] ?? []}
            onToggle={(value) => onToggleMulti(section.key, value)}
          />
        </FilterGroup>
      ))}
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        aria-label="Vehicle filters"
        className="hidden lg:block w-72 shrink-0 self-start sticky top-24 av-surface-panel p-5"
      >
        {filterContent}
      </aside>

      {/* Mobile / Tablet filter drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Filter vehicles"
          >
            <div
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
              onClick={onCloseMobile}
              aria-hidden="true"
            />

            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex h-full w-full max-w-sm flex-col bg-[var(--av-bg-charcoal)] border-r border-[var(--av-border-default)]"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--av-border-subtle)]">
                <span className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--av-text-secondary)]">
                  Refine Results
                </span>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Close filters"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] text-[var(--av-text-secondary)] hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5">{filterContent}</div>

              <div className="border-t border-[var(--av-border-subtle)] p-4 bg-[var(--av-bg-primary)] flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClearAll}
                  className="h-10 px-4 rounded-[var(--av-radius-sm)] border border-[var(--av-border-default)] text-xs font-medium text-[var(--av-text-secondary)] hover:text-white"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  className="flex-1 h-10 rounded-[var(--av-radius-sm)] bg-[var(--av-accent-blue)] text-xs font-medium text-white hover:bg-[var(--av-accent-blue-bright)]"
                >
                  Apply Filters
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
