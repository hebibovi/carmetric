"use client";

import { useMemo } from "react";
import { calculateFuel, type FuelField } from "@/lib/calculations/fuel";
import { fromLitres, UNIT_LABELS, unitDefaultsFor, fromLPer100Km } from "@/lib/conversions/units";
import { CalculatorFormSection, InlineUnitSelect, NumberField } from "@/components/forms/fields";
import {
  BreakdownList,
  EmptyResultState,
  FormulaDisclosure,
  FormulaLine,
  PrintInputs,
  ResultSummaryCard,
  StatGrid,
  WarningList,
} from "@/components/results/results";
import { CalculatorShell } from "./CalculatorShell";
import { VehicleLookup } from "./VehiclePicker";
import { fieldMessages, useCalculatorForm } from "./useCalculatorForm";
import { useFormatters } from "./useFormatters";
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
    fields: FIELDS,
    initialUnits: unitsForSystem("metric"),
    bindings: BINDINGS,
    unitsForSystem,
  });
  const f = useFormatters();
  const t = useT();
  const { numbers, units } = form;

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
  const { errors, warnings } = fieldMessages(form, outcome, t);
  const ready = outcome.ok && !form.hasParseErrors;
  const r = outcome.ok ? outcome.result : null;
  const vol = units.priceVolume;
  const dist = units.distance;
  const du = t(dist);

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

  return (
    <CalculatorShell
      calculator="fuel"
      title={t("Fuel cost")}
      note={form.note}
      onReset={form.reset}
      onLoadExample={() => form.load(EXAMPLES)}
      copyText={copyText}
      announcement={ready && r ? `${t("Total fuel cost")}: ${f.money(r.fuelCost)}` : ""}
      form={
        <>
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
                  options={t.options(DISTANCE_OPTIONS)}
                  onChange={(u) => form.setUnit("distance", u)}
                />
              }
            />
          </CalculatorFormSection>
          <CalculatorFormSection
            title={t("Vehicle and fuel")}
            description={t(
              "Use your car's real-world consumption and the price you actually pay. MPG means US MPG.",
            )}
          >
            <VehicleLookup
              kind="fuel"
              onSelect={(v) =>
                form.fill("consumption", fromLPer100Km(v.consumption.combined, units.consumption))
              }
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
                  options={t.options(CONSUMPTION_OPTIONS)}
                  onChange={(u) => form.setUnit("consumption", u)}
                />
              }
            />
            <NumberField
              label={t("Fuel price")}
              required
              prefix={f.symbol}
              value={form.values.fuelPrice}
              onChange={(v) => form.setValue("fuelPrice", v)}
              onBlur={() => form.touch("fuelPrice")}
              error={errors.fuelPrice}
              hint={t("In {currency}. Entered manually — no live prices.", {
                currency: f.currency,
              })}
              suffix={
                <InlineUnitSelect
                  label={t("Fuel price unit")}
                  value={vol}
                  options={t.options(PRICE_VOLUME_OPTIONS)}
                  onChange={(u) => form.setUnit("priceVolume", u)}
                />
              }
            />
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
                  hint:
                    vol === "L"
                      ? `${f.num(r.fuelGallons, 2)} ${t("US gal")}`
                      : `${f.num(r.fuelLitres, 2)} ${t("L")}`,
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
                  hint: t("{kml} km/L or {mpg} MPG (US)", {
                    kml: f.num(100 / r.consumptionLPer100Km, 2),
                    mpg: f.num(235.214583 / r.consumptionLPer100Km, 1),
                  }),
                },
              ]}
            />
            <WarningList warnings={outcome.warnings.map((w) => t(w.text))} />
            <BreakdownList
              title={t("Cost per distance")}
              items={[
                { label: t("Per 100 km"), value: f.money(r.costPer100Km) },
                { label: t("Per 100 mi"), value: f.money(r.costPer100Mi) },
              ]}
            />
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
                { label: t("Distance"), value: `${form.values.distance} ${du}` },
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
            onLoadExample={() => form.load(EXAMPLES)}
          />
        )
      }
    />
  );
}
