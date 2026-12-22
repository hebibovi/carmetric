"use client";

import { LocaleLink, useT } from "@/lib/i18n/client";
import type { MsgKey } from "@/lib/i18n/translate";
import { useMemo, useState } from "react";
import { calculateVehicleTrip, type VehicleTripField } from "@/lib/calculations/vehicle";
import {
  fromLitres,
  fromLPer100Km,
  fromPricePerLitre,
  toPricePerLitre,
  UNIT_LABELS,
  unitDefaultsFor,
} from "@/lib/conversions/units";
import { AZN_FUEL_PRICES } from "@/lib/constants/fuel-prices";
import { formatNumber } from "@/lib/formatting/format";
import { type DrivingMix, type Vehicle, vehicleName } from "@/lib/vehicles/catalog";
import {
  InlineUnitSelect,
  NumberField,
  SegmentedUnitControl,
  UnitText,
} from "@/components/forms/fields";
import { StatGrid } from "@/components/results/results";
import { fieldMessages, useCalculatorForm } from "./useCalculatorForm";
import { useFormatters } from "./useFormatters";
import { DISTANCE_OPTIONS, PRICE_VOLUME_OPTIONS, VOLUME_SHORT } from "./shared";
import { VehiclePicker } from "./VehiclePicker";

const FIELDS = ["distance", "fuelPrice", "electricityPrice"] as const;
const unitsForSystem = (system: "metric" | "us") => {
  const d = unitDefaultsFor(system);
  return { distance: d.distance, priceVolume: d.volume };
};
const BINDINGS = {
  distance: { dimension: "distance", fields: ["distance"] },
  priceVolume: { dimension: "pricePerVolume", fields: ["fuelPrice"] },
} as const;
const MIX_OPTIONS: { value: DrivingMix; label: MsgKey }[] = [
  { value: "combined", label: "Mixed" },
  { value: "city", label: "City" },
  { value: "highway", label: "Highway" },
];

/** Home page estimate: distance + car model → fuel or electricity used, and its cost. */
export function CarEstimate() {
  const form = useCalculatorForm({
    fields: FIELDS,
    initialUnits: unitsForSystem("metric"),
    bindings: BINDINGS,
    unitsForSystem,
  });
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [mix, setMix] = useState<DrivingMix>("combined");
  const f = useFormatters();
  const t = useT();
  const { numbers, units } = form;
  const electric = vehicle?.fuel === "electric";
  const priceField = electric ? "electricityPrice" : "fuelPrice";
  const price = numbers[priceField];
  const vol = units.priceVolume;

  const outcome = useMemo(
    () =>
      calculateVehicleTrip({
        vehicle,
        mix,
        distance: numbers.distance,
        distanceUnit: units.distance,
        energyPrice:
          price === undefined ? undefined : electric ? price : toPricePerLitre(price, vol),
      }),
    [vehicle, mix, numbers.distance, units.distance, price, electric, vol],
  );
  const { errors } = fieldMessages<VehicleTripField, unknown>(form, outcome, t);
  const priceIssue = outcome.ok ? undefined : outcome.errors.find((e) => e.field === "energyPrice");
  const priceError = form.parseErrors[priceField] ?? (priceIssue && t(priceIssue.text));
  const r =
    outcome.ok && !form.parseErrors.distance && !form.parseErrors[priceField]
      ? outcome.result
      : null;

  const used = r
    ? r.electric
      ? `${f.num(r.energyUsed, 1)} ${t("kWh")}`
      : `${f.num(fromLitres(r.energyUsed, vol), 1)} ${t(VOLUME_SHORT[vol])}`
    : "";
  const consumptionUnit = unitDefaultsFor(units.distance === "mi" ? "us" : "metric").consumption;

  return (
    <section
      aria-labelledby="estimate-heading"
      className="rounded-[var(--radius-card)] border border-line-strong bg-raised p-5 sm:p-6"
    >
      <h2 id="estimate-heading" className="font-display text-[1.5rem] leading-tight font-semibold">
        {t("How much will your car use?")}
      </h2>
      <form className="mt-4 flex flex-col gap-4" onSubmit={(e) => e.preventDefault()} noValidate>
        <NumberField
          label={t("Distance")}
          required
          value={form.values.distance}
          onChange={(v) => form.setValue("distance", v)}
          onBlur={() => form.touch("distance")}
          error={errors.distance}
          suffix={
            <InlineUnitSelect
              label={t("Distance unit")}
              value={units.distance}
              options={t.options(DISTANCE_OPTIONS)}
              onChange={(u) => form.setUnit("distance", u)}
            />
          }
        />
        <VehiclePicker onSelect={setVehicle} />
        <SegmentedUnitControl
          legend={t("Driving")}
          value={mix}
          options={t.options(MIX_OPTIONS)}
          onChange={setMix}
        />
        {electric ? (
          <NumberField
            label={t("Electricity price")}
            optionalLabel={t("for the cost")}
            prefix={f.symbol}
            value={form.values.electricityPrice}
            onChange={(v) => form.setValue("electricityPrice", v)}
            error={priceError}
            suffix={<UnitText>{t("per kWh")}</UnitText>}
          />
        ) : (
          <NumberField
            label={t("Fuel price")}
            optionalLabel={t("for the cost")}
            prefix={f.symbol}
            value={form.values.fuelPrice}
            onChange={(v) => form.setValue("fuelPrice", v)}
            error={priceError}
            suffix={
              <InlineUnitSelect
                label={t("Fuel price unit")}
                value={vol}
                options={t.options(PRICE_VOLUME_OPTIONS)}
                onChange={(u) => form.setUnit("priceVolume", u)}
              />
            }
          />
        )}
        {f.currency === "AZN" && !electric && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <span>{t("Azerbaijan, {year}:", { year: AZN_FUEL_PRICES.asOf })}</span>
            {AZN_FUEL_PRICES.items.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => form.fill("fuelPrice", fromPricePerLitre(p.pricePerLitre, vol))}
                className="min-h-9 rounded-full border border-line-strong px-3 text-ink hover:border-accent"
              >
                {t(p.label)} {formatNumber(p.pricePerLitre, 2, f.locale, 2)}
              </button>
            ))}
          </div>
        )}
      </form>
      <div className="mt-5 border-t border-line pt-4" aria-live="polite" aria-atomic="true">
        {r && vehicle ? (
          <>
            <p className="text-[0.95rem] text-muted">
              {t("{car} will use about", { car: vehicleName(vehicle) })}
            </p>
            <p
              className="font-display tabular text-[2.75rem] leading-none font-semibold text-accent-text"
              data-testid="estimate-used"
            >
              {used}
            </p>
            <div className="mt-4">
              <StatGrid
                items={[
                  {
                    label: t(r.electric ? "Electricity cost" : "Fuel cost"),
                    value: r.cost === undefined ? t("Add a price") : f.money(r.cost),
                  },
                  {
                    label: t("Cost per 100 {unit}", { unit: t("km") }),
                    value: r.costPer100Km === undefined ? "—" : f.money(r.costPer100Km),
                  },
                  {
                    label: t("Consumption"),
                    value: r.electric
                      ? `${f.num(r.consumption, 1)} ${t("kWh/100 km")}`
                      : `${f.num(fromLPer100Km(r.consumption, consumptionUnit), 1)} ${t(UNIT_LABELS[consumptionUnit])}`,
                  },
                  { label: t("Exhaust CO₂"), value: `${f.num(r.tailpipeCo2Kg, 1)} ${t("kg")}` },
                ]}
              />
            </div>
            {vehicle.fuel === "premium" && (
              <p className="mt-3 text-sm text-muted">
                {t("The manufacturer specifies higher-octane petrol for this engine.")}
              </p>
            )}
            {vehicle.plugIn && (
              <p className="mt-3 text-sm text-muted">
                {t("Plug-in hybrid: this is for driving on petrol, once the battery is empty.")}
              </p>
            )}
          </>
        ) : (
          <p className="text-[0.95rem] text-muted">
            {t("Enter the distance and choose your car. We look up its consumption for you.")}
          </p>
        )}
      </div>
      <p className="mt-4 text-[0.95rem]">
        {t("Car not listed?")}{" "}
        <LocaleLink
          href="/fuel-cost-calculator"
          className="text-accent-text underline underline-offset-4"
        >
          {t("Enter the consumption yourself")}
        </LocaleLink>
      </p>
    </section>
  );
}
