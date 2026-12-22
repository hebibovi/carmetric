import type { MsgKey } from "@/lib/i18n/translate";

export interface CurrencyOption {
  code: string;
  name: MsgKey;
}

/** Suggested ISO 4217 currencies. Extend this list freely. */
export const CURRENCIES: readonly CurrencyOption[] = [
  { code: "USD", name: "US dollar" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "British pound" },
  { code: "CAD", name: "Canadian dollar" },
  { code: "AUD", name: "Australian dollar" },
  { code: "NZD", name: "New Zealand dollar" },
  { code: "AED", name: "UAE dirham" },
  { code: "JPY", name: "Japanese yen" },
  { code: "CHF", name: "Swiss franc" },
  { code: "AZN", name: "Azerbaijani manat" },
  { code: "TRY", name: "Turkish lira" },
  { code: "INR", name: "Indian rupee" },
  { code: "SEK", name: "Swedish krona" },
  { code: "NOK", name: "Norwegian krone" },
  { code: "DKK", name: "Danish krone" },
  { code: "PLN", name: "Polish złoty" },
  { code: "ZAR", name: "South African rand" },
  { code: "SGD", name: "Singapore dollar" },
  { code: "MXN", name: "Mexican peso" },
  { code: "BRL", name: "Brazilian real" },
];

export const DEFAULT_CURRENCY = "USD";

const REGION_CURRENCY: Record<string, string> = {
  US: "USD",
  GB: "GBP",
  CA: "CAD",
  AU: "AUD",
  NZ: "NZD",
  AE: "AED",
  JP: "JPY",
  CH: "CHF",
  AZ: "AZN",
  TR: "TRY",
  IN: "INR",
  SE: "SEK",
  NO: "NOK",
  DK: "DKK",
  PL: "PLN",
  ZA: "ZAR",
  SG: "SGD",
  MX: "MXN",
  BR: "BRL",
};

const EURO_REGIONS = new Set([
  "AT",
  "BE",
  "CY",
  "DE",
  "EE",
  "ES",
  "FI",
  "FR",
  "GR",
  "HR",
  "IE",
  "IT",
  "LT",
  "LU",
  "LV",
  "MT",
  "NL",
  "PT",
  "SI",
  "SK",
]);

/** Region code from a BCP 47 locale, e.g. "en-GB" → "GB". */
export function regionOf(locale: string): string | undefined {
  try {
    return new Intl.Locale(locale).maximize().region;
  } catch {
    return undefined;
  }
}

/** Suggestion only — the user can always change it. Never uses IP or geolocation. */
export function suggestCurrency(locale: string): string {
  const region = regionOf(locale);
  if (!region) return DEFAULT_CURRENCY;
  if (EURO_REGIONS.has(region)) return "EUR";
  return REGION_CURRENCY[region] ?? DEFAULT_CURRENCY;
}

export function isSupportedCurrency(code: string): boolean {
  return CURRENCIES.some((c) => c.code === code);
}
