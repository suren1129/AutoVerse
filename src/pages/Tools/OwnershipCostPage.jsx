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
import {
  calculateOwnershipCost,
  formatCurrencyINR,
  formatNumberIN,
} from '@/utils/calculators';
import { cn } from '@/utils/cn';

const STORAGE_KEY = 'autoverse_calc_tco_v1';

const PRESETS = {
  car: {
    vehicleType: 'car',
    purchasePrice: 1400000,
    isFinanced: true,
    downPayment: 300000,
    annualInterestRate: 9,
    loanTenureYears: 5,
    annualDistanceKm: 12000,
    mileage: 15,
    fuelPrice: 102,
    annualInsurance: 32000,
    annualMaintenance: 10000,
    annualServicing: 8000,
    annualMisc: 6000,
    ownershipYears: 5,
    estimatedResaleValue: 650000,
  },
  bike: {
    vehicleType: 'bike',
    purchasePrice: 285000,
    isFinanced: false,
    downPayment: 285000,
    annualInterestRate: 10,
    loanTenureYears: 3,
    annualDistanceKm: 8000,
    mileage: 35,
    fuelPrice: 102,
    annualInsurance: 7500,
    annualMaintenance: 4000,
    annualServicing: 4500,
    annualMisc: 3000,
    ownershipYears: 4,
    estimatedResaleValue: 145000,
  },
};

export function OwnershipCostPage() {
  useDocumentTitle('Vehicle Ownership Cost Calculator');

  const computeFn = useCallback((vals) => calculateOwnershipCost(vals), []);

  const { inputs, updateInput, patchInputs, resetInputs, results } = useCalculator({
    toolId: 'ownership-cost',
    storageKey: STORAGE_KEY,
    defaultValues: PRESETS.car,
    computeFn,
  });

  const chartData = results.categories
    .filter((cat) => cat.amount > 0)
    .map((cat) => ({
      name: cat.label.replace(/\s*\(.*?\)/g, ''),
      value: Math.round(cat.amount),
      color: cat.color,
    }));

  const breakdownItems = [
    {
      id: 'purchase',
      label: 'Initial Vehicle Purchase Price',
      amount: results.purchasePrice,
    },
    ...(results.isFinanced
      ? [
          {
            id: 'interest',
            label: 'Total Loan Interest (Principal not double-counted)',
            amount: results.totalLoanInterest,
            color: '#7c3aed',
          },
        ]
      : []),
    {
      id: 'fuel',
      label: `Total Fuel (${results.ownershipYears} yrs)`,
      amount: results.totalFuelCost,
      color: '#38bdf8',
    },
    {
      id: 'insurance',
      label: `Total Insurance (${results.ownershipYears} yrs)`,
      amount: results.totalInsuranceCost,
      color: '#10b981',
    },
    {
      id: 'maint',
      label: `Maintenance & Servicing (${results.ownershipYears} yrs)`,
      amount: results.totalMaintenanceAndServicing,
      color: '#a78bfa',
    },
    {
      id: 'misc',
      label: `Miscellaneous Expenses (${results.ownershipYears} yrs)`,
      amount: results.totalMiscCost,
      color: '#64748b',
    },
    {
      id: 'resale',
      label: 'Estimated Resale Deduction',
      formattedValue: `- ${formatCurrencyINR(results.estimatedResaleValue, 0)}`,
    },
  ];

  return (
    <CalculatorLayout
      toolId="ownership-cost"
      eyebrow="Total Cost of Ownership (TCO)"
      title="Vehicle Ownership Cost Calculator"
      description="Estimate multi-year net ownership cost by combining purchase outlay, optional loan interest, fuel, insurance, servicing, and projected resale value."
      onReset={resetInputs}
      disclaimer="Depreciation and resale values are user-supplied estimates and vary widely based on condition, mileage, demand, and city. When financing is enabled, only loan interest is added on top of the purchase price so the principal is never counted twice."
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
            label="Vehicle Purchase Price"
            value={inputs.purchasePrice}
            onChange={(val) => updateInput('purchasePrice', val)}
            prefix="₹"
            min={0}
            step={10000}
            error={results.errors.purchasePrice}
          />

          {/* Optional Financing Toggle */}
          <div className="space-y-3 rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[var(--av-text-primary)]">
                  Include Loan Financing?
                </p>
                <p className="text-[11px] text-[var(--av-text-muted)]">
                  Adds loan interest without double-counting principal
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={inputs.isFinanced}
                onClick={() => updateInput('isFinanced', !inputs.isFinanced)}
                className={cn(
                  'px-3 py-1.5 rounded-[var(--av-radius-xs)] font-mono text-[11px] border transition-colors cursor-pointer',
                  inputs.isFinanced
                    ? 'bg-[var(--av-accent-blue-soft)] border-[var(--av-border-accent)] text-[var(--av-accent-ice)]'
                    : 'bg-[var(--av-bg-charcoal)] border-[var(--av-border-default)] text-[var(--av-text-secondary)]'
                )}
              >
                {inputs.isFinanced ? 'Financed' : 'Cash'}
              </button>
            </div>

            {inputs.isFinanced && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--av-border-subtle)]">
                <CalculatorInput
                  label="Down Payment"
                  value={inputs.downPayment}
                  onChange={(val) => updateInput('downPayment', val)}
                  prefix="₹"
                  min={0}
                  step={10000}
                  error={results.errors.downPayment}
                />
                <CalculatorInput
                  label="Interest (%)"
                  value={inputs.annualInterestRate}
                  onChange={(val) => updateInput('annualInterestRate', val)}
                  suffix="%"
                  min={0}
                  max={40}
                  step={0.25}
                />
                <CalculatorInput
                  label="Loan Years"
                  value={inputs.loanTenureYears}
                  onChange={(val) => updateInput('loanTenureYears', val)}
                  suffix="yrs"
                  min={1}
                  max={15}
                  step={1}
                  error={results.errors.loanTenureYears}
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CalculatorInput
              label="Ownership Period"
              value={inputs.ownershipYears}
              onChange={(val) => updateInput('ownershipYears', val)}
              suffix="years"
              min={1}
              max={20}
              step={1}
              error={results.errors.ownershipYears}
            />
            <CalculatorInput
              label="Estimated Resale Value"
              value={inputs.estimatedResaleValue}
              onChange={(val) => updateInput('estimatedResaleValue', val)}
              prefix="₹"
              min={0}
              step={10000}
              helperText="User estimate"
              error={results.errors.estimatedResaleValue}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <CalculatorInput
              label="Annual Distance"
              value={inputs.annualDistanceKm}
              onChange={(val) => updateInput('annualDistanceKm', val)}
              suffix="km"
              min={0}
              step={500}
            />
            <CalculatorInput
              label="Mileage"
              value={inputs.mileage}
              onChange={(val) => updateInput('mileage', val)}
              suffix="km/L"
              min={1}
              step={0.5}
              error={results.errors.mileage}
            />
            <CalculatorInput
              label="Fuel Price"
              value={inputs.fuelPrice}
              onChange={(val) => updateInput('fuelPrice', val)}
              prefix="₹"
              min={0}
              step={1}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CalculatorInput
              label="Annual Insurance"
              value={inputs.annualInsurance}
              onChange={(val) => updateInput('annualInsurance', val)}
              prefix="₹"
              min={0}
              step={1000}
            />
            <CalculatorInput
              label="Annual Maintenance"
              value={inputs.annualMaintenance}
              onChange={(val) => updateInput('annualMaintenance', val)}
              prefix="₹"
              min={0}
              step={500}
            />
            <CalculatorInput
              label="Annual Servicing"
              value={inputs.annualServicing}
              onChange={(val) => updateInput('annualServicing', val)}
              prefix="₹"
              min={0}
              step={500}
            />
            <CalculatorInput
              label="Annual Miscellaneous"
              value={inputs.annualMisc}
              onChange={(val) => updateInput('annualMisc', val)}
              prefix="₹"
              min={0}
              step={500}
            />
          </div>
        </>
      }
      resultsPanel={
        <>
          <CalculatorResult
            eyebrow={`Estimated ${results.ownershipYears}-Year Net Ownership Cost`}
            value={formatCurrencyINR(results.netOwnershipCost, 0)}
            sublabel={`Gross spend ${formatCurrencyINR(results.grossOwnershipCost, 0)} minus ${formatCurrencyINR(results.estimatedResaleValue, 0)} estimated resale value`}
            statusLabel={results.isFinanced ? 'Financed TCO' : 'Cash Purchase TCO'}
            statusTone={results.isFinanced ? 'violet' : 'electric'}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <CalculatorSummaryCard
              label="Avg. Monthly Cost"
              value={formatCurrencyINR(results.averageMonthlyCost, 0)}
              hint={`Over ${results.ownershipYears * 12} months`}
              accent
            />
            <CalculatorSummaryCard
              label="Net Cost per km"
              value={`₹${results.costPerKm.toFixed(2)}`}
              hint={`${formatNumberIN(results.totalDistanceKm, 0)} total km`}
            />
            <CalculatorSummaryCard
              label="Total Fuel + Running"
              value={formatCurrencyINR(
                results.totalFuelCost +
                  results.totalInsuranceCost +
                  results.totalMaintenanceAndServicing +
                  results.totalMiscCost,
                0
              )}
              hint="Excl. vehicle depreciation"
            />
          </div>

          <CalculatorChart
            title="Net Cost Category Composition"
            subtitle="Comparison across net depreciation, financing interest, fuel, and upkeep"
            type="bar"
            data={chartData}
          />

          <CalculatorBreakdown
            title="Ownership Cost Ledger"
            items={breakdownItems}
          />
        </>
      }
    />
  );
}

export default OwnershipCostPage;
