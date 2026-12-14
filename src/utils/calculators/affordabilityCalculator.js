import { sanitizeNumber } from './currencyFormatter.js';
import { calculateEmi } from './emiCalculator.js';

/**
 * Pure Vehicle Affordability & Budget Planner.
 * Uses configurable EMI-to-income ratio and monthly cashflow surplus without
 * guaranteeing lender approval.
 */
export function calculateAffordability({
  monthlyIncome = 0,
  existingEmis = 0,
  monthlyExpenses = 0,
  desiredVehiclePrice = 0,
  downPayment = 0,
  annualInterestRate = 9,
  tenureYears = 5,
  maxEmiBudgetPercent = 20,
}) {
  const errors = {};

  const checkNonNeg = (raw, key, label) => {
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0) {
      errors[key] = `${label} cannot be negative.`;
    }
  };

  checkNonNeg(monthlyIncome, 'monthlyIncome', 'Monthly income');
  checkNonNeg(existingEmis, 'existingEmis', 'Existing EMIs');
  checkNonNeg(monthlyExpenses, 'monthlyExpenses', 'Monthly household expenses');
  checkNonNeg(desiredVehiclePrice, 'desiredVehiclePrice', 'Desired vehicle price');
  checkNonNeg(downPayment, 'downPayment', 'Down payment');
  checkNonNeg(annualInterestRate, 'annualInterestRate', 'Interest rate');

  const safeIncome = sanitizeNumber(monthlyIncome, { min: 0 });
  const safeExistingEmis = sanitizeNumber(existingEmis, { min: 0 });
  const safeExpenses = sanitizeNumber(monthlyExpenses, { min: 0 });
  const safeDesiredPrice = sanitizeNumber(desiredVehiclePrice, { min: 0 });
  const safeDownPayment = Math.min(
    safeDesiredPrice,
    sanitizeNumber(downPayment, { min: 0 })
  );
  const rawDownPayment = sanitizeNumber(downPayment, { min: 0 });
  const safeRate = sanitizeNumber(annualInterestRate, { min: 0, max: 60 });
  const safeYears = sanitizeNumber(tenureYears, { min: 1, max: 20, fallback: 1 });
  const safeMonths = Math.round(safeYears * 12);
  const safeBudgetPct = sanitizeNumber(maxEmiBudgetPercent, { min: 5, max: 60, fallback: 20 });

  if (Number(downPayment) > safeDesiredPrice && safeDesiredPrice > 0) {
    errors.downPayment = 'Down payment exceeds the desired vehicle price.';
  }

  const monthlySurplusBeforeNewEmi = safeIncome - safeExistingEmis - safeExpenses;

  const emiCalc = calculateEmi({
    vehiclePrice: safeDesiredPrice,
    downPayment: safeDownPayment,
    annualInterestRate: safeRate,
    tenureValue: safeYears,
    tenureUnit: 'years',
  });

  const estimatedLoanAmount = emiCalc.principal;
  const estimatedEmi = emiCalc.monthlyEmi;
  const totalMonthlyCommitment = safeExistingEmis + estimatedEmi;
  const remainingMonthlyBalance =
    safeIncome - totalMonthlyCommitment - safeExpenses;

  const emiToIncomeRatio =
    safeIncome > 0 ? (totalMonthlyCommitment / safeIncome) * 100 : 0;
  const newVehicleEmiRatio =
    safeIncome > 0 ? (estimatedEmi / safeIncome) * 100 : 0;

  // Target monthly budget for the new vehicle EMI based on user-configured % of income
  const configuredMonthlyEmiCap =
    safeIncome > 0 ? (safeIncome * safeBudgetPct) / 100 : 0;

  // Effective affordable monthly EMI cannot exceed available surplus if surplus is lower
  const effectiveMaxMonthlyEmi = Math.max(
    0,
    Math.min(configuredMonthlyEmiCap, Math.max(0, monthlySurplusBeforeNewEmi))
  );

  // Reverse EMI formula to find max loan principal supported by configuredMonthlyEmiCap
  let maxLoanFromBudget = 0;
  if (configuredMonthlyEmiCap > 0) {
    if (safeRate === 0) {
      maxLoanFromBudget = configuredMonthlyEmiCap * safeMonths;
    } else {
      const r = safeRate / 12 / 100;
      const factor = Math.pow(1 + r, safeMonths);
      maxLoanFromBudget =
        (configuredMonthlyEmiCap * (factor - 1)) / (r * factor);
    }
  }

  const estimatedAffordableVehiclePrice =
    safeIncome > 0 ? rawDownPayment + maxLoanFromBudget : rawDownPayment;

  let affordabilityStatus = 'comfortable';
  let affordabilityLabel = 'Within Configured Budget';

  if (safeIncome <= 0 && estimatedEmi > 0) {
    affordabilityStatus = 'over-budget';
    affordabilityLabel = 'Insufficient Income Entered';
  } else if (remainingMonthlyBalance < 0) {
    affordabilityStatus = 'over-budget';
    affordabilityLabel = 'Exceeds Monthly Cashflow Surplus';
  } else if (newVehicleEmiRatio > safeBudgetPct) {
    affordabilityStatus = 'stretch';
    affordabilityLabel = `Above ${safeBudgetPct}% EMI Target`;
  } else if (estimatedEmi === 0) {
    affordabilityStatus = 'comfortable';
    affordabilityLabel = 'Zero Loan / Cash Plan';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    monthlyIncome: safeIncome,
    existingEmis: safeExistingEmis,
    monthlyExpenses: safeExpenses,
    monthlySurplusBeforeNewEmi,
    desiredVehiclePrice: safeDesiredPrice,
    downPayment: rawDownPayment,
    estimatedLoanAmount,
    estimatedEmi,
    totalMonthlyCommitment,
    remainingMonthlyBalance,
    emiToIncomeRatio,
    newVehicleEmiRatio,
    maxEmiBudgetPercent: safeBudgetPct,
    configuredMonthlyEmiCap,
    effectiveMaxMonthlyEmi,
    maxLoanFromBudget,
    estimatedAffordableVehiclePrice,
    affordabilityStatus,
    affordabilityLabel,
  };
}
