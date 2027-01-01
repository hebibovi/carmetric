"use client";

import { AZN_ELECTRICITY_PRICES } from "@/lib/constants/electricity-prices";
import { useT } from "@/lib/i18n/client";

const HOME_PRICES = AZN_ELECTRICITY_PRICES.filter((p) => p.id !== "station");
export const STATION_PRICE = AZN_ELECTRICITY_PRICES.find((p) => p.id === "station")!.pricePerKWh;

/** Home tariffs and a usual station price that fill in the field. Only meaningful in manat. */
export function ElectricityPriceButtons({
  pricePerKWh,
  homeOnly,
  onPick,
}: {
  /** Price now in the field, to mark the matching button. */
  pricePerKWh: number | undefined;
  /** The station price has a field of its own. */
  homeOnly: boolean;
  onPick: (pricePerKWh: number) => void;
}) {
  const t = useT();
  const prices = homeOnly ? HOME_PRICES : AZN_ELECTRICITY_PRICES;
  const active = prices.find((p) => p.pricePerKWh === pricePerKWh);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label={t("Where you charge")}>
        {prices.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={p === active}
            onClick={() => onPick(p.pricePerKWh)}
            className="chip h-9 px-1 text-[0.95rem] whitespace-nowrap last:odd:col-span-2"
          >
            {t(p.label)}
          </button>
        ))}
      </div>
      {active && <p className="px-1.5 text-sm text-muted">{t(active.note)}</p>}
    </div>
  );
}
