import { sanitizeNumber } from './currencyFormatter.js';

/**
 * Pure reducing-balance Vehicle EMI calculator.
 * Handles zero-interest loans, 100% down payment, and invalid inputs without NaN/Infinity.
 */
export function calculateEmi({
  vehicleType = 'car',
  vehiclePrice = 0,
  downPayment = 0,
  loanAmountOverride = null,
  annualInterestRate = 0,
  tenureValue = 5,
  tenureUnit = 'years',
}) {
  const errors = {};

  const safePrice = sanitizeNumber(vehiclePrice, { min: 0, fallback: 0 });
  const rawDownPayment = Number(downPayment);
  if (!Number.isFinite(rawDownPayment) || rawDownPayment < 0) {
    errors.downPayment = 'Down payment cannot be negative.';
  } else if (rawDownPayment > safePrice) {
    errors.downPayment = 'Down payment cannot exceed the vehicle price.';
  }

  const safeDownPayment = Math.min(
    safePrice,
    sanitizeNumber(downPayment, { min: 0, fallback: 0 })
  );

  let principal = Math.max(0, safePrice - safeDownPayment);
  let effectiveDownPayment = safeDownPayment;

  if (loanAmountOverride !== null && loanAmountOverride !== '' && loanAmountOverride !== undefined) {
    const rawLoan = Number(loanAmountOverride);
    if (!Number.isFinite(rawLoan) || rawLoan < 0) {
      errors.loanAmount = 'Loan amount cannot be negative.';
    } else if (rawLoan > safePrice) {
      errors.loanAmount = 'Loan amount cannot exceed the vehicle price.';
    }
    principal = Math.min(safePrice, sanitizeNumber(loanAmountOverride, { min: 0, fallback: 0 }));
    effectiveDownPayment = Math.max(0, safePrice - principal);
  }

  const rawRate = Number(annualInterestRate);
  if (!Number.isFinite(rawRate) || rawRate < 0) {
    errors.annualInterestRate = 'Interest rate cannot be negative.';
  } else if (rawRate > 40) {
    errors.annualInterestRate = 'Interest rate looks unusually high (above 40% p.a.).';
  }
  const safeRate = sanitizeNumber(annualInterestRate, { min: 0, max: 60, fallback: 0 });

  const rawTenure = Number(tenureValue);
  const totalMonths =
    tenureUnit === 'years'
      ? Math.round(sanitizeNumber(tenureValue, { min: 0, max: 30, fallback: 0 }) * 12)
      : Math.round(sanitizeNumber(tenureValue, { min: 0, max: 360, fallback: 0 }));

  if (!Number.isFinite(rawTenure) || totalMonths < 1) {
    errors.tenureValue = 'Loan tenure must be at least 1 month.';
  }

  const safeMonths = Math.max(1, totalMonths);

  let monthlyEmi = 0;
  let totalPayable = 0;
  let totalInterest = 0;

  if (principal > 0) {
    if (safeRate === 0) {
      monthlyEmi = principal / safeMonths;
      totalPayable = principal;
      totalInterest = 0;
    } else {
      const monthlyRate = safeRate / 12 / 100;
      const growthFactor = Math.pow(1 + monthlyRate, safeMonths);
      monthlyEmi = (principal * monthlyRate * growthFactor) / (growthFactor - 1);
      totalPayable = monthlyEmi * safeMonths;
      totalInterest = Math.max(0, totalPayable - principal);
    }
  }

  const downPaymentPercent =
    safePrice > 0 ? (effectiveDownPayment / safePrice) * 100 : 0;

  const principalPercent =
    totalPayable > 0 ? (principal / totalPayable) * 100 : principal > 0 ? 100 : 0;
  const interestPercent =
    totalPayable > 0 ? (totalInterest / totalPayable) * 100 : 0;

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    vehicleType,
    vehiclePrice: safePrice,
    downPayment: effectiveDownPayment,
    downPaymentPercent,
    principal,
    annualInterestRate: safeRate,
    totalMonths: safeMonths,
    monthlyEmi,
    totalInterest,
    totalPayable,
    totalAcquisitionCost: effectiveDownPayment + totalPayable,
    principalPercent,
    interestPercent,
  };
}
