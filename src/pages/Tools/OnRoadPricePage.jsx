import { useCallback } from 'react';
import {
  CalculatorBreakdown,
  CalculatorChart,
  CalculatorInput,
  CalculatorLayout,
  CalculatorResult,
  CalculatorSummaryCard,
} from '@/components/tools';
import { useCalculator } from '@/hooks/useCalculator';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { calculateOnRoadPrice, formatCurrencyINR } from '@/utils/calculators';
import { cn } from '@/utils/cn';

const STORAGE_KEY = 'autoverse_calc_onroad_v1';

const PRESETS = {
  car: {
    vehicleType: 'car',
    exShowroomPrice: 1200000,
    registrationMode: 'manual',
    registrationAmount: 120000,
    registrationPercent: 10,
    insuranceAmount: 48000,
    additionalCharges: 12000,
    accessoriesAmount: 15000,
    otherCharges: 5000,
  },
  bike: {
    vehicleType: 'bike',
    exShowroomPrice: 250000,
    registrationMode: 'manual',
    registrationAmount: 25000,
    registrationPercent: 10,
    insuranceAmount: 14000,
    additionalCharges: 2000,
    accessoriesAmount: 6000,
    otherCharges: 2500,
  },
};

export function OnRoadPricePage() {
  useDocumentTitle('Car & Bike On-Road Price Estimator');

  const computeFn = useCallback((vals) => calculateOnRoadPrice(vals), []);

  const { inputs, updateInput, patchInputs, resetInputs, results } = useCalculator({
    toolId: 'on-road-price',
    storageKey: STORAGE_KEY,
    defaultValues: PRESETS.car,
    computeFn,
  });

  const chartData = results.breakdown
    .filter((item) => item.amount > 0)
    .map((item) => ({
      name: item.label.replace(/\s*\(.*?\)/g, ''),
      value: item.amount,
      color: item.color,
    }));

  return (
    <CalculatorLayout
      toolId="on-road-price"
      eyebrow="Purchase Planning · Cost Builder"
      title="Car & Bike On-Road Price Estimator"
      description="Sum ex-showroom pricing, registration/road tax, insurance, statutory additions, and accessories into a transparent on-road estimate."
      onReset={resetInputs}
      disclaimer="State RTO road-tax slabs, TCS thresholds, and dealer insurance packages vary across India and change periodically. Always enter your local dealership quote or user-adjusted estimate—this tool does not provide official RTO rates or dealer quotations."
      inputsPanel={
        <>
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[var(--av-text-primary)]">
              Vehicle Category (Loads Sample Preset)
            </span>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'car', label: 'Car' },
                { id: 'bike', label: 'Motorcycle' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => patchInputs(PRESETS[opt.id])}
                  aria-pressed={inputs.vehicleType === opt.id}
                  className={cn(
                    'h-10 rounded-[var(--av-radius-sm)] border text-xs font-medium transition-colors cursor-pointer',
                    inputs.vehicleType === opt.id
                      ? 'bg-[var(--av-accent-blue-soft)] border-[var(--av-border-accent)] text-[var(--av-accent-ice)]'
                      : 'bg-[var(--av-bg-primary)] border-[var(--av-border-subtle)] text-[var(--av-text-secondary)] hover:text-white'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <CalculatorInput
            label="Ex-Showroom Price"
            value={inputs.exShowroomPrice}
            onChange={(val) => updateInput('exShowroomPrice', val)}
            prefix="₹"
            min={0}
            step={5000}
            error={results.errors.exShowroomPrice}
          />

          <div className="space-y-3 rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--av-text-primary)]">
                Registration / Road Tax Mode
              </span>
              <div className="inline-flex rounded-[var(--av-radius-xs)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)] p-0.5">
                {[
                  { id: 'manual', label: 'Manual ₹' },
                  { id: 'percent', label: 'Adjustable %' },
                ].map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => updateInput('registrationMode', mode.id)}
                    className={cn(
                      'px-2.5 py-1 rounded-[var(--av-radius-xs)] font-mono text-[10px] cursor-pointer',
                      inputs.registrationMode === mode.id
                        ? 'bg-[var(--av-accent-blue)] text-white'
                        : 'text-[var(--av-text-muted)] hover:text-white'
                    )}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {inputs.registrationMode === 'percent' ? (
              <CalculatorInput
                label="User-Adjustable Registration Estimate (%)"
                value={inputs.registrationPercent}
                onChange={(val) => updateInput('registrationPercent', val)}
                suffix="%"
                min={0}
                max={40}
                step={0.5}
                helperText={`Est. ${formatCurrencyINR(results.registrationAmount, 0)} (not an official rate)`}
                error={results.errors.registrationPercent}
              />
            ) : (
              <CalculatorInput
                label="Registration / Road Tax (Actual / Manual)"
                value={inputs.registrationAmount}
                onChange={(val) => updateInput('registrationAmount', val)}
                prefix="₹"
                min={0}
                step={1000}
                error={results.errors.registrationAmount}
              />
            )}
          </div>

          <CalculatorInput
            label="Insurance"
            value={inputs.insuranceAmount}
            onChange={(val) => updateInput('insuranceAmount', val)}
            prefix="₹"
            min={0}
            step={1000}
            error={results.errors.insuranceAmount}
          />

          <CalculatorInput
            label="Additional Charges (FASTag / Extended Warranty / TCS)"
            value={inputs.additionalCharges}
            onChange={(val) => updateInput('additionalCharges', val)}
            prefix="₹"
            min={0}
            step={500}
            error={results.errors.additionalCharges}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CalculatorInput
              label="Optional Accessories"
              value={inputs.accessoriesAmount}
              onChange={(val) => updateInput('accessoriesAmount', val)}
              prefix="₹"
              min={0}
              step={500}
              error={results.errors.accessoriesAmount}
            />

            <CalculatorInput
              label="Handling / Other Charges"
              value={inputs.otherCharges}
              onChange={(val) => updateInput('otherCharges', val)}
              prefix="₹"
              min={0}
              step={500}
              error={results.errors.otherCharges}
            />
          </div>
        </>
      }
      resultsPanel={
        <>
          <CalculatorResult
            eyebrow="Estimated On-Road Price"
            value={formatCurrencyINR(results.totalOnRoadPrice, 0)}
            sublabel={`Includes ${formatCurrencyINR(results.nonExShowroomOverhead, 0)} (+${results.overheadPercentOfExShowroom.toFixed(1)}%) above ex-showroom price`}
            statusLabel={inputs.vehicleType === 'bike' ? 'Motorcycle' : 'Car'}
            statusTone={inputs.vehicleType === 'bike' ? 'violet' : 'electric'}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <CalculatorSummaryCard
              label="Ex-Showroom"
              value={formatCurrencyINR(results.exShowroomPrice, 0)}
            />
            <CalculatorSummaryCard
              label="Registration + Insurance"
              value={formatCurrencyINR(
                results.registrationAmount + results.insuranceAmount,
                0
              )}
            />
            <CalculatorSummaryCard
              label="Extras & Accessories"
              value={formatCurrencyINR(
                results.additionalCharges +
                  results.accessoriesAmount +
                  results.otherCharges,
                0
              )}
              accent
            />
          </div>

          <CalculatorChart
            title="On-Road Cost Distribution"
            subtitle="Percentage and INR share across all purchase components"
            type="donut"
            data={chartData}
          />

          <CalculatorBreakdown
            title="Itemized Cost Contribution"
            items={results.breakdown}
          />
        </>
      }
    />
  );
}

export default OnRoadPricePage;
