import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Lock, Search, X } from 'lucide-react';
import { CARS } from '@/data/cars';
import { BIKES } from '@/data/bikes';
import { Badge } from '@/components/ui/Badge';
import { formatINR } from '@/utils/formatters';
import { cn } from '@/utils/cn';

/**
 * Accessible modal dialog for adding or replacing a vehicle in comparison.
 * Enforces category consistency (Cars vs Motorcycles), duplicate prevention,
 * and live dataset search across cars.js and bikes.js.
 */
export function AddVehicleModal({
  isOpen,
  mode = 'add',
  replaceTarget = null,
  lockedType = null,
  initialTab = 'car',
  selectedSlugs = [],
  onSelectVehicle,
  onClearAndSwitch,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState(lockedType ?? initialTab);
  const [query, setQuery] = useState('');
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    setActiveTab(lockedType ?? initialTab);
    setQuery('');

    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 60);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, lockedType, initialTab, onClose]);

  const effectiveType = lockedType ?? activeTab;
  const dataset = effectiveType === 'bike' ? BIKES : CARS;

  const filteredVehicles = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return dataset;
    const terms = normalized.split(/\s+/).filter(Boolean);
    return dataset.filter((v) => {
      const text = [
        v.manufacturer,
        v.model,
        v.name,
        v.variant,
        v.category,
        v.fuelType,
        ...(v.keywords ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return terms.every((term) => text.includes(term));
    });
  }, [dataset, query]);

  const handleTabSwitch = (nextType) => {
    if (lockedType && lockedType !== nextType) {
      return;
    }
    setActiveTab(nextType);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-vehicle-modal-title"
        >
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            className="relative flex max-h-[85svh] w-full max-w-2xl flex-col overflow-hidden rounded-[var(--av-radius-md)] border border-[var(--av-border-default)] bg-[var(--av-bg-charcoal)] shadow-[var(--av-shadow-lg)]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)]">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--av-accent-ice)] mb-1">
                  {mode === 'replace' ? 'Replace Comparison Slot' : 'Add to Comparison'}
                </p>
                <h2
                  id="add-vehicle-modal-title"
                  className="font-display text-xl font-semibold text-[var(--av-text-primary)]"
                >
                  {mode === 'replace' && replaceTarget
                    ? `Replace ${replaceTarget.name}`
                    : `Select a ${effectiveType === 'bike' ? 'Motorcycle' : 'Car'}`}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close vehicle selector"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] text-[var(--av-text-secondary)] hover:text-white hover:border-[var(--av-border-default)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Category Tabs & Lock Notice */}
            <div className="px-6 pt-4 pb-3 border-b border-[var(--av-border-subtle)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Vehicle category"
                  className="inline-flex rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-1"
                >
                  {[
                    { id: 'car', label: 'Cars' },
                    { id: 'bike', label: 'Motorcycles' },
                  ].map((tab) => {
                    const isActive = effectiveType === tab.id;
                    const isDisabled = Boolean(lockedType && lockedType !== tab.id);

                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        disabled={isDisabled}
                        onClick={() => handleTabSwitch(tab.id)}
                        className={cn(
                          'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[var(--av-radius-xs)] text-xs font-medium transition-colors',
                          isActive
                            ? 'bg-[var(--av-accent-blue)] text-white'
                            : isDisabled
                              ? 'text-[var(--av-text-muted)] opacity-50 cursor-not-allowed'
                              : 'text-[var(--av-text-secondary)] hover:text-white cursor-pointer'
                        )}
                      >
                        {isDisabled && <Lock className="h-3 w-3" aria-hidden="true" />}
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {lockedType && mode === 'add' && onClearAndSwitch && (
                  <button
                    type="button"
                    onClick={() =>
                      onClearAndSwitch(lockedType === 'car' ? 'bike' : 'car')
                    }
                    className="font-mono text-[11px] text-[var(--av-accent-ice)] hover:underline cursor-pointer"
                  >
                    Clear &amp; switch to {lockedType === 'car' ? 'Motorcycles' : 'Cars'}
                  </button>
                )}
              </div>

              {lockedType && (
                <p className="text-xs text-[var(--av-text-muted)]">
                  Locked to{' '}
                  <span className="text-[var(--av-text-secondary)] font-medium">
                    {lockedType === 'bike' ? 'Motorcycles' : 'Cars'}
                  </span>{' '}
                  because cars and motorcycles cannot be mixed in one comparison.
                </p>
              )}

              {/* Search */}
              <div className="relative">
                <label htmlFor="compare-modal-search" className="sr-only">
                  Search vehicles to compare
                </label>
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--av-text-muted)]"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  id="compare-modal-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search ${effectiveType === 'bike' ? 'motorcycles' : 'cars'} by brand, model, or fuel...`}
                  className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] pl-10 pr-4 text-sm text-[var(--av-text-primary)] placeholder:text-[var(--av-text-muted)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none"
                />
              </div>
            </div>

            {/* Vehicle List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-2.5">
              {filteredVehicles.length > 0 ? (
                filteredVehicles.map((vehicle) => {
                  const isAlreadySelected = selectedSlugs.includes(vehicle.slug);
                  const isReplaceSelf =
                    mode === 'replace' && replaceTarget?.slug === vehicle.slug;
                  const disabled = isAlreadySelected || isReplaceSelf;

                  return (
                    <button
                      key={vehicle.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => onSelectVehicle(vehicle)}
                      className={cn(
                        'w-full flex items-center justify-between gap-4 p-3 rounded-[var(--av-radius-sm)] border text-left transition-colors',
                        disabled
                          ? 'bg-[var(--av-bg-primary)]/60 border-[var(--av-border-subtle)] opacity-55 cursor-not-allowed'
                          : 'bg-[var(--av-bg-primary)] border-[var(--av-border-subtle)] hover:border-[var(--av-border-accent)] hover:bg-[var(--av-bg-elevated)] cursor-pointer'
                      )}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={vehicle.image}
                          alt={vehicle.imageAlt}
                          className="h-14 w-22 shrink-0 rounded-[var(--av-radius-xs)] object-cover border border-[var(--av-border-subtle)]"
                        />
                        <div className="min-w-0">
                          <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                            {vehicle.manufacturer} · {vehicle.category}
                          </p>
                          <p className="font-display text-sm font-semibold text-[var(--av-text-primary)] truncate">
                            {vehicle.name}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-[var(--av-text-secondary)]">
                            {formatINR(vehicle.price)} · {vehicle.fuelType}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {disabled ? (
                          <Badge tone="neutral">
                            <Check className="h-3 w-3" aria-hidden="true" />
                            <span>{isReplaceSelf ? 'Current' : 'Selected'}</span>
                          </Badge>
                        ) : (
                          <Badge tone="electric">
                            {mode === 'replace' ? 'Replace' : 'Select'}
                          </Badge>
                        )}
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="py-10 text-center text-sm text-[var(--av-text-muted)]">
                  No matching {effectiveType === 'bike' ? 'motorcycles' : 'cars'} found for &ldquo;{query}&rdquo;.
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
