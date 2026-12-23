"use client";

import { useMemo } from "react";
import {
  currencySymbol,
  formatCurrency,
  formatNumber,
  formatPercent,
  formatUnitPrice,
} from "@/lib/formatting/format";
import { useNumberLocale } from "@/lib/i18n/client";
import { usePreferences } from "@/lib/storage/preferences";

/** Formatting helpers bound to the page language and selected currency. */
export function useFormatters() {
  const { currency } = usePreferences();
  const locale = useNumberLocale();
  return useMemo(
    () => ({
      currency,
      locale,
      symbol: currencySymbol(currency, locale),
      money: (n: number) => formatCurrency(n, currency, locale),
      unitPrice: (n: number) => formatUnitPrice(n, currency, locale),
      /** An Excel row with an amount in the selected currency. */
      moneyRow: (label: string, value: number, per = "") => ({
        label,
        value,
        unit: `${currencySymbol(currency, locale)}${per}`,
        money: true,
      }),
      num: (n: number, digits = 2) => formatNumber(n, digits, locale),
      pct: (fraction: number, digits = 1) => formatPercent(fraction, digits, locale),
    }),
    [currency, locale],
  );
}

export type Formatters = ReturnType<typeof useFormatters>;
