/**
 * Format an amount in Indian Rupees (INR) using Indian numbering conventions.
 * Converts large values into Lakh / Crore shorthand when compact mode is enabled.
 *
 * @param {number} amount
 * @param {{ compact?: boolean }} [options]
 * @returns {string}
 */
export function formatINR(amount, { compact = true } = {}) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) {
    return '—';
  }

  if (compact) {
    if (amount >= 10_000_000) {
      return `₹${(amount / 10_000_000).toFixed(2)} Cr`;
    }
    if (amount >= 100_000) {
      return `₹${(amount / 100_000).toFixed(2)} Lakh`;
    }
  }

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
