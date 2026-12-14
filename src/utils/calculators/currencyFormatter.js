/**
 * INR currency and Indian numbering formatters for financial calculators.
 */

export function sanitizeNumber(value, { min = 0, max = Infinity, fallback = 0 } = {}) {
  const num = typeof value === 'string' && value.trim() === '' ? fallback : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function formatCurrencyINR(amount, maximumFractionDigits = 0) {
  if (!Number.isFinite(amount)) {
    return '₹0';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits,
  }).format(amount);
}

export function formatCompactINR(amount) {
  if (!Number.isFinite(amount)) {
    return '₹0';
  }
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 10_000_000) {
    return `${sign}₹${(abs / 10_000_000).toFixed(2)} Cr`;
  }
  if (abs >= 100_000) {
    return `${sign}₹${(abs / 100_000).toFixed(2)} Lakh`;
  }
  return formatCurrencyINR(amount, 0);
}

export function formatNumberIN(value, maximumFractionDigits = 1) {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits,
  }).format(value);
}
