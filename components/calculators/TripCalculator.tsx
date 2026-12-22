"use client";

import { useMemo, useState } from "react";
import { calculateTrip, type TripField } from "@/lib/calculations/trip";
import { fromLitres, UNIT_LABELS, unitDefaultsFor, fromLPer100Km } from "@/lib/conversions/units";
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

const FIELDS = [
  "distance",
  "consumption",
  "fuelPrice",
  "tolls",
  "parking",
  "otherCosts",
  "travellers",
] as const satisfies readonly TripField[];

const LABELS: Record<TripField, MsgKey> = {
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
  const t = useT();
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
  const { errors, warnings } = fieldMessages(form, outcome, t);
  const ready = outcome.ok && !form.hasParseErrors;
  const r = outcome.ok ? outcome.result : null;
  const dist = units.distance;
  const du = t(dist);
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
          t("CarMetric — Trip cost estimate"),
          `${t("Distance driven")}: ${f.num(r.tripDistance, 1)} ${du}${returnJourney ? ` (${t("return journey")})` : ""}`,
          `${t("Fuel")}: ${f.num(fromLitres(r.fuelLitres, vol), 2)} ${t(VOLUME_SHORT[vol])} = ${f.money(r.fuelCost)}`,
          `${t("Tolls")}: ${f.money(r.tolls)}`,
          `${t("Parking")}: ${f.money(r.parking)}`,
          `${t("Other")}: ${f.money(r.otherCosts)}`,
          `${t("Total trip cost")}: ${f.money(r.totalTripCost)}`,
          r.travellers > 1 &&
            `${t("Per person ({n})", { n: r.travellers })}: ${f.money(r.costPerPerson)}`,
          `${t("Cost per {unit}", { unit: du })}: ${f.unitPrice(r.costPerDistanceUnit)}`,
          t("Estimate based on your inputs; not a price quote."),
        )
      : null;

  return (
    <CalculatorShell
      calculator="trip"
      title={t("Trip cost")}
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
      announcement={ready && r ? `${t("Total trip cost")}: ${f.money(r.totalTripCost)}` : ""}
      form={
        <>
          <CalculatorFormSection title={t("Route")}>
            <NumberField
              label={t(returnJourney ? "One-way distance" : "Distance")}
              required
              {...field("distance")}
              suffix={
                <InlineUnitSelect
                  label={t("Distance unit")}
                  value={dist}
                  options={t.options(DISTANCE_OPTIONS)}
                  onChange={(u) => form.setUnit("distance", u)}
                />
              }
            />
            <div className="sm:pt-8">
              <CheckboxField
                label={t("Return journey (double the distance)")}
                checked={returnJourney}
                onChange={setReturnJourney}
                hint={
                  returnJourney
                    ? t("You’re driving there and back, so the distance is doubled.")
                    : t("The distance is used exactly as entered.")
                }
              />
            </div>
          </CalculatorFormSection>
          <CalculatorFormSection title={t("Vehicle and fuel")} description={t("MPG means US MPG.")}>
            <VehicleLookup
              kind="fuel"
              onSelect={(v) =>
                form.fill("consumption", fromLPer100Km(v.consumption.combined, units.consumption))
              }
            />
            <NumberField
              label={t("Fuel consumption")}
              required
              {...field("consumption")}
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
              {...field("fuelPrice")}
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
          <CalculatorFormSection
            title={t("Other trip costs")}
            description={t(
              "Enter totals for the whole trip, including the return leg if there is one. They are not doubled.",
            )}
          >
            <NumberField label={t("Tolls (trip total)")} prefix={f.symbol} {...field("tolls")} />
            <NumberField
              label={t("Parking (trip total)")}
              prefix={f.symbol}
              {...field("parking")}
            />
            <NumberField
              label={t("Other costs (trip total)")}
              prefix={f.symbol}
              hint={t("Ferries, congestion charges, car wash…")}
              {...field("otherCosts")}
            />
            <NumberField
              label={t("Travellers sharing the cost")}
              integer
              placeholder="1"
              optionalLabel={t("optional, defaults to 1")}
              {...field("travellers")}
            />
          </CalculatorFormSection>
        </>
      }
      result={
        ready && r ? (
          <>
            <ResultSummaryCard
              label={t("Total trip cost")}
              value={f.money(r.totalTripCost)}
              sub={t(returnJourney ? "{distance} driven, there and back" : "{distance} driven", {
                distance: `${f.num(r.tripDistance, 1)} ${du}`,
              })}
            />
            <StatGrid
              items={[
                ...(r.travellers > 1
                  ? [
                      {
                        label: t("Per person ({n})", { n: r.travellers }),
                        value: f.money(r.costPerPerson),
                      },
                    ]
                  : []),
                { label: t("Fuel cost"), value: f.money(r.fuelCost) },
                {
                  label: t("Fuel used"),
                  value: `${f.num(fromLitres(r.fuelLitres, vol), 2)} ${t(VOLUME_SHORT[vol])}`,
                },
                {
                  label: t("Total cost per {unit}", { unit: du }),
                  value: f.unitPrice(r.costPerDistanceUnit),
                },
              ]}
            />
            <WarningList warnings={outcome.warnings.map((w) => t(w.text))} />
            <BreakdownList
              title={t("Where the money goes")}
              items={[
                { label: t("Fuel"), value: f.money(r.fuelCost), share: share(r.fuelCost) },
                { label: t("Tolls"), value: f.money(r.tolls), share: share(r.tolls) },
                { label: t("Parking"), value: f.money(r.parking), share: share(r.parking) },
                { label: t("Other"), value: f.money(r.otherCosts), share: share(r.otherCosts) },
              ]}
              total={{ label: t("Total"), value: f.money(r.totalTripCost) }}
            />
            <FormulaDisclosure>
              <FormulaLine>{`${t("Trip distance")} = ${returnJourney ? `${f.num(numbers.distance ?? 0, 2)} ${du} × 2 = ` : ""}${f.num(r.tripDistance, 2)} ${du} (${f.num(r.tripDistanceKm, 2)} ${t("km")})`}</FormulaLine>
              <FormulaLine>
                {t("Fuel = {km} km × consumption ÷ 100 = {litres} L → {cost}", {
                  km: f.num(r.tripDistanceKm, 2),
                  litres: f.num(r.fuelLitres, 3),
                  cost: f.money(r.fuelCost),
                })}
              </FormulaLine>
              <FormulaLine>{`${t("Extras")} = ${f.money(r.tolls)} + ${f.money(r.parking)} + ${f.money(r.otherCosts)} = ${f.money(r.additionalCosts)}`}</FormulaLine>
              <FormulaLine>{`${t("Total")} = ${f.money(r.fuelCost)} + ${f.money(r.additionalCosts)} = ${f.money(r.totalTripCost)}`}</FormulaLine>
              {r.travellers > 1 && (
                <FormulaLine>{`${t("Per person")} = ${f.money(r.totalTripCost)} ÷ ${r.travellers} = ${f.money(r.costPerPerson)}`}</FormulaLine>
              )}
            </FormulaDisclosure>
            <PrintInputs
              items={[
                {
                  label: t(returnJourney ? "One-way distance" : "Distance"),
                  value: `${form.values.distance} ${du}`,
                },
                {
                  label: t("Consumption"),
                  value: `${form.values.consumption} ${t(UNIT_LABELS[units.consumption])}`,
                },
                {
                  label: t("Fuel price"),
                  value: `${f.unitPrice(numbers.fuelPrice ?? 0)} ${t(VOLUME_PER[vol])}`,
                },
                { label: t("Travellers"), value: String(r.travellers) },
              ]}
            />
          </>
        ) : (
          <EmptyResultState
            missing={missingFields(outcome, LABELS, t)}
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
