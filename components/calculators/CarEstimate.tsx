"use client";

import { LocaleLink, useT } from "@/lib/i18n/client";
import type { MsgKey } from "@/lib/i18n/translate";
import { useMemo, useState } from "react";
import { calculateVehicleTrip, type VehicleTripField } from "@/lib/calculations/vehicle";
import {
  convertDistance,
  fromLitres,
  fromLPer100Km,
  fromPricePerLitre,
  toPricePerLitre,
  UNIT_LABELS,
  unitDefaultsFor,
} from "@/lib/conversions/units";
import { AZN_FUEL_PRICES } from "@/lib/constants/fuel-prices";
import { ROADS_FROM_BAKU } from "@/lib/constants/roads";
import { formatNumber } from "@/lib/formatting/format";
import { type DrivingMix, type Vehicle, vehicleName } from "@/lib/vehicles/catalog";
import {
  CheckboxField,
  InlineUnitSelect,
  NumberField,
  SegmentedUnitControl,
  UnitText,
} from "@/components/forms/fields";
import { fieldMessages, useCalculatorForm } from "./useCalculatorForm";
import { useFormatters } from "./useFormatters";
import { DISTANCE_OPTIONS, PRICE_VOLUME_OPTIONS, VOLUME_SHORT } from "./shared";
import { CatalogNote, VehiclePicker } from "./VehiclePicker";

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

const INITIAL = { distance: "360" };
const EXAMPLE_CAR = {
  make: "toyota",
  model: "Camry",
  year: "2020",
  engine: "2.5 L, 4 cyl, automatic",
};

/** Home page estimate: distance + car model → fuel or electricity used, and its cost. */
export function CarEstimate() {
  const form = useCalculatorForm({
    fields: FIELDS,
    initialUnits: unitsForSystem("metric"),
    bindings: BINDINGS,
    unitsForSystem,
    initialValues: INITIAL,
  });
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [mix, setMix] = useState<DrivingMix>("combined");
  const [back, setBack] = useState(false);
  const [priceSource, setPriceSource] = useState<"none" | "suggested" | "own">("none");
  const f = useFormatters();
  const t = useT();
  const { numbers, units } = form;
  const electric = vehicle?.fuel === "electric";
  const priceField = electric ? "electricityPrice" : "fuelPrice";
  const price = numbers[priceField];
  const vol = units.priceVolume;

  // In manat the state-set AI-92 price is filled in. It must not stay for another currency.
  const inManat = f.currency === "AZN";
  if (inManat && priceSource === "none") {
    setPriceSource("suggested");
    form.fill("fuelPrice", fromPricePerLitre(AZN_FUEL_PRICES.items[0].pricePerLitre, vol));
  } else if (!inManat && priceSource === "suggested") {
    setPriceSource("none");
    form.setValue("fuelPrice", "");
  }

  const distance = numbers.distance === undefined ? undefined : numbers.distance * (back ? 2 : 1);
  const outcome = useMemo(
    () =>
      calculateVehicleTrip({
        vehicle,
        mix,
        distance,
        distanceUnit: units.distance,
        energyPrice:
          price === undefined ? undefined : electric ? price : toPricePerLitre(price, vol),
      }),
    [vehicle, mix, distance, units.distance, price, electric, vol],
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

  const facts = r && [
    {
      label: t("Distance"),
      value: `${f.num(distance ?? 0, 1)} ${t(units.distance)}`,
    },
    { label: t(r.electric ? "Electricity" : "Fuel"), value: used, testId: "estimate-used" },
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
  ];

  return (
    <>
      <section
        aria-labelledby="estimate-heading"
        className="rounded-b-[var(--radius-card)] bg-surface"
      >
        <h2 id="estimate-heading" className="sr-only">
          {t("How much will your car use?")}
        </h2>
        <form
          className="flex flex-col gap-5 p-5 sm:p-8"
          onSubmit={(e) => e.preventDefault()}
          noValidate
        >
          <VehiclePicker wide example={EXAMPLE_CAR} onSelect={setVehicle} />
          <div className="field-grid grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                onChange={(v) => {
                  setPriceSource("own");
                  form.setValue("fuelPrice", v);
                }}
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
            <div className="sm:col-span-2 sm:row-span-3">
              <SegmentedUnitControl
                legend={t("Driving")}
                value={mix}
                options={t.options(MIX_OPTIONS)}
                onChange={setMix}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <CheckboxField label={t("Include the way back")} checked={back} onChange={setBack} />
            {inManat && !electric && (
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
                <span>{t("Azerbaijan, {year}:", { year: AZN_FUEL_PRICES.asOf })}</span>
                {AZN_FUEL_PRICES.items.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPriceSource("own");
                      form.fill("fuelPrice", fromPricePerLitre(p.pricePerLitre, vol));
                    }}
                    className="min-h-9 rounded-[var(--radius-control)] border border-line-strong px-3 text-ink hover:border-focus"
                  >
                    {t(p.label)} {formatNumber(p.pricePerLitre, 2, f.locale, 2)}
                  </button>
                ))}
              </div>
            )}
          </div>
        </form>

        <div
          className="border-t border-line p-5 sm:px-8 sm:py-6"
          aria-live="polite"
          aria-atomic="true"
        >
          {r && vehicle && facts ? (
            <>
              <div className="flex flex-wrap items-end gap-x-14 gap-y-5">
                <div>
                  <p className="text-muted">
                    {t(r.electric ? "Electricity cost" : "Fuel cost")}, {vehicleName(vehicle)}
                  </p>
                  <p className="tabular text-[2.625rem] leading-tight font-bold text-accent-text">
                    {r.cost === undefined ? t("Add a price") : f.money(r.cost)}
                  </p>
                </div>
                <dl className="grid grid-cols-2 gap-x-10 gap-y-4 sm:flex sm:flex-wrap">
                  {facts.map((fact) => (
                    <div key={fact.label}>
                      <dt className="text-[0.95rem] text-muted">{fact.label}</dt>
                      <dd
                        className="tabular text-[1.2rem] font-bold text-ink"
                        data-testid={fact.testId}
                      >
                        {fact.value}
                      </dd>
                    </div>
                  ))}
                </dl>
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
            <p className="text-muted">
              {t("Enter the distance and choose your car. We look up its consumption for you.")}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1 px-5 pb-5 sm:px-8 sm:pb-6">
          <CatalogNote />
          <p className="text-sm">
            {t("Car not listed?")}{" "}
            <LocaleLink
              href="/fuel-cost-calculator"
              className="text-accent-text underline underline-offset-4"
            >
              {t("Enter the consumption yourself")}
            </LocaleLink>
          </p>
        </div>
      </section>

      <section aria-labelledby="roads-heading" className="mt-10">
        <h2 id="roads-heading" className="text-[1.375rem] leading-tight font-bold">
          {t("Cost of driving from Baku")}
        </h2>
        <p className="mt-1 text-muted">
          {t("With the car and price above. Distances are approximate.")}
        </p>
        <ul className="mt-3 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {ROADS_FROM_BAKU.map(({ town, km }) => {
            const way = km * (back ? 2 : 1);
            return (
              <li key={town} className="border-b border-line-strong">
                <button
                  type="button"
                  onClick={() =>
                    form.fill("distance", convertDistance(km, "km", units.distance), 0)
                  }
                  className="flex min-h-13 w-full cursor-pointer items-baseline gap-3 py-3 text-left hover:text-accent-text"
                >
                  <span className="font-semibold">{t(town)}</span>
                  <span className="grow text-muted">
                    {f.num(convertDistance(way, "km", units.distance), 0)} {t(units.distance)}
                  </span>
                  <span className="tabular font-bold">
                    {r?.costPer100Km === undefined ? "—" : f.money((r.costPer100Km * way) / 100)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
