import { useState } from 'react';
import { RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  GUIDED_FUEL_OPTIONS,
  GUIDED_PRIORITIES,
  GUIDED_USAGE_OPTIONS,
  GUIDED_VEHICLE_TYPES,
} from '@/data/advisorPrompts';
import { cn } from '@/utils/cn';

const INITIAL_FORM = {
  vehicleType: 'any',
  minBudget: '',
  maxBudget: '',
  usage: '',
  fuelPreference: 'any',
  priorities: [],
  additionalNotes: '',
};

/**
 * Optional 6-step guided vehicle discovery form.
 * None of the fields are mandatory; submitting builds a structured preference
 * payload and readable natural-language prompt for the Advisor endpoint.
 */
export function AdvisorGuidedForm({ onSubmitPreferences, isLoading = false }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [budgetError, setBudgetError] = useState('');

  const togglePriority = (val) => {
    setForm((prev) => {
      const exists = prev.priorities.includes(val);
      return {
        ...prev,
        priorities: exists
          ? prev.priorities.filter((p) => p !== val)
          : [...prev.priorities, val],
      };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const min = form.minBudget !== '' ? Number(form.minBudget) : null;
    const max = form.maxBudget !== '' ? Number(form.maxBudget) : null;

    if (min !== null && max !== null && min > max) {
      setBudgetError('Minimum budget cannot exceed maximum budget.');
      return;
    }

    setBudgetError('');
    onSubmitPreferences({
      vehicleType: form.vehicleType,
      minBudget: min,
      maxBudget: max,
      usage: form.usage,
      fuelPreference: form.fuelPreference,
      priorities: form.priorities,
      additionalNotes: form.additionalNotes.trim(),
    });
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setBudgetError('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="av-surface-panel p-5 space-y-5"
      aria-label="Guided vehicle recommendation form"
    >
      <div className="flex items-center justify-between pb-3.5 border-b border-[var(--av-border-subtle)]">
        <div className="flex items-center gap-2">
          <SlidersHorizontal
            className="h-4 w-4 text-[var(--av-accent-violet-bright)]"
            aria-hidden="true"
          />
          <h2 className="font-display text-sm font-semibold uppercase tracking-[0.06em] text-[var(--av-text-primary)]">
            Guided Finder (Optional)
          </h2>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--av-text-muted)] hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      {/* Step 1: Vehicle Type */}
      <div className="space-y-2">
        <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
          1. Vehicle Type
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {GUIDED_VEHICLE_TYPES.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setForm((p) => ({ ...p, vehicleType: opt.value }))}
              aria-pressed={form.vehicleType === opt.value}
              className={cn(
                'px-2 py-2 rounded-[var(--av-radius-xs)] border text-xs font-medium transition-colors cursor-pointer',
                form.vehicleType === opt.value
                  ? 'bg-[var(--av-accent-blue-soft)] border-[var(--av-border-accent)] text-[var(--av-accent-ice)]'
                  : 'bg-[var(--av-bg-primary)] border-[var(--av-border-subtle)] text-[var(--av-text-secondary)] hover:text-white'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Step 2: Budget */}
      <div className="space-y-2">
        <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
          2. Budget Range (INR)
        </span>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="guided-min-budget" className="sr-only">
              Minimum budget in INR
            </label>
            <input
              id="guided-min-budget"
              type="number"
              min={0}
              step={50000}
              value={form.minBudget}
              onChange={(e) => {
                setBudgetError('');
                setForm((p) => ({ ...p, minBudget: e.target.value }));
              }}
              placeholder="Min ₹ (optional)"
              className="h-9 w-full rounded-[var(--av-radius-xs)] bg-[var(--av-bg-primary)] px-2.5 font-mono text-xs text-[var(--av-text-primary)] placeholder:text-[var(--av-text-muted)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="guided-max-budget" className="sr-only">
              Maximum budget in INR
            </label>
            <input
              id="guided-max-budget"
              type="number"
              min={0}
              step={50000}
              value={form.maxBudget}
              onChange={(e) => {
                setBudgetError('');
                setForm((p) => ({ ...p, maxBudget: e.target.value }));
              }}
              placeholder="Max ₹ (e.g. 1500000)"
              className="h-9 w-full rounded-[var(--av-radius-xs)] bg-[var(--av-bg-primary)] px-2.5 font-mono text-xs text-[var(--av-text-primary)] placeholder:text-[var(--av-text-muted)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none"
            />
          </div>
        </div>
        {budgetError && (
          <p role="alert" className="text-xs text-[var(--av-status-danger)]">
            {budgetError}
          </p>
        )}
      </div>

      {/* Step 3: Primary Usage */}
      <div className="space-y-2">
        <label
          htmlFor="guided-usage-select"
          className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]"
        >
          3. Primary Usage
        </label>
        <select
          id="guided-usage-select"
          value={form.usage}
          onChange={(e) => setForm((p) => ({ ...p, usage: e.target.value }))}
          className="h-9 w-full rounded-[var(--av-radius-xs)] bg-[var(--av-bg-primary)] px-2.5 text-xs text-[var(--av-text-primary)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none cursor-pointer"
        >
          {GUIDED_USAGE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Step 4: Fuel Preference */}
      <div className="space-y-2">
        <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
          4. Fuel / Powertrain
        </span>
        <div className="flex flex-wrap gap-1.5">
          {GUIDED_FUEL_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setForm((p) => ({ ...p, fuelPreference: opt.value }))}
              aria-pressed={form.fuelPreference === opt.value}
              className={cn(
                'px-2.5 py-1.5 rounded-[var(--av-radius-xs)] border text-xs transition-colors cursor-pointer',
                form.fuelPreference === opt.value
                  ? 'bg-[var(--av-accent-violet-soft)] border-[rgba(139,92,246,0.5)] text-[#ddd6fe]'
                  : 'bg-[var(--av-bg-primary)] border-[var(--av-border-subtle)] text-[var(--av-text-secondary)] hover:text-white'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Step 5: Priorities */}
      <div className="space-y-2">
        <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
          5. Priorities
        </span>
        <div className="flex flex-wrap gap-1.5">
          {GUIDED_PRIORITIES.map((opt) => {
            const active = form.priorities.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => togglePriority(opt.value)}
                aria-pressed={active}
                className={cn(
                  'px-2.5 py-1.5 rounded-[var(--av-radius-xs)] border text-xs transition-colors cursor-pointer',
                  active
                    ? 'bg-[var(--av-accent-blue-soft)] border-[var(--av-border-accent)] text-[var(--av-accent-ice)]'
                    : 'bg-[var(--av-bg-primary)] border-[var(--av-border-subtle)] text-[var(--av-text-secondary)] hover:text-white'
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 6: Additional Requirements */}
      <div className="space-y-2">
        <label
          htmlFor="guided-additional-notes"
          className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]"
        >
          6. Additional Requirements (Optional)
        </label>
        <textarea
          id="guided-additional-notes"
          rows={2}
          maxLength={400}
          value={form.additionalNotes}
          onChange={(e) =>
            setForm((p) => ({ ...p, additionalNotes: e.target.value }))
          }
          placeholder="e.g., Need automatic transmission, 5+ seats, or low seat height..."
          className="w-full resize-none rounded-[var(--av-radius-xs)] bg-[var(--av-bg-primary)] p-2.5 text-xs text-[var(--av-text-primary)] placeholder:text-[var(--av-text-muted)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none"
        />
      </div>

      <Button
        type="submit"
        disabled={isLoading}
        variant="primary"
        className="w-full"
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        <span>{isLoading ? 'Finding Matches...' : 'Get Recommendations'}</span>
      </Button>
    </form>
  );
}
