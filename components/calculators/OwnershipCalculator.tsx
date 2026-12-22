"use client";

import { useMemo, useState } from "react";
import {
  calculateOwnership,
  type OwnershipCategory,
  type OwnershipField,
} from "@/lib/calculations/ownership";
import { UNIT_LABELS, unitDefaultsFor, fromLPer100Km } from "@/lib/conversions/units";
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
import { useT } from "@/lib/i18n/client";
import type { MsgKey } from "@/lib/i18n/translate";
import {
  CONSUMPTION_OPTIONS,
  DISTANCE_OPTIONS,
  hasNonRequiredErrors,
  lines,
  missingFields,
  PRICE_VOLUME_OPTIONS,
  VOLUME_PER,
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

const LABELS: Record<OwnershipField, MsgKey> = {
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

const CATEGORY_LABELS: Record<OwnershipCategory, MsgKey> = {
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
  const t = useT();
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
  const { errors, warnings } = fieldMessages(form, outcome, t);
  const ready = outcome.ok && !form.hasParseErrors;
  const r = outcome.ok ? outcome.result : null;
  const dist = units.distance;
  const du = t(dist);

  const field = (name: OwnershipField) => ({
    value: form.values[name],
    onChange: (v: string) => form.setValue(name, v),
    onBlur: () => form.touch(name),
    error: errors[name],
    warning: warnings[name],
  });
  const money = { prefix: f.symbol };

  const printUnit = (k: OwnershipField): string => {
    if (k === "annualDistance") return `${du} ${t("per year")}`;
    if (k === "consumption") return t(UNIT_LABELS[units.consumption]);
    if (k === "fuelPrice") return `${f.currency} ${t(VOLUME_PER[units.priceVolume])}`;
    if (k === "ownershipYears") return t("years");
    if (k === "parkingPerMonth" || k === "financePerMonth")
      return `${f.currency} ${t("per month")}`;
    if (k === "purchasePrice" || k === "resaleValue" || k === "oneTimeFees") return f.currency;
    return `${f.currency} ${t("per year")}`;
  };
  const active = r ? (view === "cash" ? r.cashFlow : r.economic) : null;
  const other = r ? (view === "cash" ? r.economic : r.cashFlow) : null;

  const copyText =
    ready && r
      ? lines(
          t("CarMetric — Car ownership cost estimate"),
          `${t("Annual distance")}: ${f.num(numbers.annualDistance ?? 0, 0)} ${du}`,
          `${t("Monthly cash outflow")}: ${f.money(r.cashFlow.monthly)} (${f.money(r.cashFlow.annual)} ${t("per year")})`,
          ...r.cashFlow.lines.map(
            (l) => `  ${t(CATEGORY_LABELS[l.category])}: ${f.money(l.monthly)}`,
          ),
          `${t("Estimated economic cost per month")}: ${f.money(r.economic.monthly)} (${f.money(r.economic.annual)} ${t("per year")})`,
          ...r.economic.lines.map(
            (l) => `  ${t(CATEGORY_LABELS[l.category])}: ${f.money(l.monthly)}`,
          ),
          r.depreciationIncluded
            ? t("Economic cost includes estimated depreciation and excludes loan payments.")
            : t("Depreciation not included (purchase price and resale value needed)."),
          t("Estimate based on your inputs; not financial advice."),
        )
      : null;

  return (
    <CalculatorShell
      calculator="ownership"
      title={t("Ownership cost")}
      note={form.note}
      onReset={form.reset}
      onLoadExample={() => form.load(EXAMPLES)}
      copyText={copyText}
      announcement={
        ready && r
          ? t("Monthly cash outflow {cash}, economic cost {economic} per month", {
              cash: f.money(r.cashFlow.monthly),
              economic: f.money(r.economic.monthly),
            })
          : ""
      }
      form={
        <>
          <CalculatorFormSection title={t("Driving and fuel")} description={t("MPG means US MPG.")}>
            <NumberField
              label={t("Distance per year")}
              required
              {...field("annualDistance")}
              suffix={
                <InlineUnitSelect
                  label={t("Distance unit")}
                  value={dist}
                  options={t.options(DISTANCE_OPTIONS)}
                  onChange={(u) => form.setUnit("distance", u)}
                />
              }
            />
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
              {...money}
              {...field("fuelPrice")}
              hint={t("In {currency}. Entered manually — no live prices.", {
                currency: f.currency,
              })}
              suffix={
                <InlineUnitSelect
                  label={t("Fuel price unit")}
                  value={units.priceVolume}
                  options={t.options(PRICE_VOLUME_OPTIONS)}
                  onChange={(u) => form.setUnit("priceVolume", u)}
                />
              }
            />
          </CalculatorFormSection>
          <CalculatorFormSection
            title={t("Recurring costs")}
            description={t(
              "Leave a field empty if it doesn’t apply. Note which period each one uses.",
            )}
          >
            <NumberField
              label={t("Insurance")}
              {...money}
              {...field("insurancePerYear")}
              suffix={<UnitText>{t("per year")}</UnitText>}
            />
            <NumberField
              label={t("Tax / registration")}
              {...money}
              {...field("taxPerYear")}
              suffix={<UnitText>{t("per year")}</UnitText>}
            />
            <NumberField
              label={t("Maintenance")}
              {...money}
              {...field("maintenancePerYear")}
              suffix={<UnitText>{t("per year")}</UnitText>}
              hint={t("Use the maintenance calculator to estimate this.")}
            />
            <NumberField
              label={t("Parking")}
              {...money}
              {...field("parkingPerMonth")}
              suffix={<UnitText>{t("per month")}</UnitText>}
            />
            <NumberField
              label={t("Loan / finance payment")}
              {...money}
              {...field("financePerMonth")}
              suffix={<UnitText>{t("per month")}</UnitText>}
              hint={t("Counted in cash outflow only, never alongside depreciation.")}
            />
            <NumberField
              label={t("Other costs")}
              {...money}
              {...field("otherPerYear")}
              suffix={<UnitText>{t("per year")}</UnitText>}
              hint={t("Tolls, cleaning, roadside cover, estimated loan interest…")}
            />
          </CalculatorFormSection>
          <CalculatorFormSection
            title={t("Purchase and resale")}
            description={t(
              "Optional. Used to estimate depreciation and to spread one-time fees over the time you keep the car.",
            )}
          >
            <NumberField label={t("Purchase price")} {...money} {...field("purchasePrice")} />
            <NumberField
              label={t("Expected resale value")}
              {...money}
              {...field("resaleValue")}
              hint={t("What you expect to sell it for at the end. Use 0 if none.")}
            />
            <NumberField
              label={t("Ownership period")}
              {...field("ownershipYears")}
              suffix={<UnitText>{t("years")}</UnitText>}
              optionalLabel={t("needed with purchase details")}
            />
            <NumberField
              label={t("One-time purchase fees")}
              {...money}
              {...field("oneTimeFees")}
              hint={t("Dealer, registration or transfer fees paid once.")}
            />
          </CalculatorFormSection>
        </>
      }
      result={
        ready && r && active && other ? (
          <>
            <div className="print:hidden">
              <SegmentedUnitControl
                legend={t("Cost view")}
                value={view}
                onChange={setView}
                options={[
                  { value: "cash", label: t("Cash outflow") },
                  { value: "economic", label: t("Economic cost") },
                ]}
              />
            </div>
            <ResultSummaryCard
              label={
                view === "cash" ? t("Monthly cash outflow") : t("Estimated economic cost per month")
              }
              value={f.money(active.monthly)}
              sub={
                view === "cash"
                  ? t("Money leaving your account: running costs, loan payments and spread fees.")
                  : r.depreciationIncluded
                    ? t(
                        "What owning the car really uses up: running costs, spread fees and depreciation — loan payments excluded.",
                      )
                    : t(
                        "Running costs and spread fees. Add purchase price and resale value to include depreciation.",
                      )
              }
            />
            <StatGrid
              items={[
                { label: t("Per year"), value: f.money(active.annual) },
                {
                  label: t("Per {unit}", { unit: du }),
                  value: f.unitPrice(active.costPerDistanceUnit),
                },
                {
                  label: view === "cash" ? t("Economic cost / month") : t("Cash outflow / month"),
                  value: f.money(other.monthly),
                },
                {
                  label: t("Fuel share of cash outflow"),
                  value: f.pct(r.fuelShareOfCashFlow, 0),
                },
              ]}
            />
            <WarningList warnings={outcome.warnings.map((w) => t(w.text))} />
            <BreakdownList
              title={view === "cash" ? t("Cash outflow per month") : t("Economic cost per month")}
              items={active.lines.map((l) => ({
                label: t(CATEGORY_LABELS[l.category]),
                value: f.money(l.monthly),
                share: l.share,
                note:
                  l.category === "depreciation" && r.appreciation
                    ? t("Negative: resale value above purchase price (optimistic).")
                    : undefined,
              }))}
              total={{ label: t("Total per month"), value: f.money(active.monthly) }}
            />
            <p className="text-sm text-muted">
              {t(
                "The two views are never added together: loan payments repay the purchase price, and depreciation is the part of that price you lose. The real interest/principal split and the actual resale price can change the economic result.",
              )}
            </p>
            <FormulaDisclosure>
              <FormulaLine>
                {t("Fuel per year = {km} km × consumption ÷ 100 = {litres} L → {cost}", {
                  km: f.num(r.annualDistanceKm, 0),
                  litres: f.num(r.annualFuelLitres, 1),
                  cost: f.money(r.annualFuelCost),
                })}
              </FormulaLine>
              <FormulaLine>
                {t(
                  "Running costs per year = fuel + insurance + tax + maintenance + parking × 12 + other = {cost}",
                  { cost: f.money(r.annualRunningCost) },
                )}
              </FormulaLine>
              <FormulaLine>
                {t(
                  "Cash outflow = running + finance × 12 + one-time fees ÷ years = {cost} per year",
                  { cost: f.money(r.cashFlow.annual) },
                )}
              </FormulaLine>
              {r.monthlyDepreciation !== undefined && (
                <FormulaLine>
                  {t("Depreciation = ({price} − {resale}) ÷ ({years} × 12) = {cost} per month", {
                    price: f.money(numbers.purchasePrice ?? 0),
                    resale: f.money(numbers.resaleValue ?? 0),
                    years: f.num(numbers.ownershipYears ?? 0),
                    cost: f.money(r.monthlyDepreciation),
                  })}
                </FormulaLine>
              )}
              <FormulaLine>
                {t(
                  "Economic cost = running + one-time fees ÷ years + depreciation = {cost} per year",
                  { cost: f.money(r.economic.annual) },
                )}
              </FormulaLine>
            </FormulaDisclosure>
            <PrintInputs
              items={FIELDS.filter((k) => form.values[k].trim() !== "").map((k) => ({
                label: t(LABELS[k]),
                value: `${form.values[k]} ${printUnit(k)}`.trim(),
              }))}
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
