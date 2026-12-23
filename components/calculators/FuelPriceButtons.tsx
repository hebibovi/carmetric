"use client";

import { AZN_FUEL_PRICES } from "@/lib/constants/fuel-prices";
import { useT } from "@/lib/i18n/client";

export type FuelGrade = (typeof AZN_FUEL_PRICES.items)[number];

/** The grade whose price is in the field. Rounding a per-gallon price can shift it slightly. */
export function gradeForPrice(pricePerLitre: number | undefined): FuelGrade | undefined {
  if (pricePerLitre === undefined) return undefined;
  return AZN_FUEL_PRICES.items.find((g) => Math.abs(g.pricePerLitre - pricePerLitre) < 0.003);
}

/** AI-92 / AI-95 / diesel buttons that fill in the price. Only meaningful in manat. */
export function FuelPriceButtons({
  pricePerLitre,
  onPick,
}: {
  /** Price now in the field, to mark the matching button. */
  pricePerLitre: number | undefined;
  onPick: (pricePerLitre: number) => void;
}) {
  const t = useT();
  const active = gradeForPrice(pricePerLitre);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={t("Fuel type")}>
        {AZN_FUEL_PRICES.items.map((g) => (
          <button
            key={g.id}
            type="button"
            aria-pressed={g === active}
            onClick={() => onPick(g.pricePerLitre)}
            className="h-10 rounded-[var(--radius-control)] border border-control px-1 text-[0.95rem] whitespace-nowrap text-ink hover:border-focus aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:text-on-accent"
          >
            {t(g.label)}
          </button>
        ))}
      </div>
      {active && (
        <p className="text-sm text-muted">
          {t(active.approximate ? "Approximate price, {year}" : "Price in Azerbaijan, {year}", {
            year: AZN_FUEL_PRICES.asOf,
          })}
        </p>
      )}
    </div>
  );
}
