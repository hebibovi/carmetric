"use client";

import { LocaleLink, useT } from "@/lib/i18n/client";
import { useKeptState } from "@/lib/storage/kept";
import type { MsgKey } from "@/lib/i18n/translate";
import { useMemo, useRef } from "react";
import { calculateVehicleTrip } from "@/lib/calculations/vehicle";
import {
  convertDistance,
  fromLitres,
  fromLPer100Km,
  toLPer100Km,
  toPricePerLitre,
  UNIT_LABELS,
  unitDefaultsFor,
} from "@/lib/conversions/units";
import { ANSWERS_HREF } from "@/lib/constants/answers";
import { CALCULATORS } from "@/lib/constants/calculators";
import { ROADS_FROM_BAKU } from "@/lib/constants/roads";
import { roadCar, useInScene } from "@/lib/scene";
import { type DrivingMix, type Vehicle, vehicleName } from "@/lib/vehicles/catalog";
import {
  InlineUnitSelect,
  NumberField,
  SegmentedUnitControl,
  UnitText,
} from "@/components/forms/fields";
import { ResultBar } from "@/components/results/ResultBar";
import { ExcelButton, ShareButton, WarningList } from "@/components/results/results";
import { CarCompare } from "./CarCompare";
import { useCalculatorForm } from "./useCalculatorForm";
import { FuelPriceButtons } from "./FuelPriceButtons";
import { useManatFuelPrice } from "./useManatFuelPrice";
import { useFormatters } from "./useFormatters";
import {
  DISTANCE_OPTIONS,
  lines,
  PRICE_VOLUME_OPTIONS,
  VOLUME_PER,
  VOLUME_SHORT,
  type Way,
  WAY_OPTIONS,
} from "./shared";
import { CatalogNote, VehiclePicker } from "./VehiclePicker";
import { variantLabel } from "@/lib/vehicles/label";

const FIELDS = [
  "distance",
  "monthlyDistance",
  "fuelPrice",
  "electricityPrice",
  "consumption",
  "electricConsumption",
] as const;
const unitsForSystem = (system: "metric" | "us") => {
  const d = unitDefaultsFor(system);
  return { distance: d.distance, priceVolume: d.volume, consumption: d.consumption };
};
const BINDINGS = {
  distance: { dimension: "distance", fields: ["distance", "monthlyDistance"] },
  priceVolume: { dimension: "pricePerVolume", fields: ["fuelPrice"] },
  consumption: { dimension: "consumption", fields: ["consumption"] },
} as const;
const MIX_OPTIONS: { value: DrivingMix; label: MsgKey }[] = [
  { value: "combined", label: "Mixed" },
  { value: "city", label: "City" },
  { value: "highway", label: "Highway" },
];

const JOURNEY_OPTIONS: { value: Way | "month"; label: MsgKey }[] = [
  ...WAY_OPTIONS,
  { value: "month", label: "Every month" },
];

const INITIAL = { distance: "360", monthlyDistance: "1000" };
const EXAMPLE_CAR = {
  make: "toyota",
  model: "Camry",
  year: "2020",
  engine: "2.5 L, 4 cyl, automatic",
};

/** Home page estimate: distance + car model → fuel or electricity used, and its cost. */
export function CarEstimate() {
  const form = useCalculatorForm({
    id: "home",
    fields: FIELDS,
    initialUnits: unitsForSystem("metric"),
    bindings: BINDINGS,
    unitsForSystem,
    initialValues: INITIAL,
  });
  const [vehicle, setVehicle] = useKeptState<Vehicle | null>("home.vehicle", null);
  const [mix, setMix] = useKeptState<DrivingMix>("home.mix", "combined");
  const [back, setBack] = useKeptState("home.back", false);
  const [period, setPeriod] = useKeptState<"trip" | "month">("home.period", "trip");
  const monthly = period === "month";
  const resultRef = useRef<HTMLDivElement>(null);
  const f = useFormatters();
  const t = useT();
  const { numbers, units } = form;
  const electric = vehicle?.fuel === "electric";
  const priceField = electric ? "electricityPrice" : "fuelPrice";
  const price = numbers[priceField];
  // Without a figure for the car, the visitor's own one is used.
  const askConsumption = vehicle !== null && vehicle.consumption.combined === undefined;
  const consumptionField = electric ? "electricConsumption" : "consumption";
  const ownConsumption = numbers[consumptionField];
  const vol = units.priceVolume;

  const fuelPrice = useManatFuelPrice("home", form, f.currency, vol);
  const selectVehicle = (v: Vehicle | null) => {
    setVehicle(v);
    if (v && v.fuel !== "electric") fuelPrice.followCar(v.fuel === "diesel");
  };

  const distanceField = monthly ? "monthlyDistance" : "distance";
  const typedDistance = numbers[distanceField];
  const distance =
    typedDistance === undefined ? undefined : typedDistance * (back && !monthly ? 2 : 1);
  const outcome = useMemo(
    () =>
      calculateVehicleTrip({
        vehicle:
          vehicle && askConsumption
            ? {
                fuel: vehicle.fuel,
                consumption: {
                  combined:
                    electric || !ownConsumption
                      ? ownConsumption
                      : toLPer100Km(ownConsumption, units.consumption),
                },
              }
            : vehicle,
        mix,
        distance,
        distanceUnit: units.distance,
        energyPrice:
          price === undefined ? undefined : electric ? price : toPricePerLitre(price, vol),
      }),
    [
      vehicle,
      askConsumption,
      ownConsumption,
      units.consumption,
      mix,
      distance,
      units.distance,
      price,
      electric,
      vol,
    ],
  );
  const distanceIssue = outcome.ok ? undefined : outcome.errors.find((e) => e.field === "distance");
  const distanceError =
    form.parseErrors[distanceField] ??
    (distanceIssue && (typedDistance !== undefined || form.touched[distanceField])
      ? t(distanceIssue.text)
      : undefined);
  const priceIssue = outcome.ok ? undefined : outcome.errors.find((e) => e.field === "energyPrice");
  const priceError = form.parseErrors[priceField] ?? (priceIssue && t(priceIssue.text));
  const consumptionIssue = outcome.ok
    ? undefined
    : outcome.errors.find((e) => e.field === "consumption");
  const consumptionError =
    form.parseErrors[consumptionField] ??
    (consumptionIssue && (ownConsumption !== undefined || form.touched[consumptionField])
      ? t(consumptionIssue.text)
      : undefined);
  const r =
    outcome.ok &&
    !form.parseErrors[distanceField] &&
    !form.parseErrors[priceField] &&
    !(askConsumption && form.parseErrors[consumptionField])
      ? outcome.result
      : null;

  // Only for a figure the visitor typed; the listed ones are what they are.
  const warnings = askConsumption ? outcome.warnings.map((w) => t(w.text)) : [];

  const used = r
    ? r.electric
      ? `${f.num(r.energyUsed, 1)} ${t("kWh")}`
      : `${f.num(fromLitres(r.energyUsed, vol), 1)} ${t(VOLUME_SHORT[vol])}`
    : "";
  const consumptionUnit = unitDefaultsFor(units.distance === "mi" ? "us" : "metric").consumption;

  const distanceLabel = t(monthly ? "Distance per month" : "Distance");
  const costLabel = t(
    r?.electric
      ? monthly
        ? "Monthly electricity cost"
        : "Electricity cost"
      : monthly
        ? "Monthly fuel cost"
        : "Fuel cost",
  );

  const facts = r && [
    ...(monthly && r.cost !== undefined
      ? [{ label: t("Per year"), value: f.money(r.cost * 12), testId: "estimate-year" }]
      : []),
    {
      label: t(r.electric ? "Electricity" : "Fuel"),
      value: used,
      testId: "estimate-used",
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
  ];

  useInScene("car", roadCar(vehicle));
  useInScene("label", r?.cost === undefined ? undefined : costLabel);
  useInScene("value", r?.cost === undefined ? undefined : f.money(r.cost));

  const shareText =
    r && vehicle && r.cost !== undefined
      ? lines(
          vehicleName(vehicle),
          `${distanceLabel}: ${f.num(distance ?? 0, 0)} ${t(units.distance)}`,
          `${t(r.electric ? "Electricity" : "Fuel")}: ${used}`,
          `${costLabel}: ${f.money(r.cost)}`,
          monthly && `${t("Per year")}: ${f.money(r.cost * 12)}`,
        )
      : null;

  const sheet = () => ({
    title: "Roadsum",
    sections: [
      {
        title: t("Inputs used"),
        rows:
          r && vehicle
            ? [
                { label: t("Car"), value: vehicleName(vehicle) },
                { label: t("Engine"), value: variantLabel(vehicle.label, t) },
                { label: distanceLabel, value: distance ?? 0, unit: t(units.distance) },
                {
                  label: t("Consumption"),
                  value: r.electric
                    ? r.consumption
                    : fromLPer100Km(r.consumption, units.consumption),
                  unit: t(r.electric ? "kWh/100 km" : UNIT_LABELS[units.consumption]),
                },
                ...(price === undefined
                  ? []
                  : [
                      f.moneyRow(
                        t(r.electric ? "Electricity price" : "Fuel price"),
                        price,
                        ` ${t(r.electric ? "per kWh" : VOLUME_PER[vol])}`,
                      ),
                    ]),
              ]
            : [],
      },
      {
        title: t("Result"),
        rows: r
          ? [
              ...(r.cost === undefined || r.costPer100Km === undefined
                ? []
                : [
                    f.moneyRow(costLabel, r.cost),
                    ...(monthly ? [f.moneyRow(t("Per year"), r.cost * 12)] : []),
                    f.moneyRow(t("Cost per 100 {unit}", { unit: t("km") }), r.costPer100Km),
                  ]),
              {
                label: t(r.electric ? "Electricity" : "Fuel"),
                value: r.electric ? r.energyUsed : fromLitres(r.energyUsed, vol),
                unit: t(r.electric ? "kWh" : VOLUME_SHORT[vol]),
              },
            ]
          : [],
      },
    ],
    note: t("Estimate based on your inputs; not a price quote."),
  });

  return (
    <>
      <section aria-labelledby="estimate-heading" className="mt-5 flex flex-col gap-5">
        <h2 id="estimate-heading" className="sr-only">
          {t("How much will your car use?")}
        </h2>
        <form
          className="card flex flex-col gap-5 p-5 sm:p-7"
          onSubmit={(e) => e.preventDefault()}
          noValidate
        >
          <VehiclePicker id="home.car" wide example={EXAMPLE_CAR} onSelect={selectVehicle} />
          <SegmentedUnitControl
            legend={t("Calculate for")}
            hideLegend
            value={monthly ? "month" : back ? "return" : "one"}
            options={t.options(JOURNEY_OPTIONS)}
            onChange={(journey) => {
              setPeriod(journey === "month" ? "month" : "trip");
              if (journey !== "month") setBack(journey === "return");
            }}
          />
          <div className="field-grid grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <NumberField
              key={distanceField}
              label={distanceLabel}
              required
              value={form.values[distanceField]}
              onChange={(v) => form.setValue(distanceField, v)}
              onBlur={() => form.touch(distanceField)}
              error={distanceError}
              suffix={
                <InlineUnitSelect
                  label={t("Distance unit")}
                  value={units.distance}
                  options={t.options(form.unitOptions(DISTANCE_OPTIONS))}
                  onChange={(u) => form.setUnit("distance", u)}
                />
              }
            />
            {electric ? (
              <NumberField
                label={t("Electricity price")}
                optionalLabel=""
                currency={f.symbol}
                value={form.values.electricityPrice}
                onChange={(v) => form.setValue("electricityPrice", v)}
                error={priceError}
                suffix={<UnitText>{t("per kWh")}</UnitText>}
              />
            ) : (
              <NumberField
                label={t("Fuel price")}
                optionalLabel=""
                currency={f.symbol}
                value={form.values.fuelPrice}
                onChange={fuelPrice.type}
                error={priceError}
                shortcuts={
                  fuelPrice.inManat && (
                    <FuelPriceButtons
                      pricePerLitre={price === undefined ? undefined : toPricePerLitre(price, vol)}
                      onPick={fuelPrice.pick}
                    />
                  )
                }
                suffix={
                  <InlineUnitSelect
                    label={t("Fuel price unit")}
                    value={vol}
                    options={t.options(form.unitOptions(PRICE_VOLUME_OPTIONS))}
                    onChange={(u) => form.setUnit("priceVolume", u)}
                  />
                }
              />
            )}
            {askConsumption && (
              <NumberField
                label={t("Consumption")}
                required
                hint={t("See the car’s documents or its screen.")}
                value={form.values[consumptionField]}
                onChange={(v) => form.setValue(consumptionField, v)}
                onBlur={() => form.touch(consumptionField)}
                error={consumptionError}
                suffix={
                  <UnitText>{t(electric ? "kWh/100 km" : UNIT_LABELS[units.consumption])}</UnitText>
                }
              />
            )}
            {(!vehicle || vehicle.consumption.city !== undefined) && (
              <div className="sm:col-span-2 sm:row-span-3">
                <SegmentedUnitControl
                  legend={t("Driving")}
                  value={mix}
                  options={t.options(MIX_OPTIONS)}
                  onChange={setMix}
                />
              </div>
            )}
          </div>
        </form>

        {r?.cost !== undefined && (
          <ResultBar label={costLabel} value={f.money(r.cost)} target={resultRef} />
        )}
        <div className="card">
          <div
            ref={resultRef}
            className="rounded-t-[var(--radius-card)] bg-tint p-5 sm:px-7 sm:py-6"
            aria-live="polite"
            aria-atomic="true"
          >
            {r && vehicle && facts ? (
              <>
                <div className="flex flex-wrap items-end gap-x-14 gap-y-5">
                  <div>
                    <p className="text-muted">
                      {costLabel}, {vehicleName(vehicle)}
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
                  <div className="flex gap-2 sm:ml-auto">
                    <ShareButton text={shareText} scope="home" />
                    <ExcelButton sheet={sheet} calculator="car" />
                  </div>
                </div>
                {warnings.length > 0 && (
                  <div className="mt-4">
                    <WarningList warnings={warnings} />
                  </div>
                )}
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
                {t(
                  askConsumption
                    ? "We have no figure for this car. Enter its consumption to see the cost."
                    : "Enter the distance and choose your car.",
                )}
              </p>
            )}
          </div>
          {r?.cost !== undefined && vehicle && price !== undefined && (
            <CarCompare
              first={{
                vehicle,
                cost: r.cost,
                price: electric ? price : toPricePerLitre(price, vol),
                consumption: r.consumption,
              }}
              mix={mix}
              monthly={monthly}
              distance={distance}
              distanceUnit={units.distance}
            />
          )}
          <div className="flex flex-wrap justify-between gap-x-8 gap-y-1 border-t border-line px-5 py-5 sm:px-7">
            <CatalogNote source={vehicle?.source} />
            <p className="ml-auto text-sm">
              {t("Car not listed?")}{" "}
              <LocaleLink
                href="/fuel-cost-calculator"
                className="text-accent-text underline underline-offset-4"
              >
                {t("Enter the consumption yourself")}
              </LocaleLink>
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="all-heading" className="print-hide mt-10">
        <h2 id="all-heading" className="text-[1.375rem] leading-tight font-bold">
          {t("All calculators")}
        </h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
          {CALCULATORS.map((c) => (
            <li key={c.id} className="card">
              <LocaleLink
                href={c.href}
                className="flex h-full min-h-16 items-center rounded-[var(--radius-card)] px-5 py-3 text-[1.0625rem] leading-snug font-semibold hover:text-accent-text"
              >
                {t(c.title)}
              </LocaleLink>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="roads-heading" className="mt-10">
        <h2 id="roads-heading" className="text-[1.375rem] leading-tight font-bold">
          {t("Cost of driving from Baku")}
        </h2>
        <p className="mt-1 text-muted">{t("Distances are approximate")}</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ROADS_FROM_BAKU.map(({ town, km }) => {
            const way = km * (back && !monthly ? 2 : 1);
            return (
              <li key={town} className="card">
                <button
                  type="button"
                  onClick={() => {
                    setPeriod("trip");
                    form.fill("distance", convertDistance(km, "km", units.distance), 0);
                  }}
                  className="flex min-h-14 w-full cursor-pointer items-baseline gap-3 rounded-[var(--radius-card)] px-5 py-4 text-left hover:text-accent-text"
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
        <p className="mt-4">
          <LocaleLink
            href={ANSWERS_HREF}
            className="inline-flex min-h-11 items-center text-accent-text underline underline-offset-4"
          >
            {t("All cars and roads")}
          </LocaleLink>
        </p>
      </section>
    </>
  );
}
