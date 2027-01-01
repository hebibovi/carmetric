"use client";

import { useState } from "react";
import { type Option, SegmentedUnitControl } from "@/components/forms/fields";
import { useT } from "@/lib/i18n/client";

type Area = "all" | "near" | "baku";

const AREAS = [
  { value: "all", label: "Whole country" },
  { value: "baku", label: "Baku" },
  { value: "near", label: "Near me" },
] as const satisfies readonly Option<Area>[];

/** Centre and span in degrees. Without them the map looks for the visitor’s own position. */
const REGION: Record<Area, string> = {
  all: "latitude=40.3&longitude=47.7&spanLat=3&spanLng=5&",
  baku: "latitude=40.41&longitude=49.87&spanLat=0.2&spanLng=0.3&",
  near: "",
};

/** From PlugShare's map generator, whose terms the site's owner accepted. */
const mapUrl = (area: Area) =>
  `https://www.plugshare.com/widget2.html?${REGION[area]}plugs=1,2,3,4,5,6,42,13,7,8,9,10,11,12,14,15,16,17,20`;

/** Charging stations on PlugShare's map. Nothing is loaded from there until the visitor asks. */
export function ChargingMap() {
  const t = useT();
  const [area, setArea] = useState<Area>("all");
  const [shown, setShown] = useState(false);
  return (
    <section aria-labelledby="stations-heading" className="card print-hide mt-5 p-5 sm:p-7">
      <h2 id="stations-heading" className="text-[1.125rem] leading-tight font-bold text-ink">
        {t("Charging stations")}
      </h2>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <SegmentedUnitControl
          legend={t("Area on the map")}
          hideLegend
          value={area}
          options={t.options(AREAS)}
          onChange={setArea}
        />
        {!shown && (
          <button
            type="button"
            onClick={() => setShown(true)}
            className="h-11 rounded-[var(--radius-control)] bg-accent px-5 font-semibold text-on-accent"
          >
            {t("Show the map")}
          </button>
        )}
      </div>
      {shown && (
        <iframe
          key={area}
          src={mapUrl(area)}
          title={t("Map of charging stations")}
          allow="geolocation"
          className="mt-4 block h-[600px] max-h-[80vh] w-full rounded-[var(--radius-control)] border border-line bg-raised"
        />
      )}
      <p className="mt-3 text-sm text-muted">
        {t(
          shown
            ? "Map and stations: PlugShare. Check there that a station works before you set off."
            : "The map comes from PlugShare, which will see your IP address and may use cookies.",
        )}
      </p>
    </section>
  );
}
