/**
 * Centralised display formatting. Values are always formatted from unrounded numbers;
 * formatted strings are for display only and must never be fed back into calculations.
 */

const cache = new Map<string, Intl.NumberFormat>();

/**
 * Chromium claims to support "az" but has no number data for it and prints 1,234.5.
 * German uses the same pattern as Azerbaijani (1.234,5) and is available everywhere.
 */
const isAzerbaijani = (locale: string) => /^az\b/i.test(locale);

function formatter(requested: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const locale = isAzerbaijani(requested) ? "de" : requested;
  const key = `${locale}|${JSON.stringify(options)}`;
  let fmt = cache.get(key);
  if (!fmt) {
    try {
      fmt = new Intl.NumberFormat(locale, options);
    } catch {
      fmt = new Intl.NumberFormat("en-US", options);
    }
    cache.set(key, fmt);
  }
  return fmt;
}

/** Normalises -0 so it never renders as "-0.00". */
function clean(value: number): number {
  return Object.is(value, -0) ? 0 : value;
}

export function formatCurrency(amount: number, currency: string, locale = "en-US"): string {
  if (!Number.isFinite(amount)) return "—";
  return formatter(locale, { style: "currency", currency }).format(clean(amount));
}

/** Currency with extra precision for small unit prices (e.g. per kWh or per km). */
export function formatUnitPrice(amount: number, currency: string, locale = "en-US"): string {
  if (!Number.isFinite(amount)) return "—";
  const base = formatter(locale, { style: "currency", currency });
  const digits = base.resolvedOptions().maximumFractionDigits ?? 2;
  return formatter(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: Math.max(digits, Math.min(digits + 2, 4)),
  }).format(clean(amount));
}

export function formatNumber(
  value: number,
  maxFractionDigits = 2,
  locale = "en-US",
  minFractionDigits = 0,
): string {
  if (!Number.isFinite(value)) return "—";
  return formatter(locale, {
    maximumFractionDigits: maxFractionDigits,
    minimumFractionDigits: Math.min(minFractionDigits, maxFractionDigits),
  }).format(clean(value));
}

export function formatPercent(fraction: number, maxFractionDigits = 1, locale = "en-US"): string {
  if (!Number.isFinite(fraction)) return "—";
  const text = formatter(locale, {
    style: "percent",
    maximumFractionDigits: maxFractionDigits,
  }).format(clean(fraction));
  // Azerbaijani writes the sign without a space, unlike German.
  return isAzerbaijani(locale) ? text.replace(/\s/g, "") : text;
}

/** Symbol (or code) for a currency, e.g. "$", "€", "AZN". */
export function currencySymbol(currency: string, locale = "en-US"): string {
  const part = formatter(locale, { style: "currency", currency, currencyDisplay: "narrowSymbol" })
    .formatToParts(0)
    .find((p) => p.type === "currency");
  return part?.value ?? currency;
}

/**
 * Plain number to put back into an input after a unit conversion: rounded to a
 * sensible number of decimals, no grouping separators (so it re-parses strictly).
 */
export function toInputString(value: number, maxDecimals = 4): string {
  if (!Number.isFinite(value)) return "";
  const rounded = Number(value.toFixed(maxDecimals));
  return String(clean(rounded));
}
