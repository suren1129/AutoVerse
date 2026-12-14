import { sanitizeNumber } from './currencyFormatter.js';

/**
 * Pure Indian On-Road Price Estimator.
 * Supports manual registration/road tax or an explicit user-adjustable percentage estimate.
 */
export function calculateOnRoadPrice({
  vehicleType = 'car',
  exShowroomPrice = 0,
  registrationMode = 'manual',
  registrationAmount = 0,
  registrationPercent = 10,
  insuranceAmount = 0,
  additionalCharges = 0,
  accessoriesAmount = 0,
  otherCharges = 0,
}) {
  const errors = {};

  const checkNonNegative = (raw, key, label) => {
    const num = Number(raw);
    if (raw !== '' && raw !== null && raw !== undefined && (!Number.isFinite(num) || num < 0)) {
      errors[key] = `${label} cannot be negative.`;
    }
  };

  checkNonNegative(exShowroomPrice, 'exShowroomPrice', 'Ex-showroom price');
  checkNonNegative(registrationAmount, 'registrationAmount', 'Registration / road tax');
  checkNonNegative(registrationPercent, 'registrationPercent', 'Registration percentage');
  checkNonNegative(insuranceAmount, 'insuranceAmount', 'Insurance');
  checkNonNegative(additionalCharges, 'additionalCharges', 'Additional charges');
  checkNonNegative(accessoriesAmount, 'accessoriesAmount', 'Accessories');
  checkNonNegative(otherCharges, 'otherCharges', 'Other charges');

  const safeExShowroom = sanitizeNumber(exShowroomPrice, { min: 0 });
  const safeRegPct = sanitizeNumber(registrationPercent, { min: 0, max: 50 });
  const safeRegAmount =
    registrationMode === 'percent'
      ? (safeExShowroom * safeRegPct) / 100
      : sanitizeNumber(registrationAmount, { min: 0 });
  const safeInsurance = sanitizeNumber(insuranceAmount, { min: 0 });
  const safeAdditional = sanitizeNumber(additionalCharges, { min: 0 });
  const safeAccessories = sanitizeNumber(accessoriesAmount, { min: 0 });
  const safeOther = sanitizeNumber(otherCharges, { min: 0 });

  const totalOnRoadPrice =
    safeExShowroom +
    safeRegAmount +
    safeInsurance +
    safeAdditional +
    safeAccessories +
    safeOther;

  const pct = (val) => (totalOnRoadPrice > 0 ? (val / totalOnRoadPrice) * 100 : 0);

  const breakdown = [
    {
      id: 'ex-showroom',
      label: 'Ex-Showroom Price',
      amount: safeExShowroom,
      percent: pct(safeExShowroom),
      color: '#2563eb',
    },
    {
      id: 'registration',
      label:
        registrationMode === 'percent'
          ? `Registration / Road Tax (${safeRegPct}% est.)`
          : 'Registration / Road Tax',
      amount: safeRegAmount,
      percent: pct(safeRegAmount),
      color: '#7c3aed',
    },
    {
      id: 'insurance',
      label: 'Insurance',
      amount: safeInsurance,
      percent: pct(safeInsurance),
      color: '#38bdf8',
    },
    {
      id: 'additional',
      label: 'Additional Statutory / Extended Charges',
      amount: safeAdditional,
      percent: pct(safeAdditional),
      color: '#10b981',
    },
    {
      id: 'accessories',
      label: 'Accessories',
      amount: safeAccessories,
      percent: pct(safeAccessories),
      color: '#a78bfa',
    },
    {
      id: 'other',
      label: 'Handling / Other Charges',
      amount: safeOther,
      percent: pct(safeOther),
      color: '#64748b',
    },
  ];

  const nonExShowroomOverhead = Math.max(0, totalOnRoadPrice - safeExShowroom);

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    vehicleType,
    exShowroomPrice: safeExShowroom,
    registrationAmount: safeRegAmount,
    insuranceAmount: safeInsurance,
    additionalCharges: safeAdditional,
    accessoriesAmount: safeAccessories,
    otherCharges: safeOther,
    nonExShowroomOverhead,
    overheadPercentOfExShowroom:
      safeExShowroom > 0 ? (nonExShowroomOverhead / safeExShowroom) * 100 : 0,
    totalOnRoadPrice,
    breakdown,
  };
}
