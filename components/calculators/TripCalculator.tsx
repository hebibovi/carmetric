"use client";

import { useMemo, useState } from "react";
import { calculateTrip, type TripField } from "@/lib/calculations/trip";
import { fromLitres, UNIT_LABELS, unitDefaultsFor, fromLPer100Km } from "@/lib/conversions/units";
import { toInputString } from "@/lib/formatting/format";
import {
  CalculatorFormSection,
  CheckboxField,
  InlineUnitSelect,
  NumberField,
} from "@/components/forms/fields";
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

const FIELDS = [
  "distance",
  "consumption",
  "fuelPrice",
  "tolls",
  "parking",
  "otherCosts",
  "travellers",
] as const satisfies readonly TripField[];

const LABELS: Record<TripField, string> = {
  distance: "Distance",
  consumption: "Fuel consumption",
  fuelPrice: "Fuel price",
  tolls: "Tolls",
  parking: "Parking",
  otherCosts: "Other costs",
  travellers: "Travellers",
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

const EXAMPLES = {
  metric: {
    distance: "320",
    consumption: "7",
    fuelPrice: "1.75",
    tolls: "24",
    parking: "30",
    otherCosts: "",
    travellers: "3",
  },
  us: {
    distance: "200",
    consumption: "28",
    fuelPrice: "3.40",
    tolls: "18",
    parking: "25",
    otherCosts: "",
    travellers: "3",
  },
};

export function TripCalculator() {
  const form = useCalculatorForm({
    fields: FIELDS,
    initialUnits: unitsForSystem("metric"),
    bindings: BINDINGS,
    unitsForSystem,
  });
  const [returnJourney, setReturnJourney] = useState(true);
  const f = useFormatters();
  const { numbers, units } = form;

  const outcome = useMemo(
    () =>
      calculateTrip({
        distance: numbers.distance,
        distanceUnit: units.distance,
        returnJourney,
        consumption: numbers.consumption,
        consumptionUnit: units.consumption,
        fuelPrice: numbers.fuelPrice,
        priceVolumeUnit: units.priceVolume,
        tolls: numbers.tolls,
        parking: numbers.parking,
        otherCosts: numbers.otherCosts,
        travellers: numbers.travellers,
      }),
    [numbers, units, returnJourney],
  );
  const { errors, warnings } = fieldMessages(form, outcome);
  const ready = outcome.ok && !form.hasParseErrors;
  const r = outcome.ok ? outcome.result : null;
  const dist = units.distance;
  const vol = units.priceVolume;

  const field = (name: TripField) => ({
    value: form.values[name],
    onChange: (v: string) => form.setValue(name, v),
    onBlur: () => form.touch(name),
    error: errors[name],
    warning: warnings[name],
  });

  const share = (n: number) => (r && r.totalTripCost > 0 ? n / r.totalTripCost : 0);

  const copyText =
    ready && r
      ? lines(
          "CarMetric — Trip cost estimate",
          `Distance driven: ${f.num(r.tripDistance, 1)} ${dist}${returnJourney ? " (return journey)" : ""}`,
          `Fuel: ${f.num(fromLitres(r.fuelLitres, vol), 2)} ${VOLUME_SHORT[vol]} = ${f.money(r.fuelCost)}`,
          `Tolls: ${f.money(r.tolls)}`,
          `Parking: ${f.money(r.parking)}`,
          `Other: ${f.money(r.otherCosts)}`,
          `Total trip cost: ${f.money(r.totalTripCost)}`,
          r.travellers > 1 && `Per person (${r.travellers}): ${f.money(r.costPerPerson)}`,
          `Cost per ${dist}: ${f.unitPrice(r.costPerDistanceUnit)}`,
          "Estimate based on your inputs; not a price quote.",
        )
      : null;

  return (
    <CalculatorShell
      calculator="trip"
      title="Trip cost"
      note={form.note}
      onReset={() => {
        form.reset();
        setReturnJourney(true);
      }}
      onLoadExample={() => {
        form.load(EXAMPLES);
        setReturnJourney(true);
      }}
      copyText={copyText}
      announcement={ready && r ? `Total trip cost ${f.money(r.totalTripCost)}` : ""}
      form={
        <>
          <CalculatorFormSection title="Route">
            <NumberField
              label={returnJourney ? "One-way distance" : "Distance"}
              required
              {...field("distance")}
              suffix={
                <InlineUnitSelect
                  label="Distance unit"
                  value={dist}
                  options={DISTANCE_OPTIONS}
                  onChange={(u) => form.setUnit("distance", u)}
                />
              }
            />
            <div className="sm:pt-8">
              <CheckboxField
                label="Return journey (double the distance)"
                checked={returnJourney}
                onChange={setReturnJourney}
                hint={
                  returnJourney
                    ? "You’re driving there and back, so the distance is doubled."
                    : "The distance is used exactly as entered."
                }
              />
            </div>
          </CalculatorFormSection>
          <CalculatorFormSection title="Vehicle and fuel" description="MPG means US MPG.">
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
              {...field("consumption")}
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
              {...field("fuelPrice")}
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
          <CalculatorFormSection
            title="Other trip costs"
            description="Enter totals for the whole trip, including the return leg if there is one. They are not doubled."
          >
            <NumberField label="Tolls (trip total)" prefix={f.symbol} {...field("tolls")} />
            <NumberField label="Parking (trip total)" prefix={f.symbol} {...field("parking")} />
            <NumberField
              label="Other costs (trip total)"
              prefix={f.symbol}
              hint="Ferries, congestion charges, car wash…"
              {...field("otherCosts")}
            />
            <NumberField
              label="Travellers sharing the cost"
              integer
              placeholder="1"
              optionalLabel="optional, defaults to 1"
              {...field("travellers")}
            />
          </CalculatorFormSection>
        </>
      }
      result={
        ready && r ? (
          <>
            <ResultSummaryCard
              label="Total trip cost"
              value={f.money(r.totalTripCost)}
              sub={`${f.num(r.tripDistance, 1)} ${dist} driven${returnJourney ? ", there and back" : ""}`}
            />
            <StatGrid
              items={[
                ...(r.travellers > 1
                  ? [{ label: `Per person (${r.travellers})`, value: f.money(r.costPerPerson) }]
                  : []),
                { label: "Fuel cost", value: f.money(r.fuelCost) },
                {
                  label: "Fuel used",
                  value: `${f.num(fromLitres(r.fuelLitres, vol), 2)} ${VOLUME_SHORT[vol]}`,
                },
                { label: `Total cost per ${dist}`, value: f.unitPrice(r.costPerDistanceUnit) },
              ]}
            />
            <WarningList warnings={outcome.warnings.map((w) => w.message)} />
            <BreakdownList
              title="Where the money goes"
              items={[
                { label: "Fuel", value: f.money(r.fuelCost), share: share(r.fuelCost) },
                { label: "Tolls", value: f.money(r.tolls), share: share(r.tolls) },
                { label: "Parking", value: f.money(r.parking), share: share(r.parking) },
                { label: "Other", value: f.money(r.otherCosts), share: share(r.otherCosts) },
              ]}
              total={{ label: "Total", value: f.money(r.totalTripCost) }}
            />
            <FormulaDisclosure>
              <FormulaLine>
                Trip distance ={" "}
                {returnJourney ? `${f.num(numbers.distance ?? 0, 2)} ${dist} × 2 = ` : ""}
                {f.num(r.tripDistance, 2)} {dist} ({f.num(r.tripDistanceKm, 2)} km)
              </FormulaLine>
              <FormulaLine>
                Fuel = {f.num(r.tripDistanceKm, 2)} km × consumption ÷ 100 ={" "}
                {f.num(r.fuelLitres, 3)} L → {f.money(r.fuelCost)}
              </FormulaLine>
              <FormulaLine>
                Extras = {f.money(r.tolls)} + {f.money(r.parking)} + {f.money(r.otherCosts)} ={" "}
                {f.money(r.additionalCosts)}
              </FormulaLine>
              <FormulaLine>
                Total = {f.money(r.fuelCost)} + {f.money(r.additionalCosts)} ={" "}
                {f.money(r.totalTripCost)}
                {r.travellers > 1 &&
                  `; ÷ ${r.travellers} travellers = ${f.money(r.costPerPerson)} each`}
              </FormulaLine>
            </FormulaDisclosure>
            <PrintInputs
              items={[
                {
                  label: returnJourney ? "One-way distance" : "Distance",
                  value: `${form.values.distance} ${dist}`,
                },
                {
                  label: "Consumption",
                  value: `${form.values.consumption} ${UNIT_LABELS[units.consumption]}`,
                },
                {
                  label: "Fuel price",
                  value: `${f.unitPrice(numbers.fuelPrice ?? 0)} per ${VOLUME_WORD[vol]}`,
                },
                { label: "Travellers", value: String(r.travellers) },
              ]}
            />
          </>
        ) : (
          <EmptyResultState
            missing={missingFields(outcome, LABELS)}
            hasErrors={hasNonRequiredErrors(outcome, Object.keys(form.parseErrors).length)}
            onLoadExample={() => {
              form.load(EXAMPLES);
              setReturnJourney(true);
            }}
          />
        )
      }
    />
  );
}
