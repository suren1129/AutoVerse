import { cn } from '@/utils/cn';

/**
 * INR price range presets + custom min/max rupee inputs.
 */
export function VehiclePriceRange({
  presets = [],
  minPrice,
  maxPrice,
  selectedPresetId,
  onSelectRange,
}) {
  const handleMinChange = (value) => {
    const clean = value.replace(/[^0-9]/g, '');
    onSelectRange(clean, maxPrice, '');
  };

  const handleMaxChange = (value) => {
    const clean = value.replace(/[^0-9]/g, '');
    onSelectRange(minPrice, clean, '');
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label
            htmlFor="filter-price-min"
            className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--av-text-muted)] mb-1"
          >
            Min (₹)
          </label>
          <input
            id="filter-price-min"
            type="text"
            inputMode="numeric"
            value={minPrice}
            onChange={(e) => handleMinChange(e.target.value)}
            placeholder="0"
            className="h-9 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-2.5 font-mono text-xs text-[var(--av-text-primary)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="filter-price-max"
            className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--av-text-muted)] mb-1"
          >
            Max (₹)
          </label>
          <input
            id="filter-price-max"
            type="text"
            inputMode="numeric"
            value={maxPrice}
            onChange={(e) => handleMaxChange(e.target.value)}
            placeholder="Any"
            className="h-9 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-2.5 font-mono text-xs text-[var(--av-text-primary)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none"
          />
        </div>
      </div>

      {presets.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {presets.map((preset) => {
            const isSelected = selectedPresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  isSelected
                    ? onSelectRange('', '', '')
                    : onSelectRange(preset.min, preset.max, preset.id)
                }
                aria-pressed={isSelected}
                className={cn(
                  'px-2.5 py-1.5 rounded-[var(--av-radius-xs)] font-mono text-[11px] border transition-colors cursor-pointer',
                  isSelected
                    ? 'bg-[var(--av-accent-blue-soft)] text-[var(--av-accent-ice)] border-[var(--av-border-accent)]'
                    : 'bg-[var(--av-bg-primary)] text-[var(--av-text-secondary)] border-[var(--av-border-subtle)] hover:border-[var(--av-border-default)] hover:text-[var(--av-text-primary)]'
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
