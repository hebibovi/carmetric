"use client";

import { useMemo } from "react";
import { calculateFuel, type FuelField } from "@/lib/calculations/fuel";
import {
  toPricePerLitre,
  fromLitres,
  UNIT_LABELS,
  unitDefaultsFor,
  fromLPer100Km,
} from "@/lib/conversions/units";
import {
  CalculatorFormSection,
  InlineUnitSelect,
  NumberField,
  SegmentedUnitControl,
} from "@/components/forms/fields";
import {
  EmptyResultState,
  FormulaDisclosure,
  FormulaLine,
  PrintInputs,
  ResultSummaryCard,
  StatGrid,
  WarningList,
} from "@/components/results/results";
import { CalculatorShell } from "./CalculatorShell";
import { useLookupReset, VehicleLookup } from "./VehiclePicker";
import { fieldMessages, useCalculatorForm } from "./useCalculatorForm";
import { FuelPriceButtons } from "./FuelPriceButtons";
import { useManatFuelPrice } from "./useManatFuelPrice";
import { useFormatters } from "./useFormatters";
import { type RoadCar, roadCar, useInScene } from "@/lib/scene";
import { useKeptState } from "@/lib/storage/kept";
import { useT } from "@/lib/i18n/client";
import type { MsgKey } from "@/lib/i18n/translate";
import {
  CONSUMPTION_OPTIONS,
  DISTANCE_OPTIONS,
  hasNonRequiredErrors,
  lines,
  missingFields,
  PRICE_VOLUME_OPTIONS,
  VOLUME_SHORT,
  VOLUME_PER,
  type Way,
  WAY_OPTIONS,
} from "./shared";

const FIELDS = ["distance", "consumption", "fuelPrice"] as const satisfies readonly FuelField[];
const LABELS: Record<FuelField, MsgKey> = {
  distance: "Distance",
  consumption: "Fuel consumption",
  fuelPrice: "Fuel price",
};

const unitsForSystem = (system: "metric" | "us") => {
  const d = unitDefaultsFor(system);
  return { distance: d.distance, consumption: d.consumption, priceVolume: d.volume };
};

const BINDINGS = {
  distance: { dimension: "distance", fields: ["distance"] },
  consumption: { dimension: "consumption", fields: ["consumption"] },
  priceVolume: { dimension: "pricePerVolume", fields: ["fuelPrice"] },
} as const;

/** Illustrative examples, one per unit system. Not real prices. */
const EXAMPLES = {
  metric: { distance: "250", consumption: "6.5", fuelPrice: "1.80" },
  us: { distance: "300", consumption: "30", fuelPrice: "3.50" },
};

export function FuelCalculator() {
  const form = useCalculatorForm({
    id: "fuel",
    fields: FIELDS,
    initialUnits: unitsForSystem("metric"),
    bindings: BINDINGS,
    unitsForSystem,
  });
  const lookup = useLookupReset("fuel.car");
  const f = useFormatters();
  const t = useT();
  const { units } = form;
  const [way, setWay] = useKeptState<Way>("fuel.way", "one");
  /** As typed, except that the distance is the whole way driven. */
  const numbers = useMemo(() => {
    const { distance } = form.numbers;
    const ways = way === "return" ? 2 : 1;
    return { ...form.numbers, distance: distance === undefined ? undefined : distance * ways };
  }, [form.numbers, way]);

  const outcome = useMemo(
    () =>
      calculateFuel({
        distance: numbers.distance,
        distanceUnit: units.distance,
        consumption: numbers.consumption,
        consumptionUnit: units.consumption,
        fuelPrice: numbers.fuelPrice,
        priceVolumeUnit: units.priceVolume,
      }),
    [numbers, units],
  );
  const [car, setCar] = useKeptState<RoadCar>("fuel.road", "bmw");
  useInScene("car", car);
  const { errors, warnings } = fieldMessages(form, outcome, t);
  const ready = outcome.ok && !form.hasParseErrors;
  const r = outcome.ok ? outcome.result : null;
  const vol = units.priceVolume;
  const dist = units.distance;
  const du = t(dist);
  const fuelPrice = useManatFuelPrice("fuel", form, f.currency, vol);

  const fuelInVolume = r ? fromLitres(r.fuelLitres, vol) : 0;
  const copyText =
    ready && r
      ? lines(
          t("CarMetric — Fuel cost estimate"),
          `${t("Distance")}: ${f.num(numbers.distance ?? 0, 1)} ${du}`,
          `${t("Consumption")}: ${form.values.consumption} ${t(UNIT_LABELS[units.consumption])}`,
          `${t("Fuel price")}: ${f.unitPrice(numbers.fuelPrice ?? 0)} ${t(VOLUME_PER[vol])}`,
          `${t("Fuel used")}: ${f.num(fuelInVolume, 2)} ${t(VOLUME_SHORT[vol])}`,
          `${t("Total fuel cost")}: ${f.money(r.fuelCost)}`,
          `${t("Cost per 100 {unit}", { unit: du })}: ${f.money(r.costPer100DistanceUnit)}`,
          t("Estimate based on your inputs; not a price quote."),
        )
      : null;

  const sheet = () => ({
    title: t("CarMetric — Fuel cost estimate"),
    sections: [
      {
        title: t("Inputs used"),
        rows: [
          { label: t("Distance"), value: numbers.distance ?? 0, unit: du },
          {
            label: t("Consumption"),
            value: numbers.consumption ?? 0,
            unit: t(UNIT_LABELS[units.consumption]),
          },
          f.moneyRow(t("Fuel price"), numbers.fuelPrice ?? 0, ` ${t(VOLUME_PER[vol])}`),
        ],
      },
      {
        title: t("Result"),
        rows: r
          ? [
              f.moneyRow(t("Total fuel cost"), r.fuelCost),
              { label: t("Fuel used"), value: fuelInVolume, unit: t(VOLUME_SHORT[vol]) },
              f.moneyRow(t("Cost per 100 {unit}", { unit: du }), r.costPer100DistanceUnit),
              {
                // Too small for two decimals.
                ...f.moneyRow(t("Cost per {unit}", { unit: du }), r.costPerDistanceUnit),
                money: false,
              },
            ]
          : [],
      },
    ],
    note: t("Estimate based on your inputs; not a price quote."),
  });

  return (
    <CalculatorShell
      calculator="fuel"
      title={t("Fuel cost")}
      note={form.note}
      onReset={() => {
        form.reset();
        lookup.clear();
        fuelPrice.restart();
        setWay("one");
      }}
      onLoadExample={() => {
        form.load(EXAMPLES);
        lookup.clear();
        fuelPrice.restart();
        setWay("one");
      }}
      copyText={copyText}
      sheet={sheet}
      headline={ready && r ? { label: t("Total fuel cost"), value: f.money(r.fuelCost) } : null}
      announcement={ready && r ? `${t("Total fuel cost")}: ${f.money(r.fuelCost)}` : ""}
      form={
        <>
          <CalculatorFormSection title={t("Vehicle and fuel")}>
            <VehicleLookup
              key={lookup.key}
              id="fuel.car"
              kind="fuel"
              onSelect={(v) => {
                setCar(roadCar(v));
                const { combined } = v.consumption;
                if (combined) form.fill("consumption", fromLPer100Km(combined, units.consumption));
                else form.setValue("consumption", "");
                fuelPrice.followCar(v.fuel === "diesel");
              }}
            />
            <NumberField
              label={t("Fuel consumption")}
              required
              value={form.values.consumption}
              onChange={(v) => form.setValue("consumption", v)}
              onBlur={() => form.touch("consumption")}
              error={errors.consumption}
              warning={warnings.consumption}
              suffix={
                <InlineUnitSelect
                  label={t("Consumption unit")}
                  value={units.consumption}
                  options={t.options(form.unitOptions(CONSUMPTION_OPTIONS))}
                  onChange={(u) => form.setUnit("consumption", u)}
                />
              }
            />
            <NumberField
              label={t("Fuel price")}
              required
              currency={f.symbol}
              shortcuts={
                fuelPrice.inManat && (
                  <FuelPriceButtons
                    pricePerLitre={
                      numbers.fuelPrice === undefined
                        ? undefined
                        : toPricePerLitre(numbers.fuelPrice, vol)
                    }
                    onPick={fuelPrice.pick}
                  />
                )
              }

              value={form.values.fuelPrice}
              onChange={fuelPrice.type}
              onBlur={() => form.touch("fuelPrice")}
              error={errors.fuelPrice}
              suffix={
                <InlineUnitSelect
                  label={t("Fuel price unit")}
                  value={vol}
                  options={t.options(form.unitOptions(PRICE_VOLUME_OPTIONS))}
                  onChange={(u) => form.setUnit("priceVolume", u)}
                />
              }
            />
          </CalculatorFormSection>
          <CalculatorFormSection title={t("Journey")}>
            <NumberField
              label={t("Distance")}
              required
              value={form.values.distance}
              onChange={(v) => form.setValue("distance", v)}
              onBlur={() => form.touch("distance")}
              error={errors.distance}
              warning={warnings.distance}
              suffix={
                <InlineUnitSelect
                  label={t("Distance unit")}
                  value={dist}
                  options={t.options(form.unitOptions(DISTANCE_OPTIONS))}
                  onChange={(u) => form.setUnit("distance", u)}
                />
              }
            />
            <div className="sm:row-span-3">
              <SegmentedUnitControl
                legend={t("Direction")}
                value={way}
                options={t.options(WAY_OPTIONS)}
                onChange={setWay}
              />
            </div>
          </CalculatorFormSection>
        </>
      }
      result={
        ready && r ? (
          <>
            <ResultSummaryCard
              label={t("Total fuel cost")}
              value={f.money(r.fuelCost)}
              sub={t("for {distance}", { distance: `${f.num(numbers.distance ?? 0, 1)} ${du}` })}
            />
            <StatGrid
              items={[
                {
                  label: t("Fuel used"),
                  value: `${f.num(fuelInVolume, 2)} ${t(VOLUME_SHORT[vol])}`,
                },
                {
                  label: t("Cost per 100 {unit}", { unit: du }),
                  value: f.money(r.costPer100DistanceUnit),
                },
                {
                  label: t("Cost per {unit}", { unit: du }),
                  value: f.unitPrice(r.costPerDistanceUnit),
                },
                {
                  label: t("Consumption"),
                  value: `${f.num(r.consumptionLPer100Km, 2)} ${t("L/100 km")}`,
                },
              ]}
            />
            <WarningList warnings={outcome.warnings.map((w) => t(w.text))} />
            <FormulaDisclosure>
              <FormulaLine>
                {t("Fuel used = {km} km × {rate} L/100 km ÷ 100 = {litres} L", {
                  km: f.num(r.distanceKm, 2),
                  rate: f.num(r.consumptionLPer100Km, 3),
                  litres: f.num(r.fuelLitres, 3),
                })}
              </FormulaLine>
              {vol === "gal" && (
                <FormulaLine>
                  {t("Price per litre = {gallon} ÷ 3.785411784 = {litre}", {
                    gallon: f.unitPrice(numbers.fuelPrice ?? 0),
                    litre: f.unitPrice(r.pricePerLitre),
                  })}
                </FormulaLine>
              )}
              <FormulaLine>
                {t("Fuel cost = {litres} L × {price} = {cost}", {
                  litres: f.num(r.fuelLitres, 3),
                  price: f.unitPrice(r.pricePerLitre),
                  cost: f.money(r.fuelCost),
                })}
              </FormulaLine>
              <FormulaLine>
                {t("Cost per 100 km = {rate} × {price} = {cost}", {
                  rate: f.num(r.consumptionLPer100Km, 3),
                  price: f.unitPrice(r.pricePerLitre),
                  cost: f.money(r.costPer100Km),
                })}
              </FormulaLine>
            </FormulaDisclosure>
            <PrintInputs
              items={[
                { label: t("Distance"), value: `${f.num(numbers.distance ?? 0, 1)} ${du}` },
                {
                  label: t("Consumption"),
                  value: `${form.values.consumption} ${t(UNIT_LABELS[units.consumption])}`,
                },
                {
                  label: t("Fuel price"),
                  value: `${f.unitPrice(numbers.fuelPrice ?? 0)} ${t(VOLUME_PER[vol])}`,
                },
              ]}
            />
          </>
        ) : (
          <EmptyResultState
            missing={missingFields(outcome, LABELS, t)}
            hasErrors={hasNonRequiredErrors(outcome, Object.keys(form.parseErrors).length)}
          />
        )
      }
    />
  );
}
