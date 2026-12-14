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
import { calculateEmi, formatCurrencyINR } from '@/utils/calculators';
import { cn } from '@/utils/cn';

const STORAGE_KEY = 'autoverse_calc_emi_v1';

const PRESETS = {
  car: {
    vehicleType: 'car',
    vehiclePrice: 1200000,
    downPayment: 240000,
    loanAmountOverride: '',
    annualInterestRate: 9.0,
    tenureValue: 5,
    tenureUnit: 'years',
  },
  bike: {
    vehicleType: 'bike',
    vehiclePrice: 285000,
    downPayment: 55000,
    loanAmountOverride: '',
    annualInterestRate: 10.5,
    tenureValue: 3,
    tenureUnit: 'years',
  },
};

export function EMICalculatorPage() {
  useDocumentTitle('Vehicle EMI Calculator');

  const computeFn = useCallback((vals) => calculateEmi(vals), []);

  const { inputs, updateInput, patchInputs, resetInputs, results } = useCalculator({
    toolId: 'emi-calculator',
    storageKey: STORAGE_KEY,
    defaultValues: PRESETS.car,
    computeFn,
  });

  const handleVehicleTypeChange = (nextType) => {
    patchInputs(PRESETS[nextType]);
  };

  const handlePriceChange = (val) => {
    const cleanNum = val === '' ? '' : Math.max(0, Number(val));
    patchInputs({
      vehiclePrice: cleanNum,
      loanAmountOverride: '',
    });
  };

  const handleDownPaymentChange = (val) => {
    patchInputs({
      downPayment: val === '' ? '' : Number(val),
      loanAmountOverride: '',
    });
  };

  const handleLoanAmountChange = (val) => {
    if (val === '') {
      patchInputs({ loanAmountOverride: '' });
      return;
    }
    const price = Number(inputs.vehiclePrice) || 0;
    const loan = Math.max(0, Number(val));
    const syncedDownPayment = Math.max(0, price - Math.min(price, loan));
    patchInputs({
      loanAmountOverride: loan,
      downPayment: syncedDownPayment,
    });
  };

  const handleTenureUnitChange = (nextUnit) => {
    const current = Number(inputs.tenureValue) || 1;
    const converted =
      nextUnit === 'months'
        ? Math.max(1, Math.round(current * 12))
        : Math.max(1, Math.round((current / 12) * 10) / 10);
    patchInputs({ tenureUnit: nextUnit, tenureValue: converted });
  };

  const chartData = [
    { name: 'Principal Loan', value: results.principal, color: '#2563eb' },
    { name: 'Total Interest', value: results.totalInterest, color: '#7c3aed' },
  ];

  const breakdownItems = [
    {
      id: 'vehicle-price',
      label: 'Vehicle Price',
      amount: results.vehiclePrice,
    },
    {
      id: 'down-payment',
      label: `Down Payment (${results.downPaymentPercent.toFixed(1)}%)`,
      amount: results.downPayment,
    },
    {
      id: 'principal',
      label: 'Principal Loan Amount',
      amount: results.principal,
      percent: results.principalPercent,
      color: '#2563eb',
    },
    {
      id: 'interest',
      label: 'Total Interest Payable',
      amount: results.totalInterest,
      percent: results.interestPercent,
      color: '#7c3aed',
    },
    {
      id: 'total-payable',
      label: `Total Loan Repayment (${results.totalMonths} EMIs)`,
      amount: results.totalPayable,
    },
  ];

  const maxVehiclePrice = inputs.vehicleType === 'bike' ? 2500000 : 15000000;

  return (
    <CalculatorLayout
      toolId="emi-calculator"
      eyebrow="Financing · Reducing Balance"
      title="Vehicle EMI Calculator"
      description="Calculate monthly instalments, total interest payable, and repayment composition for car and motorcycle loans in INR."
      onReset={resetInputs}
      disclaimer="Calculations use the standard reducing-balance EMI formula. Actual interest rates, processing fees, foreclosure rules, and loan eligibility depend on the lending bank or NBFC."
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
                  onClick={() => handleVehicleTypeChange(opt.id)}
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
            label="Vehicle Price (On-Road / Invoice)"
            value={inputs.vehiclePrice}
            onChange={handlePriceChange}
            prefix="₹"
            min={0}
            step={10000}
            showSlider
            sliderMin={inputs.vehicleType === 'bike' ? 50000 : 300000}
            sliderMax={maxVehiclePrice}
            sliderStep={inputs.vehicleType === 'bike' ? 5000 : 25000}
            helperText={formatCurrencyINR(results.vehiclePrice)}
          />

          <CalculatorInput
            label="Down Payment"
            value={inputs.downPayment}
            onChange={handleDownPaymentChange}
            prefix="₹"
            min={0}
            step={5000}
            showSlider
            sliderMin={0}
            sliderMax={Math.max(10000, results.vehiclePrice)}
            sliderStep={5000}
            helperText={`${results.downPaymentPercent.toFixed(1)}% of price`}
            error={results.errors.downPayment}
          />

          <CalculatorInput
            label="Loan Amount (Auto-Calculated or Edit)"
            value={
              inputs.loanAmountOverride !== ''
                ? inputs.loanAmountOverride
                : results.principal
            }
            onChange={handleLoanAmountChange}
            prefix="₹"
            min={0}
            step={5000}
            helperText="Principal P"
            error={results.errors.loanAmount}
          />

          <CalculatorInput
            label="Annual Interest Rate"
            value={inputs.annualInterestRate}
            onChange={(val) => updateInput('annualInterestRate', val)}
            suffix="% p.a."
            min={0}
            max={40}
            step={0.1}
            showSlider
            sliderMin={0}
            sliderMax={24}
            sliderStep={0.25}
            helperText="0% supported"
            error={results.errors.annualInterestRate}
          />

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--av-text-primary)]">
                Loan Tenure
              </span>
              <div className="inline-flex rounded-[var(--av-radius-xs)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-0.5">
                {['years', 'months'].map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => handleTenureUnitChange(unit)}
                    className={cn(
                      'px-2.5 py-1 rounded-[var(--av-radius-xs)] font-mono text-[10px] uppercase cursor-pointer',
                      inputs.tenureUnit === unit
                        ? 'bg-[var(--av-accent-blue)] text-white'
                        : 'text-[var(--av-text-muted)] hover:text-white'
                    )}
                  >
                    {unit}
                  </button>
                ))}
              </div>
            </div>

            <CalculatorInput
              label={`Tenure in ${inputs.tenureUnit === 'years' ? 'Years' : 'Months'}`}
              value={inputs.tenureValue}
              onChange={(val) => updateInput('tenureValue', val)}
              suffix={inputs.tenureUnit}
              min={1}
              max={inputs.tenureUnit === 'years' ? 15 : 180}
              step={1}
              showSlider
              sliderMin={1}
              sliderMax={inputs.tenureUnit === 'years' ? 10 : 120}
              sliderStep={1}
              helperText={`${results.totalMonths} months`}
              error={results.errors.tenureValue}
            />
          </div>
        </>
      }
      resultsPanel={
        <>
          <CalculatorResult
            eyebrow="Estimated Monthly EMI"
            value={formatCurrencyINR(results.monthlyEmi, 0)}
            sublabel={`For ${results.totalMonths} monthly instalments at ${results.annualInterestRate}% p.a.`}
            statusLabel={
              results.principal === 0
                ? '100% Down Payment'
                : results.annualInterestRate === 0
                  ? 'Zero-Interest Loan'
                  : 'Reducing Balance'
            }
            statusTone={results.principal === 0 ? 'success' : 'electric'}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <CalculatorSummaryCard
              label="Loan Principal"
              value={formatCurrencyINR(results.principal, 0)}
              hint={`${results.principalPercent.toFixed(1)}% of repayment`}
            />
            <CalculatorSummaryCard
              label="Total Interest"
              value={formatCurrencyINR(results.totalInterest, 0)}
              hint={`${results.interestPercent.toFixed(1)}% of repayment`}
            />
            <CalculatorSummaryCard
              label="Total Payable (Loan)"
              value={formatCurrencyINR(results.totalPayable, 0)}
              hint={`Total outlay incl. DP: ${formatCurrencyINR(results.totalAcquisitionCost, 0)}`}
              accent
            />
          </div>

          <CalculatorChart
            title="Principal vs Interest Split"
            subtitle="Proportion of loan principal against cumulative interest over full tenure"
            type="donut"
            data={chartData}
            emptyMessage="Add a loan principal above ₹0 to view the principal and interest breakdown chart."
          />

          <CalculatorBreakdown
            title="Repayment Summary"
            items={breakdownItems}
          />
        </>
      }
    />
  );
}

export default EMICalculatorPage;
