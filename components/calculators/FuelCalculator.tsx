"use client";

import { useMemo } from "react";
import { calculateFuel, type FuelField } from "@/lib/calculations/fuel";
import { fromLitres, UNIT_LABELS, unitDefaultsFor, fromLPer100Km } from "@/lib/conversions/units";
import { toInputString } from "@/lib/formatting/format";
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
import {
  CONSUMPTION_OPTIONS,
  DISTANCE_OPTIONS,
  hasNonRequiredErrors,
  lines,
  missingFields,
  PRICE_VOLUME_OPTIONS,
  VOLUME_SHORT,
  VOLUME_WORD,
} from "./shared";

const FIELDS = ["distance", "consumption", "fuelPrice"] as const satisfies readonly FuelField[];
const LABELS: Record<FuelField, string> = {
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
  const { errors, warnings } = fieldMessages(form, outcome);
  const ready = outcome.ok && !form.hasParseErrors;
  const r = outcome.ok ? outcome.result : null;
  const vol = units.priceVolume;
  const dist = units.distance;

  const fuelInVolume = r ? fromLitres(r.fuelLitres, vol) : 0;
  const copyText =
    ready && r
      ? lines(
          "CarMetric — Fuel cost estimate",
          `Distance: ${f.num(numbers.distance ?? 0, 1)} ${dist}`,
          `Consumption: ${form.values.consumption} ${UNIT_LABELS[units.consumption]}`,
          `Fuel price: ${f.unitPrice(numbers.fuelPrice ?? 0)} per ${VOLUME_WORD[vol]}`,
          `Fuel used: ${f.num(r.fuelLitres, 2)} L (${f.num(r.fuelGallons, 2)} US gal)`,
          `Total fuel cost: ${f.money(r.fuelCost)}`,
          `Cost per 100 ${dist}: ${f.money(r.costPer100DistanceUnit)}`,
          "Estimate based on your inputs; not a price quote.",
        )
      : null;

  return (
    <CalculatorShell
      calculator="fuel"
      title="Fuel cost"
      note={form.note}
      onReset={form.reset}
      onLoadExample={() => form.load(EXAMPLES)}
      copyText={copyText}
      announcement={ready && r ? `Total fuel cost ${f.money(r.fuelCost)}` : ""}
      form={
        <>
          <CalculatorFormSection title="Journey">
            <NumberField
              label="Distance"
              required
              value={form.values.distance}
              onChange={(v) => form.setValue("distance", v)}
              onBlur={() => form.touch("distance")}
              error={errors.distance}
              warning={warnings.distance}
              suffix={
                <InlineUnitSelect
                  label="Distance unit"
                  value={dist}
                  options={DISTANCE_OPTIONS}
                  onChange={(u) => form.setUnit("distance", u)}
                />
              }
            />
          </CalculatorFormSection>
          <CalculatorFormSection
            title="Vehicle and fuel"
            description="Use your car's real-world consumption and the price you actually pay. MPG means US MPG."
          >
            <VehicleLookup
              kind="fuel"
              onSelect={(v) =>
                form.setValue(
                  "consumption",
                  toInputString(fromLPer100Km(v.consumption.combined, units.consumption), 2),
                )
              }
            />
            <NumberField
              label="Fuel consumption"
              required
              value={form.values.consumption}
              onChange={(v) => form.setValue("consumption", v)}
              onBlur={() => form.touch("consumption")}
              error={errors.consumption}
              warning={warnings.consumption}
              suffix={
                <InlineUnitSelect
                  label="Consumption unit"
                  value={units.consumption}
                  options={CONSUMPTION_OPTIONS}
                  onChange={(u) => form.setUnit("consumption", u)}
                />
              }
            />
            <NumberField
              label="Fuel price"
              required
              prefix={f.symbol}
              value={form.values.fuelPrice}
              onChange={(v) => form.setValue("fuelPrice", v)}
              onBlur={() => form.touch("fuelPrice")}
              error={errors.fuelPrice}
              hint={`In ${f.currency}. Entered manually — no live prices.`}
              suffix={
                <InlineUnitSelect
                  label="Fuel price unit"
                  value={vol}
                  options={PRICE_VOLUME_OPTIONS}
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
              label="Total fuel cost"
              value={f.money(r.fuelCost)}
              sub={`for ${f.num(numbers.distance ?? 0, 1)} ${dist}`}
            />
            <StatGrid
              items={[
                {
                  label: "Fuel used",
                  value: `${f.num(fuelInVolume, 2)} ${VOLUME_SHORT[vol]}`,
                  hint:
                    vol === "L"
                      ? `${f.num(r.fuelGallons, 2)} US gal`
                      : `${f.num(r.fuelLitres, 2)} L`,
                },
                { label: `Cost per 100 ${dist}`, value: f.money(r.costPer100DistanceUnit) },
                { label: `Cost per ${dist}`, value: f.unitPrice(r.costPerDistanceUnit) },
                {
                  label: "Consumption",
                  value: `${f.num(r.consumptionLPer100Km, 2)} L/100 km`,
                  hint: `${f.num(100 / r.consumptionLPer100Km, 2)} km/L or ${f.num(
                    235.214583 / r.consumptionLPer100Km,
                    1,
                  )} MPG (US)`,
                },
              ]}
            />
            <WarningList warnings={outcome.warnings.map((w) => w.message)} />
            <BreakdownList
              title="Cost per distance"
              items={[
                { label: "Per 100 km", value: f.money(r.costPer100Km) },
                { label: "Per 100 mi", value: f.money(r.costPer100Mi) },
              ]}
            />
            <FormulaDisclosure>
              <FormulaLine>
                Fuel used = {f.num(r.distanceKm, 2)} km × {f.num(r.consumptionLPer100Km, 3)} L/100
                km ÷ 100 = {f.num(r.fuelLitres, 3)} L
              </FormulaLine>
              {vol === "gal" && (
                <FormulaLine>
                  Price per litre = {f.unitPrice(numbers.fuelPrice ?? 0)} ÷ 3.785411784 ={" "}
                  {f.unitPrice(r.pricePerLitre)}
                </FormulaLine>
              )}
              <FormulaLine>
                Fuel cost = {f.num(r.fuelLitres, 3)} L × {f.unitPrice(r.pricePerLitre)} ={" "}
                {f.money(r.fuelCost)}
              </FormulaLine>
              <FormulaLine>
                Cost per 100 km = {f.num(r.consumptionLPer100Km, 3)} ×{" "}
                {f.unitPrice(r.pricePerLitre)} = {f.money(r.costPer100Km)}
              </FormulaLine>
            </FormulaDisclosure>
            <PrintInputs
              items={[
                { label: "Distance", value: `${form.values.distance} ${dist}` },
                {
                  label: "Consumption",
                  value: `${form.values.consumption} ${UNIT_LABELS[units.consumption]}`,
                },
                {
                  label: "Fuel price",
                  value: `${f.unitPrice(numbers.fuelPrice ?? 0)} per ${VOLUME_WORD[vol]}`,
                },
              ]}
            />
          </>
        ) : (
          <EmptyResultState
            missing={missingFields(outcome, LABELS)}
            hasErrors={hasNonRequiredErrors(outcome, Object.keys(form.parseErrors).length)}
            onLoadExample={() => form.load(EXAMPLES)}
          />
        )
      }
    />
  );
}
