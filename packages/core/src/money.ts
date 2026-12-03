/**
 * Money is always an integer number of minor units (cents for USD, whole dong
 * for VND). Only display code divides; sums and comparisons stay integer.
 */
const digitsCache = new Map<string, number>();

export function isValidCurrency(code: string): boolean {
  return /^[A-Z]{3}$/.test(code) && Intl.supportedValuesOf("currency").includes(code);
}

/** Number of minor-unit digits for a currency (USD 2, JPY 0, VND 0). */
export function currencyDigits(currency: string): number {
  let digits = digitsCache.get(currency);
  if (digits === undefined) {
    digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
    digitsCache.set(currency, digits);
  }
  return digits;
}

/**
 * Parses user input such as "1,234.50" into minor units.
 * Returns null for anything that is not a positive amount with at most the
 * currency's number of decimals.
 */
export function parseMoney(input: string, currency: string): number | null {
  const cleaned = input.trim().replace(/[\s,_']/g, "");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const [whole = "0", frac = ""] = cleaned.split(".");
  const digits = currencyDigits(currency);
  if (frac.length > digits) return null;
  const minor = BigInt(whole) * 10n ** BigInt(digits) + BigInt(frac.padEnd(digits, "0") || "0");
  if (minor <= 0n || minor > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(minor);
}

/** Minor units → plain decimal string for form inputs, e.g. 123450 USD → "1234.50". */
export function minorToDecimalString(minor: number, currency: string): string {
  const digits = currencyDigits(currency);
  if (digits === 0) return String(minor);
  const s = String(Math.abs(minor)).padStart(digits + 1, "0");
  return `${minor < 0 ? "-" : ""}${s.slice(0, -digits)}.${s.slice(-digits)}`;
}

export function toMajor(minor: number, currency: string): number {
  return minor / 10 ** currencyDigits(currency);
}

export function formatMoney(minor: number, currency: string, locale = "en-GB"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "code",
  }).format(toMajor(minor, currency));
}

export function sumByCurrency(entries: Iterable<{ amountMinor: number; currency: string }>): Map<string, number> {
  const totals = new Map<string, number>();
  for (const e of entries) totals.set(e.currency, (totals.get(e.currency) ?? 0) + e.amountMinor);
  return totals;
}
