import { sanitizeNumber } from './currencyFormatter.js';
import { calculateEmi } from './emiCalculator.js';

/**
 * Pure Total Cost of Ownership (TCO) Calculator.
 * Carefully avoids double-counting loan principal when financing is enabled.
 */
export function calculateOwnershipCost({
  vehicleType = 'car',
  purchasePrice = 0,
  isFinanced = false,
  downPayment = 0,
  annualInterestRate = 9,
  loanTenureYears = 5,
  annualDistanceKm = 12000,
  mileage = 16,
  fuelPrice = 100,
  annualInsurance = 25000,
  annualMaintenance = 10000,
  annualServicing = 8000,
  annualMisc = 6000,
  ownershipYears = 5,
  estimatedResaleValue = 0,
}) {
  const errors = {};

  const checkNonNeg = (raw, key, label) => {
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0) {
      errors[key] = `${label} cannot be negative.`;
    }
  };

  checkNonNeg(purchasePrice, 'purchasePrice', 'Purchase price');
  checkNonNeg(downPayment, 'downPayment', 'Down payment');
  checkNonNeg(annualInterestRate, 'annualInterestRate', 'Interest rate');
  checkNonNeg(annualDistanceKm, 'annualDistanceKm', 'Annual distance');
  checkNonNeg(fuelPrice, 'fuelPrice', 'Fuel price');
  checkNonNeg(annualInsurance, 'annualInsurance', 'Annual insurance');
  checkNonNeg(annualMaintenance, 'annualMaintenance', 'Annual maintenance');
  checkNonNeg(annualServicing, 'annualServicing', 'Annual servicing');
  checkNonNeg(annualMisc, 'annualMisc', 'Miscellaneous expenses');
  checkNonNeg(estimatedResaleValue, 'estimatedResaleValue', 'Estimated resale value');

  const safePurchasePrice = sanitizeNumber(purchasePrice, { min: 0 });
  const safeDownPayment = Math.min(
    safePurchasePrice,
    sanitizeNumber(downPayment, { min: 0 })
  );
  if (Number(downPayment) > safePurchasePrice) {
    errors.downPayment = 'Down payment cannot exceed purchase price.';
  }

  const rawMileage = Number(mileage);
  if (!Number.isFinite(rawMileage) || rawMileage <= 0) {
    errors.mileage = 'Mileage / efficiency must be greater than zero.';
  }
  const safeMileage = rawMileage > 0 ? rawMileage : 0;

  const rawYears = Number(ownershipYears);
  if (!Number.isFinite(rawYears) || rawYears < 1) {
    errors.ownershipYears = 'Ownership period must be at least 1 year.';
  }
  const safeYears = sanitizeNumber(ownershipYears, { min: 1, max: 25, fallback: 1 });

  let totalLoanInterest = 0;
  let monthlyEmi = 0;
  if (isFinanced) {
    const emiResult = calculateEmi({
      vehicleType,
      vehiclePrice: safePurchasePrice,
      downPayment: safeDownPayment,
      annualInterestRate,
      tenureValue: loanTenureYears,
      tenureUnit: 'years',
    });
    totalLoanInterest = emiResult.totalInterest;
    monthlyEmi = emiResult.monthlyEmi;
    if (!emiResult.isValid && emiResult.errors.tenureValue) {
      errors.loanTenureYears = emiResult.errors.tenureValue;
    }
  }

  const safeAnnualDistance = sanitizeNumber(annualDistanceKm, { min: 0 });
  const safeFuelPrice = sanitizeNumber(fuelPrice, { min: 0 });
  const safeInsurance = sanitizeNumber(annualInsurance, { min: 0 });
  const safeMaintenance = sanitizeNumber(annualMaintenance, { min: 0 });
  const safeServicing = sanitizeNumber(annualServicing, { min: 0 });
  const safeMisc = sanitizeNumber(annualMisc, { min: 0 });
  const safeResale = sanitizeNumber(estimatedResaleValue, { min: 0 });

  const annualFuelCost =
    safeMileage > 0 ? (safeAnnualDistance / safeMileage) * safeFuelPrice : 0;

  const totalFuelCost = annualFuelCost * safeYears;
  const totalInsuranceCost = safeInsurance * safeYears;
  const totalMaintenanceAndServicing = (safeMaintenance + safeServicing) * safeYears;
  const totalMiscCost = safeMisc * safeYears;

  // Net Ownership Cost avoids double-counting loan principal (already in purchasePrice)
  const grossOwnershipCost =
    safePurchasePrice +
    totalLoanInterest +
    totalFuelCost +
    totalInsuranceCost +
    totalMaintenanceAndServicing +
    totalMiscCost;

  const netOwnershipCost = grossOwnershipCost - safeResale;
  const averageMonthlyCost = netOwnershipCost / (safeYears * 12);
  const totalDistanceKm = safeAnnualDistance * safeYears;
  const costPerKm = totalDistanceKm > 0 ? netOwnershipCost / totalDistanceKm : 0;

  const categories = [
    {
      id: 'depreciation',
      label: 'Net Vehicle Depreciation (Purchase - Resale)',
      amount: safePurchasePrice - safeResale,
      color: '#2563eb',
    },
    ...(isFinanced
      ? [
          {
            id: 'loan-interest',
            label: 'Total Loan Interest',
            amount: totalLoanInterest,
            color: '#7c3aed',
          },
        ]
      : []),
    {
      id: 'fuel',
      label: `Fuel (${safeYears} yrs)`,
      amount: totalFuelCost,
      color: '#38bdf8',
    },
    {
      id: 'insurance',
      label: `Insurance (${safeYears} yrs)`,
      amount: totalInsuranceCost,
      color: '#10b981',
    },
    {
      id: 'maintenance',
      label: `Maintenance & Servicing (${safeYears} yrs)`,
      amount: totalMaintenanceAndServicing,
      color: '#a78bfa',
    },
    {
      id: 'misc',
      label: `Miscellaneous (${safeYears} yrs)`,
      amount: totalMiscCost,
      color: '#64748b',
    },
  ];

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    vehicleType,
    isFinanced,
    purchasePrice: safePurchasePrice,
    totalLoanInterest,
    monthlyEmi,
    totalFuelCost,
    totalInsuranceCost,
    totalMaintenanceAndServicing,
    totalMiscCost,
    estimatedResaleValue: safeResale,
    grossOwnershipCost,
    netOwnershipCost,
    averageMonthlyCost,
    totalDistanceKm,
    costPerKm,
    ownershipYears: safeYears,
    categories,
  };
}
