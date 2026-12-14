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
import { calculateAffordability, formatCurrencyINR } from '@/utils/calculators';

const STORAGE_KEY = 'autoverse_calc_affordability_v1';

const DEFAULT_VALUES = {
  monthlyIncome: 125000,
  existingEmis: 12000,
  monthlyExpenses: 45000,
  desiredVehiclePrice: 1200000,
  downPayment: 250000,
  annualInterestRate: 9.0,
  tenureYears: 5,
  maxEmiBudgetPercent: 20,
};

export function AffordabilityPage() {
  useDocumentTitle('Vehicle Affordability & Budget Planner');

  const computeFn = useCallback((vals) => calculateAffordability(vals), []);

  const { inputs, updateInput, resetInputs, results } = useCalculator({
    toolId: 'affordability',
    storageKey: STORAGE_KEY,
    defaultValues: DEFAULT_VALUES,
    computeFn,
  });

  const statusTone =
    results.affordabilityStatus === 'comfortable'
      ? 'success'
      : results.affordabilityStatus === 'stretch'
        ? 'violet'
        : 'neutral';

  const chartData = [
    {
      name: 'Existing EMIs',
      value: Math.max(0, results.existingEmis),
      color: '#64748b',
    },
    {
      name: 'New Vehicle EMI',
      value: Math.max(0, Math.round(results.estimatedEmi)),
      color: '#2563eb',
    },
    {
      name: 'Living Expenses',
      value: Math.max(0, results.monthlyExpenses),
      color: '#7c3aed',
    },
    {
      name: 'Remaining Balance',
      value: Math.max(0, Math.round(results.remainingMonthlyBalance)),
      color: '#10b981',
    },
  ];

  const breakdownItems = [
    {
      id: 'income',
      label: 'Monthly Take-Home Income',
      amount: results.monthlyIncome,
    },
    {
      id: 'surplus',
      label: 'Available Monthly Surplus (Before New EMI)',
      amount: results.monthlySurplusBeforeNewEmi,
    },
    {
      id: 'loan',
      label: 'Estimated Loan Principal for Desired Vehicle',
      amount: results.estimatedLoanAmount,
    },
    {
      id: 'new-emi',
      label: `Estimated New Vehicle EMI (${results.newVehicleEmiRatio.toFixed(1)}% of income)`,
      amount: results.estimatedEmi,
      color: '#2563eb',
    },
    {
      id: 'total-emi',
      label: `Total Monthly EMIs (${results.emiToIncomeRatio.toFixed(1)}% of income)`,
      amount: results.totalMonthlyCommitment,
    },
    {
      id: 'remaining',
      label: 'Remaining Monthly Cashflow Balance',
      amount: results.remainingMonthlyBalance,
      color: '#10b981',
    },
  ];

  return (
    <CalculatorLayout
      toolId="affordability"
      eyebrow="Budget Planning · Cashflow Fit"
      title="Vehicle Affordability & Budget Planner"
      description="Assess whether a target car or motorcycle fits your monthly cashflow and compute an estimated vehicle budget from your configurable EMI cap."
      onReset={resetInputs}
      disclaimer="This budget planner does not represent a universal financial rule or guarantee loan approval. Banks and NBFCs evaluate credit score, employment stability, fixed-obligation-to-income ratios (FOIR), and down payment criteria independently."
      inputsPanel={
        <>
          <CalculatorInput
            label="Monthly Take-Home Income"
            value={inputs.monthlyIncome}
            onChange={(val) => updateInput('monthlyIncome', val)}
            prefix="₹"
            min={0}
            step={5000}
            error={results.errors.monthlyIncome}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CalculatorInput
              label="Existing Monthly EMIs"
              value={inputs.existingEmis}
              onChange={(val) => updateInput('existingEmis', val)}
              prefix="₹"
              min={0}
              step={1000}
              error={results.errors.existingEmis}
            />

            <CalculatorInput
              label="Monthly Household Expenses"
              value={inputs.monthlyExpenses}
              onChange={(val) => updateInput('monthlyExpenses', val)}
              prefix="₹"
              min={0}
              step={2000}
              error={results.errors.monthlyExpenses}
            />
          </div>

          <CalculatorInput
            label="Desired Vehicle Price"
            value={inputs.desiredVehiclePrice}
            onChange={(val) => updateInput('desiredVehiclePrice', val)}
            prefix="₹"
            min={0}
            step={25000}
            showSlider
            sliderMin={50000}
            sliderMax={10000000}
            sliderStep={25000}
            error={results.errors.desiredVehiclePrice}
          />

          <CalculatorInput
            label="Available Down Payment"
            value={inputs.downPayment}
            onChange={(val) => updateInput('downPayment', val)}
            prefix="₹"
            min={0}
            step={10000}
            error={results.errors.downPayment}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CalculatorInput
              label="Loan Interest Rate"
              value={inputs.annualInterestRate}
              onChange={(val) => updateInput('annualInterestRate', val)}
              suffix="% p.a."
              min={0}
              max={40}
              step={0.25}
            />

            <CalculatorInput
              label="Loan Tenure"
              value={inputs.tenureYears}
              onChange={(val) => updateInput('tenureYears', val)}
              suffix="years"
              min={1}
              max={15}
              step={1}
            />
          </div>

          <CalculatorInput
            label="Max New Vehicle EMI Budget (% of Income)"
            value={inputs.maxEmiBudgetPercent}
            onChange={(val) => updateInput('maxEmiBudgetPercent', val)}
            suffix="%"
            min={5}
            max={60}
            step={1}
            showSlider
            sliderMin={5}
            sliderMax={60}
            sliderStep={1}
            helperText={`Cap: ${formatCurrencyINR(results.configuredMonthlyEmiCap, 0)}/mo`}
          />
        </>
      }
      resultsPanel={
        <>
          <CalculatorResult
            eyebrow={`Estimated Affordable Budget (${results.maxEmiBudgetPercent}% EMI Cap + Down Payment)`}
            value={formatCurrencyINR(results.estimatedAffordableVehiclePrice, 0)}
            sublabel={`Supports up to ${formatCurrencyINR(results.maxLoanFromBudget, 0)} loan principal at ${inputs.annualInterestRate}% for ${inputs.tenureYears} yrs`}
            statusLabel={results.affordabilityLabel}
            statusTone={statusTone}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <CalculatorSummaryCard
              label="Desired Vehicle EMI"
              value={formatCurrencyINR(results.estimatedEmi, 0)}
              hint={`${results.newVehicleEmiRatio.toFixed(1)}% of monthly income`}
              accent
            />
            <CalculatorSummaryCard
              label="Remaining Balance"
              value={formatCurrencyINR(results.remainingMonthlyBalance, 0)}
              hint={
                results.remainingMonthlyBalance < 0
                  ? 'Negative monthly cashflow'
                  : 'After all EMIs & expenses'
              }
            />
            <CalculatorSummaryCard
              label="Total EMI Commitment"
              value={`${results.emiToIncomeRatio.toFixed(1)}%`}
              hint={`${formatCurrencyINR(results.totalMonthlyCommitment, 0)} / month`}
            />
          </div>

          <CalculatorChart
            title="Monthly Cashflow Allocation"
            subtitle="Projected distribution of monthly take-home income with desired vehicle EMI"
            type="bar"
            data={chartData}
            emptyMessage="Enter monthly income and expense figures to visualize cashflow allocation."
          />

          <CalculatorBreakdown
            title="Monthly Affordability Summary"
            items={breakdownItems}
          />
        </>
      }
    />
  );
}

export default AffordabilityPage;
