/**
 * Pump prices in Azerbaijan, offered as one-tap suggestions when the currency is AZN.
 * AI-92 and diesel are set by the Tariff Council (decision no. 12, 30 December 2025);
 * AI-95 is set by the retailers and varies. Update `asOf` together with the prices.
 */
export const AZN_FUEL_PRICES = {
  asOf: "2026",
  items: [
    { id: "ai92", label: "AI-92", pricePerLitre: 1.15, approximate: false },
    { id: "ai95", label: "AI-95", pricePerLitre: 1.6, approximate: true },
    { id: "diesel", label: "Diesel", pricePerLitre: 1.1, approximate: false },
  ],
} as const;
