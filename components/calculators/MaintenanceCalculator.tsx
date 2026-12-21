"use client";

import { useMemo, useState } from "react";
import {
  calculateMaintenance,
  MAINTENANCE_ITEM_LABELS,
  type MaintenanceBasis,
  type MaintenanceField,
  type MaintenanceItemId,
} from "@/lib/calculations/maintenance";
import { unitDefaultsFor } from "@/lib/conversions/units";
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
import { fieldMessages, useCalculatorForm } from "./useCalculatorForm";
import { useFormatters } from "./useFormatters";
import { DISTANCE_OPTIONS, hasNonRequiredErrors, lines, missingFields } from "./shared";

interface ItemConfig {
  id: MaintenanceItemId;
  bases: readonly MaintenanceBasis[];
  defaultBasis: MaintenanceBasis;
  hint?: string;
}

const ITEMS: readonly ItemConfig[] = [
  { id: "oil", bases: ["months", "distance"], defaultBasis: "months" },
  {
    id: "tyres",
    bases: ["distance", "months"],
    defaultBasis: "distance",
    hint: "Cost of a full set.",
  },
  { id: "brakes", bases: ["distance", "months"], defaultBasis: "distance" },
  { id: "battery", bases: ["months", "distance"], defaultBasis: "months" },
  {
    id: "fluids",
    bases: ["months", "distance"],
    defaultBasis: "months",
    hint: "Coolant, brake fluid, air and cabin filters.",
  },
  { id: "inspection", bases: ["months", "distance"], defaultBasis: "months" },
  {
    id: "repairs",
    bases: ["annual"],
    defaultBasis: "annual",
    hint: "A cushion for unexpected repairs.",
  },
  { id: "other", bases: ["annual"], defaultBasis: "annual", hint: "Wipers, bulbs, detailing…" },
];

const FIELDS = [
  "annualDistance",
  ...ITEMS.flatMap((i) => [
    `${i.id}.cost` as const,
    `${i.id}.frequencyMonths` as const,
    `${i.id}.intervalDistance` as const,
  ]),
] as MaintenanceField[];

const LABELS: Partial<Record<MaintenanceField, string>> = { annualDistance: "Annual distance" };
for (const i of ITEMS) {
  LABELS[`${i.id}.cost`] = `${MAINTENANCE_ITEM_LABELS[i.id]} cost`;
  LABELS[`${i.id}.frequencyMonths`] = `${MAINTENANCE_ITEM_LABELS[i.id]} frequency`;
  LABELS[`${i.id}.intervalDistance`] = `${MAINTENANCE_ITEM_LABELS[i.id]} interval`;
}

const unitsForSystem = (system: "metric" | "us") => ({
  distance: unitDefaultsFor(system).distance,
});

const BINDINGS = {
  distance: {
    dimension: "distance",
    fields: ["annualDistance", ...ITEMS.map((i) => `${i.id}.intervalDistance` as const)],
  },
} as const;

const DEFAULT_BASES = Object.fromEntries(ITEMS.map((i) => [i.id, i.defaultBasis])) as Record<
  MaintenanceItemId,
  MaintenanceBasis
>;

const COMMON: Partial<Record<MaintenanceField, string>> = {
  "oil.cost": "90",
  "oil.frequencyMonths": "12",
  "tyres.cost": "700",
  "brakes.cost": "350",
  "battery.cost": "180",
  "battery.frequencyMonths": "60",
  "fluids.cost": "120",
  "fluids.frequencyMonths": "24",
  "inspection.cost": "60",
  "inspection.frequencyMonths": "12",
  "repairs.cost": "400",
  "other.cost": "100",
};
const EXAMPLES = {
  metric: {
    ...COMMON,
    annualDistance: "15000",
    "tyres.intervalDistance": "50000",
    "brakes.intervalDistance": "40000",
  },
  us: {
    ...COMMON,
    annualDistance: "12000",
    "tyres.intervalDistance": "45000",
    "brakes.intervalDistance": "30000",
  },
};

const BASIS_LABEL: Record<MaintenanceBasis, string> = {
  months: "By time",
  distance: "By distance",
  annual: "Per year",
};

type Period = "monthly" | "annual";

export function MaintenanceCalculator() {
  const form = useCalculatorForm({
    fields: FIELDS,
    initialUnits: unitsForSystem("metric"),
    bindings: BINDINGS,
    unitsForSystem,
  });
  const [bases, setBases] = useState(DEFAULT_BASES);
  const [period, setPeriod] = useState<Period>("monthly");
  const f = useFormatters();
  const { numbers, units } = form;
  const dist = units.distance;

  const outcome = useMemo(
    () =>
      calculateMaintenance({
        annualDistance: numbers.annualDistance,
        distanceUnit: dist,
        items: ITEMS.map((i) => ({
          id: i.id,
          basis: bases[i.id],
          cost: numbers[`${i.id}.cost`],
          frequencyMonths: numbers[`${i.id}.frequencyMonths`],
          intervalDistance: numbers[`${i.id}.intervalDistance`],
        })),
      }),
    [numbers, dist, bases],
  );
  const { errors, warnings } = fieldMessages(form, outcome);
  const r = outcome.ok ? outcome.result : null;
  const hasAnyItem = r ? r.lines.length > 0 || r.notIncluded.length > 0 : false;
  const ready = outcome.ok && !form.hasParseErrors && hasAnyItem;

  const field = (name: MaintenanceField) => ({
    value: form.values[name],
    onChange: (v: string) => form.setValue(name, v),
    onBlur: () => form.touch(name),
    error: errors[name],
    warning: warnings[name],
  });

  const describe = (id: MaintenanceItemId) => {
    const basis = bases[id];
    if (basis === "months") return `every ${f.num(numbers[`${id}.frequencyMonths`] ?? 0)} months`;
    if (basis === "distance")
      return `every ${f.num(numbers[`${id}.intervalDistance`] ?? 0, 0)} ${dist}`;
    return "per year";
  };

  const copyText =
    ready && r
      ? lines(
          "CarMetric — Maintenance budget",
          `Monthly budget: ${f.money(r.monthlyBudget)}`,
          `Annual budget: ${f.money(r.annualBudget)}`,
          ...r.lines.map(
            (l) =>
              `  ${MAINTENANCE_ITEM_LABELS[l.id]}: ${f.money(l.annual)}/year (${f.money(l.eventCost)} ${describe(l.id)})`,
          ),
          r.notIncluded.length > 0 &&
            `Not included (needs annual distance): ${r.notIncluded.map((n) => MAINTENANCE_ITEM_LABELS[n.id]).join(", ")}`,
          "Budgeting estimate only — not a service schedule or mechanical diagnosis.",
        )
      : null;

  const reset = () => {
    form.reset();
    setBases(DEFAULT_BASES);
  };
  const loadExample = () => {
    form.load(EXAMPLES);
    setBases(DEFAULT_BASES);
  };

  return (
    <CalculatorShell
      calculator="maintenance"
      title="Maintenance budget"
      note={form.note}
      onReset={reset}
      onLoadExample={loadExample}
      copyText={copyText}
      announcement={
        ready && r
          ? `Maintenance budget ${f.money(r.monthlyBudget)} per month, ${f.money(r.annualBudget)} per year`
          : ""
      }
      form={
        <>
          <CalculatorFormSection
            title="Your driving"
            description="Only needed for items you budget by distance."
          >
            <NumberField
              label="Distance per year"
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
          </CalculatorFormSection>
          <CalculatorFormSection
            title="Service items"
            description="Enter what each job costs you and how often you expect it. Use your owner’s manual and your garage’s quotes — CarMetric does not supply service intervals. Leave an item empty to skip it."
          >
            {ITEMS.map((item) => {
              const basis = bases[item.id];
              const label = MAINTENANCE_ITEM_LABELS[item.id];
              return (
                <fieldset
                  key={item.id}
                  className="grid gap-4 rounded-[var(--radius-control)] border border-line p-4 sm:col-span-2 sm:grid-cols-2"
                >
                  <legend className="px-1 font-semibold text-ink">{label}</legend>
                  {item.bases.length > 1 && (
                    <div className="sm:col-span-2">
                      <SegmentedUnitControl
                        legend={`How ${label.toLowerCase()} recurs`}
                        hideLegend
                        value={basis}
                        options={item.bases.map((b) => ({ value: b, label: BASIS_LABEL[b] }))}
                        onChange={(b) => setBases((prev) => ({ ...prev, [item.id]: b }))}
                      />
                    </div>
                  )}
                  <NumberField
                    label={basis === "annual" ? "Amount per year" : "Cost each time"}
                    prefix={f.symbol}
                    hint={item.hint}
                    {...field(`${item.id}.cost`)}
                  />
                  {basis === "months" && (
                    <NumberField
                      label="Every"
                      optionalLabel="needed with a cost"
                      {...field(`${item.id}.frequencyMonths`)}
                      suffix={<UnitText>months</UnitText>}
                    />
                  )}
                  {basis === "distance" && (
                    <NumberField
                      label="Every"
                      optionalLabel="needed with a cost"
                      {...field(`${item.id}.intervalDistance`)}
                      suffix={<UnitText>{dist}</UnitText>}
                    />
                  )}
                </fieldset>
              );
            })}
          </CalculatorFormSection>
        </>
      }
      result={
        ready && r ? (
          <>
            <div className="print:hidden">
              <SegmentedUnitControl
                legend="Planning period"
                value={period}
                onChange={setPeriod}
                options={[
                  { value: "monthly", label: "Monthly" },
                  { value: "annual", label: "Annual" },
                ]}
              />
            </div>
            <ResultSummaryCard
              label={period === "monthly" ? "Set aside each month" : "Budget per year"}
              value={f.money(period === "monthly" ? r.monthlyBudget : r.annualBudget)}
              sub={
                period === "monthly"
                  ? `${f.money(r.annualBudget)} per year`
                  : `${f.money(r.monthlyBudget)} per month`
              }
            />
            <StatGrid
              items={[
                { label: "Items included", value: String(r.lines.length) },
                ...(r.costPerDistanceUnit !== undefined
                  ? [{ label: `Per ${dist} driven`, value: f.unitPrice(r.costPerDistanceUnit) }]
                  : []),
              ]}
            />
            {r.notIncluded.length > 0 && (
              <WarningList
                warnings={[
                  `Not included — add your annual distance to estimate: ${r.notIncluded
                    .map((n) => MAINTENANCE_ITEM_LABELS[n.id])
                    .join(", ")}.`,
                ]}
              />
            )}
            <WarningList warnings={outcome.warnings.map((w) => w.message)} />
            <BreakdownList
              title={period === "monthly" ? "Per month, by item" : "Per year, by item"}
              items={r.lines.map((l) => ({
                label: MAINTENANCE_ITEM_LABELS[l.id],
                value: f.money(period === "monthly" ? l.monthly : l.annual),
                share: r.annualBudget > 0 ? l.annual / r.annualBudget : 0,
                note:
                  l.basis === "annual"
                    ? "Annual amount"
                    : `${f.money(l.eventCost)} ${describe(l.id)}, ${
                        Math.abs(l.eventsPerYear - 1) < 1e-9
                          ? "once a year"
                          : `about ${f.num(l.eventsPerYear, 2)} times a year`
                      }`,
              }))}
            />
            <FormulaDisclosure>
              <FormulaLine>By time: annual cost = cost × 12 ÷ months between services.</FormulaLine>
              <FormulaLine>
                By distance: annual cost = cost × annual distance ÷ distance between services.
              </FormulaLine>
              <FormulaLine>
                Per year amounts are used as entered, never annualised twice.
              </FormulaLine>
              <FormulaLine>
                Monthly budget = {f.money(r.annualBudget)} ÷ 12 = {f.money(r.monthlyBudget)}
              </FormulaLine>
            </FormulaDisclosure>
            <p className="text-sm text-muted">
              Actual intervals depend on manufacturer guidance, driving conditions, vehicle age and
              use. This is a budgeting estimate, not a service schedule or mechanical diagnosis.
            </p>
            <PrintInputs
              items={r.lines.map((l) => ({
                label: MAINTENANCE_ITEM_LABELS[l.id],
                value: `${f.money(l.eventCost)} ${describe(l.id)}`,
              }))}
            />
          </>
        ) : (
          <EmptyResultState
            missing={
              outcome.ok && !hasAnyItem
                ? ["At least one item cost"]
                : missingFields(outcome, LABELS)
            }
            hasErrors={hasNonRequiredErrors(outcome, Object.keys(form.parseErrors).length)}
            onLoadExample={loadExample}
          />
        )
      }
    />
  );
}
