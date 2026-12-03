const CURRENCY_PRECISION: Record<string, number> = {
  INR: 2,
  USD: 2,
  JPY: 0,
  KWD: 3,
};

export function formatMoney(
  minorUnits: number,
  currencyCode = 'INR',
  precision?: number,
): string {
  const code = (currencyCode || 'INR').toUpperCase();
  const dec = precision ?? CURRENCY_PRECISION[code] ?? 2;
  const divisor = 10 ** dec;
  const major = (Number.isFinite(minorUnits) ? minorUnits : 0) / divisor;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: dec,
      maximumFractionDigits: dec,
    }).format(major);
  } catch {
    return `${code} ${major.toFixed(dec)}`;
  }
}
