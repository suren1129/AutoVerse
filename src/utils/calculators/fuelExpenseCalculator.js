import { sanitizeNumber } from './currencyFormatter.js';

/**
 * Pure Fuel Expense Calculator for Petrol, Diesel, and CNG cars & motorcycles.
 */
export function calculateFuelExpense({
  vehicleType = 'car',
  fuelType = 'Petrol',
  distancePerDay = 0,
  mileage = 0,
  fuelPrice = 0,
  drivingDaysPerMonth = 26,
}) {
  const errors = {};

  const rawDistance = Number(distancePerDay);
  if (!Number.isFinite(rawDistance) || rawDistance < 0) {
    errors.distancePerDay = 'Daily distance cannot be negative.';
  }

  const rawMileage = Number(mileage);
  if (!Number.isFinite(rawMileage) || rawMileage <= 0) {
    errors.mileage = 'Mileage must be greater than zero.';
  }

  const rawFuelPrice = Number(fuelPrice);
  if (!Number.isFinite(rawFuelPrice) || rawFuelPrice < 0) {
    errors.fuelPrice = 'Fuel price cannot be negative.';
  }

  const rawDays = Number(drivingDaysPerMonth);
  if (!Number.isFinite(rawDays) || rawDays < 0 || rawDays > 31) {
    errors.drivingDaysPerMonth = 'Driving days per month must be between 0 and 31.';
  }

  const safeDistance = sanitizeNumber(distancePerDay, { min: 0 });
  const safeMileage = Number.isFinite(rawMileage) && rawMileage > 0 ? rawMileage : 0;
  const safeFuelPrice = sanitizeNumber(fuelPrice, { min: 0 });
  const safeDays = sanitizeNumber(drivingDaysPerMonth, { min: 0, max: 31 });

  const hasValidMileage = safeMileage > 0;
  const dailyConsumption = hasValidMileage ? safeDistance / safeMileage : 0;
  const dailyCost = dailyConsumption * safeFuelPrice;
  const monthlyDistance = safeDistance * safeDays;
  const monthlyConsumption = dailyConsumption * safeDays;
  const monthlyCost = dailyCost * safeDays;
  const annualDistance = monthlyDistance * 12;
  const annualConsumption = monthlyConsumption * 12;
  const annualCost = monthlyCost * 12;
  const costPerKm = hasValidMileage ? safeFuelPrice / safeMileage : 0;

  const unitLabel = fuelType === 'CNG' ? 'kg' : 'L';

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    vehicleType,
    fuelType,
    unitLabel,
    distancePerDay: safeDistance,
    mileage: safeMileage,
    fuelPrice: safeFuelPrice,
    drivingDaysPerMonth: safeDays,
    dailyConsumption,
    dailyCost,
    monthlyDistance,
    monthlyConsumption,
    monthlyCost,
    annualDistance,
    annualConsumption,
    annualCost,
    costPerKm,
  };
}
