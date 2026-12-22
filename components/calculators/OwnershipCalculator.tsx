"use client";

import { useMemo, useState } from "react";
import {
  calculateOwnership,
  type OwnershipCategory,
  type OwnershipField,
} from "@/lib/calculations/ownership";
import { UNIT_LABELS, unitDefaultsFor, fromLPer100Km } from "@/lib/conversions/units";
import { toInputString } from "@/lib/formatting/format";
import {
  CalculatorFormSection,
  InlineUnitSelect,
  NumberField,
  SegmentedUnitControl,
  UnitText,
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
  VOLUME_WORD,
} from "./shared";

const FIELDS = [
  "annualDistance",
  "consumption",
  "fuelPrice",
  "insurancePerYear",
  "taxPerYear",
  "maintenancePerYear",
  "parkingPerMonth",
  "financePerMonth",
  "otherPerYear",
  "purchasePrice",
  "resaleValue",
  "ownershipYears",
  "oneTimeFees",
] as const satisfies readonly OwnershipField[];

const LABELS: Record<OwnershipField, string> = {
  annualDistance: "Annual distance",
  consumption: "Fuel consumption",
  fuelPrice: "Fuel price",
  insurancePerYear: "Insurance",
  taxPerYear: "Tax / registration",
  maintenancePerYear: "Maintenance",
  parkingPerMonth: "Parking",
  financePerMonth: "Finance payment",
  otherPerYear: "Other costs",
  purchasePrice: "Purchase price",
  resaleValue: "Resale value",
  ownershipYears: "Ownership period",
  oneTimeFees: "One-time fees",
};

const CATEGORY_LABELS: Record<OwnershipCategory, string> = {
  fuel: "Fuel",
  insurance: "Insurance",
  tax: "Tax & registration",
  maintenance: "Maintenance",
  parking: "Parking",
  other: "Other",
  finance: "Loan / finance payments",
  oneTimeFees: "One-time fees (spread)",
  depreciation: "Depreciation (estimate)",
};

const unitsForSystem = (system: "metric" | "us") => {
  const d = unitDefaultsFor(system);
  return { distance: d.distance, consumption: d.consumption, priceVolume: d.volume };
};

const BINDINGS = {
  distance: { dimension: "distance", fields: ["annualDistance"] },
  consumption: { dimension: "consumption", fields: ["consumption"] },
  priceVolume: { dimension: "pricePerVolume", fields: ["fuelPrice"] },
} as const;

const COMMON_EXAMPLE = {
  insurancePerYear: "950",
  taxPerYear: "250",
  maintenancePerYear: "700",
  parkingPerMonth: "40",
  financePerMonth: "420",
  otherPerYear: "150",
  purchasePrice: "28000",
  resaleValue: "14000",
  ownershipYears: "5",
  oneTimeFees: "900",
};
const EXAMPLES = {
  metric: { annualDistance: "15000", consumption: "6.8", fuelPrice: "1.70", ...COMMON_EXAMPLE },
  us: { annualDistance: "12000", consumption: "32", fuelPrice: "3.40", ...COMMON_EXAMPLE },
};

type View = "cash" | "economic";

export function OwnershipCalculator() {
  const form = useCalculatorForm({
    fields: FIELDS,
    initialUnits: unitsForSystem("metric"),
    bindings: BINDINGS,
    unitsForSystem,
  });
  const [view, setView] = useState<View>("cash");
  const f = useFormatters();
  const { numbers, units } = form;

  const outcome = useMemo(
    () =>
      calculateOwnership({
        annualDistance: numbers.annualDistance,
        distanceUnit: units.distance,
        consumption: numbers.consumption,
        consumptionUnit: units.consumption,
        fuelPrice: numbers.fuelPrice,
        priceVolumeUnit: units.priceVolume,
        insurancePerYear: numbers.insurancePerYear,
        taxPerYear: numbers.taxPerYear,
        maintenancePerYear: numbers.maintenancePerYear,
        parkingPerMonth: numbers.parkingPerMonth,
        financePerMonth: numbers.financePerMonth,
        otherPerYear: numbers.otherPerYear,
        purchasePrice: numbers.purchasePrice,
        resaleValue: numbers.resaleValue,
        ownershipYears: numbers.ownershipYears,
        oneTimeFees: numbers.oneTimeFees,
      }),
    [numbers, units],
  );
  const { errors, warnings } = fieldMessages(form, outcome);
  const ready = outcome.ok && !form.hasParseErrors;
  const r = outcome.ok ? outcome.result : null;
  const dist = units.distance;

  const field = (name: OwnershipField) => ({
    value: form.values[name],
    onChange: (v: string) => form.setValue(name, v),
    onBlur: () => form.touch(name),
    error: errors[name],
    warning: warnings[name],
  });
  const money = { prefix: f.symbol };

  const printUnit = (k: OwnershipField): string => {
    if (k === "annualDistance") return `${dist} per year`;
    if (k === "consumption") return UNIT_LABELS[units.consumption];
    if (k === "fuelPrice") return `${f.currency} per ${VOLUME_WORD[units.priceVolume]}`;
    if (k === "ownershipYears") return "years";
    if (k === "parkingPerMonth" || k === "financePerMonth") return `${f.currency} per month`;
    if (k === "purchasePrice" || k === "resaleValue" || k === "oneTimeFees") return f.currency;
    return `${f.currency} per year`;
  };
  const active = r ? (view === "cash" ? r.cashFlow : r.economic) : null;
  const other = r ? (view === "cash" ? r.economic : r.cashFlow) : null;

  const copyText =
    ready && r
      ? lines(
          "CarMetric — Car ownership cost estimate",
          `Annual distance: ${f.num(numbers.annualDistance ?? 0, 0)} ${dist}`,
          `Monthly cash outflow: ${f.money(r.cashFlow.monthly)} (${f.money(r.cashFlow.annual)} per year)`,
          ...r.cashFlow.lines.map(
            (l) => `  ${CATEGORY_LABELS[l.category]}: ${f.money(l.monthly)}/month`,
          ),
          `Estimated economic cost: ${f.money(r.economic.monthly)}/month (${f.money(r.economic.annual)} per year)`,
          ...r.economic.lines.map(
            (l) => `  ${CATEGORY_LABELS[l.category]}: ${f.money(l.monthly)}/month`,
          ),
          r.depreciationIncluded
            ? "Economic cost includes estimated depreciation and excludes loan payments."
            : "Depreciation not included (purchase price and resale value needed).",
          "Estimate based on your inputs; not financial advice.",
        )
      : null;

  return (
    <CalculatorShell
      calculator="ownership"
      title="Ownership cost"
      note={form.note}
      onReset={form.reset}
      onLoadExample={() => form.load(EXAMPLES)}
      copyText={copyText}
      announcement={
        ready && r
          ? `Monthly cash outflow ${f.money(r.cashFlow.monthly)}, economic cost ${f.money(r.economic.monthly)} per month`
          : ""
      }
      form={
        <>
          <CalculatorFormSection title="Driving and fuel" description="MPG means US MPG.">
            <NumberField
              label="Distance per year"
              required
              {...field("annualDistance")}
              suffix={
                <InlineUnitSelect
                  label="Distance unit"
                  value={dist}
                  options={DISTANCE_OPTIONS}
                  onChange={(u) => form.setUnit("distance", u)}
                />
              }
            />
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
              {...money}
              {...field("fuelPrice")}
              hint={`In ${f.currency}. Entered manually — no live prices.`}
              suffix={
                <InlineUnitSelect
                  label="Fuel price unit"
                  value={units.priceVolume}
                  options={PRICE_VOLUME_OPTIONS}
                  onChange={(u) => form.setUnit("priceVolume", u)}
                />
              }
            />
          </CalculatorFormSection>
          <CalculatorFormSection
            title="Recurring costs"
            description="Leave a field empty if it doesn’t apply. Note which period each one uses."
          >
            <NumberField
              label="Insurance"
              {...money}
              {...field("insurancePerYear")}
              suffix={<UnitText>per year</UnitText>}
            />
            <NumberField
              label="Tax / registration"
              {...money}
              {...field("taxPerYear")}
              suffix={<UnitText>per year</UnitText>}
            />
            <NumberField
              label="Maintenance"
              {...money}
              {...field("maintenancePerYear")}
              suffix={<UnitText>per year</UnitText>}
              hint="Use the maintenance calculator to estimate this."
            />
            <NumberField
              label="Parking"
              {...money}
              {...field("parkingPerMonth")}
              suffix={<UnitText>per month</UnitText>}
            />
            <NumberField
              label="Loan / finance payment"
              {...money}
              {...field("financePerMonth")}
              suffix={<UnitText>per month</UnitText>}
              hint="Counted in cash outflow only, never alongside depreciation."
            />
            <NumberField
              label="Other costs"
              {...money}
              {...field("otherPerYear")}
              suffix={<UnitText>per year</UnitText>}
              hint="Tolls, cleaning, roadside cover, estimated loan interest…"
            />
          </CalculatorFormSection>
          <CalculatorFormSection
            title="Purchase and resale"
            description="Optional. Used to estimate depreciation and to spread one-time fees over the time you keep the car."
          >
            <NumberField label="Purchase price" {...money} {...field("purchasePrice")} />
            <NumberField
              label="Expected resale value"
              {...money}
              {...field("resaleValue")}
              hint="What you expect to sell it for at the end. Use 0 if none."
            />
            <NumberField
              label="Ownership period"
              {...field("ownershipYears")}
              suffix={<UnitText>years</UnitText>}
              optionalLabel="needed with purchase details"
            />
            <NumberField
              label="One-time purchase fees"
              {...money}
              {...field("oneTimeFees")}
              hint="Dealer, registration or transfer fees paid once."
            />
          </CalculatorFormSection>
        </>
      }
      result={
        ready && r && active && other ? (
          <>
            <div className="print:hidden">
              <SegmentedUnitControl
                legend="Cost view"
                value={view}
                onChange={setView}
                options={[
                  { value: "cash", label: "Cash outflow" },
                  { value: "economic", label: "Economic cost" },
                ]}
              />
            </div>
            <ResultSummaryCard
              label={view === "cash" ? "Monthly cash outflow" : "Estimated economic cost per month"}
              value={f.money(active.monthly)}
              sub={
                view === "cash"
                  ? "Money leaving your account: running costs, loan payments and spread fees."
                  : r.depreciationIncluded
                    ? "What owning the car really uses up: running costs, spread fees and depreciation — loan payments excluded."
                    : "Running costs and spread fees. Add purchase price and resale value to include depreciation."
              }
            />
            <StatGrid
              items={[
                { label: "Per year", value: f.money(active.annual) },
                { label: `Per ${dist}`, value: f.unitPrice(active.costPerDistanceUnit) },
                {
                  label: view === "cash" ? "Economic cost / month" : "Cash outflow / month",
                  value: f.money(other.monthly),
                },
                {
                  label: "Fuel share of cash outflow",
                  value: f.pct(r.fuelShareOfCashFlow, 0),
                },
              ]}
            />
            <WarningList warnings={outcome.warnings.map((w) => w.message)} />
            <BreakdownList
              title={view === "cash" ? "Cash outflow per month" : "Economic cost per month"}
              items={active.lines.map((l) => ({
                label: CATEGORY_LABELS[l.category],
                value: f.money(l.monthly),
                share: l.share,
                note:
                  l.category === "depreciation" && r.appreciation
                    ? "Negative: resale value above purchase price (optimistic)."
                    : undefined,
              }))}
              total={{ label: "Total per month", value: f.money(active.monthly) }}
            />
            <p className="text-sm text-muted">
              The two views are never added together: loan payments repay the purchase price, and
              depreciation is the part of that price you lose. The real interest/principal split and
              the actual resale price can change the economic result.
            </p>
            <FormulaDisclosure>
              <FormulaLine>
                Fuel per year = {f.num(r.annualDistanceKm, 0)} km × consumption ÷ 100 ={" "}
                {f.num(r.annualFuelLitres, 1)} L → {f.money(r.annualFuelCost)}
              </FormulaLine>
              <FormulaLine>
                Running costs per year = fuel + insurance + tax + maintenance + parking × 12 + other
                = {f.money(r.annualRunningCost)}
              </FormulaLine>
              <FormulaLine>
                Cash outflow = running + finance × 12 + one-time fees ÷ years ={" "}
                {f.money(r.cashFlow.annual)}/year
              </FormulaLine>
              {r.monthlyDepreciation !== undefined && (
                <FormulaLine>
                  Depreciation = ({f.money(numbers.purchasePrice ?? 0)} −{" "}
                  {f.money(numbers.resaleValue ?? 0)}) ÷ ({numbers.ownershipYears} × 12) ={" "}
                  {f.money(r.monthlyDepreciation)}/month
                </FormulaLine>
              )}
              <FormulaLine>
                Economic cost = running + one-time fees ÷ years + depreciation ={" "}
                {f.money(r.economic.annual)}/year
              </FormulaLine>
            </FormulaDisclosure>
            <PrintInputs
              items={FIELDS.filter((k) => form.values[k].trim() !== "").map((k) => ({
                label: LABELS[k],
                value: `${form.values[k]} ${printUnit(k)}`.trim(),
              }))}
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
