"use client";

import { useMemo } from "react";
import {
  currencySymbol,
  formatCurrency,
  formatNumber,
  formatPercent,
  formatUnitPrice,
} from "@/lib/formatting/format";
import { useLocale, usePreferences } from "@/lib/storage/preferences";

/** Formatting helpers bound to the user's locale and selected currency. */
export function useFormatters() {
  const { currency } = usePreferences();
  const locale = useLocale();
  return useMemo(
    () => ({
      currency,
      locale,
      symbol: currencySymbol(currency, locale),
      money: (n: number) => formatCurrency(n, currency, locale),
      unitPrice: (n: number) => formatUnitPrice(n, currency, locale),
      num: (n: number, digits = 2) => formatNumber(n, digits, locale),
      pct: (fraction: number, digits = 1) => formatPercent(fraction, digits, locale),
    }),
    [currency, locale],
  );
}

export type Formatters = ReturnType<typeof useFormatters>;
