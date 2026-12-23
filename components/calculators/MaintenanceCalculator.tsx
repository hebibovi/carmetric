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
import { useT } from "@/lib/i18n/client";
import type { Msg, MsgKey } from "@/lib/i18n/translate";
import { DISTANCE_OPTIONS, hasNonRequiredErrors, lines, missingFields } from "./shared";

interface ItemConfig {
  id: MaintenanceItemId;
  bases: readonly MaintenanceBasis[];
  defaultBasis: MaintenanceBasis;
  hint?: MsgKey;
}

const ITEMS: readonly ItemConfig[] = [
  { id: "oil", bases: ["months", "distance"], defaultBasis: "months" },
  {
    id: "tyres",
    bases: ["months", "distance"],
    defaultBasis: "distance",
    hint: "Cost of a full set.",
  },
  { id: "brakes", bases: ["months", "distance"], defaultBasis: "distance" },
  { id: "battery", bases: ["months", "distance"], defaultBasis: "months" },
  {
    id: "fluids",
    bases: ["months", "distance"],
    defaultBasis: "months",
  },
  { id: "inspection", bases: ["months", "distance"], defaultBasis: "months" },
  {
    id: "repairs",
    bases: ["annual"],
    defaultBasis: "annual",
  },
  { id: "other", bases: ["annual"], defaultBasis: "annual" },
];

const FIELDS = [
  "annualDistance",
  ...ITEMS.flatMap((i) => [
    `${i.id}.cost` as const,
    `${i.id}.frequencyMonths` as const,
    `${i.id}.intervalDistance` as const,
  ]),
] as MaintenanceField[];

const LABELS: Partial<Record<MaintenanceField, MsgKey | Msg>> = {
  annualDistance: "Annual distance",
};
for (const i of ITEMS) {
  const params = { item: { key: MAINTENANCE_ITEM_LABELS[i.id] } };
  LABELS[`${i.id}.cost`] = { key: "{item} cost", params };
  LABELS[`${i.id}.frequencyMonths`] = { key: "{item} frequency", params };
  LABELS[`${i.id}.intervalDistance`] = { key: "{item} interval", params };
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

const BASIS_LABEL: Record<MaintenanceBasis, MsgKey> = {
  months: "By time",
  distance: "By distance",
  annual: "Per year",
};

/** One item starts open, to show what a row holds. */
const FIRST_OPEN: ReadonlySet<MaintenanceItemId> = new Set(["oil"]);

type Period = "monthly" | "annual";

export function MaintenanceCalculator() {
  const form = useCalculatorForm({
    fields: FIELDS,
    initialUnits: unitsForSystem("metric"),
    bindings: BINDINGS,
    unitsForSystem,
  });
  const [bases, setBases] = useState(DEFAULT_BASES);
  const [opened, setOpened] = useState<ReadonlySet<MaintenanceItemId>>(FIRST_OPEN);
  const [period, setPeriod] = useState<Period>("monthly");
  const f = useFormatters();
  const t = useT();
  const { numbers, units } = form;
  const dist = units.distance;
  const du = t(dist);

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
  const { errors, warnings } = fieldMessages(form, outcome, t);
  const r = outcome.ok ? outcome.result : null;
  const headlineLabel = t(period === "monthly" ? "Set aside each month" : "Budget per year");
  const headlineValue = (b: { monthlyBudget: number; annualBudget: number }) =>
    f.money(period === "monthly" ? b.monthlyBudget : b.annualBudget);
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
    if (basis === "months")
      return t("every {n} months", { n: f.num(numbers[`${id}.frequencyMonths`] ?? 0) });
    if (basis === "distance")
      return t("every {distance}", {
        distance: `${f.num(numbers[`${id}.intervalDistance`] ?? 0, 0)} ${du}`,
      });
    return t("per year");
  };

  const setOpen = (id: MaintenanceItemId, open: boolean) =>
    setOpened((prev) => {
      if (prev.has(id) === open) return prev;
      const next = new Set(prev);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  const incomplete = (id: MaintenanceItemId) =>
    Object.keys(form.parseErrors).some((k) => k.startsWith(`${id}.`)) ||
    (!outcome.ok && outcome.errors.some((e) => e.field.startsWith(`${id}.`)));
  /** What a closed row says about its item. */
  const summary = (id: MaintenanceItemId) => {
    if (incomplete(id)) return t("Incomplete");
    const cost = numbers[`${id}.cost`];
    return cost === undefined ? t("Not added") : `${f.money(cost)}, ${describe(id)}`;
  };

  const notIncluded = (r?.notIncluded ?? [])
    .map((n) => t(MAINTENANCE_ITEM_LABELS[n.id]))
    .join(", ");

  const copyText =
    ready && r
      ? lines(
          t("CarMetric — Maintenance budget"),
          `${t("Monthly budget")}: ${f.money(r.monthlyBudget)}`,
          `${t("Annual budget")}: ${f.money(r.annualBudget)}`,
          ...r.lines.map(
            (l) =>
              `  ${t(MAINTENANCE_ITEM_LABELS[l.id])}: ${f.money(l.annual)} ${t("per year")} (${f.money(l.eventCost)} ${describe(l.id)})`,
          ),
          r.notIncluded.length > 0 &&
            t("Not included (needs annual distance): {items}", { items: notIncluded }),
          t("Budgeting estimate only — not a service schedule or mechanical diagnosis."),
        )
      : null;

  const sheet = () => ({
    title: t("CarMetric — Maintenance budget"),
    sections: [
      {
        title: t("Inputs used"),
        rows: [
          ...(numbers.annualDistance === undefined
            ? []
            : [{ label: t("Distance per year"), value: numbers.annualDistance, unit: du }]),
          ...(r?.lines ?? []).map((l) =>
            f.moneyRow(t(MAINTENANCE_ITEM_LABELS[l.id]), l.eventCost, ` ${describe(l.id)}`),
          ),
        ],
      },
      {
        title: t("Result"),
        rows: r
          ? [
              f.moneyRow(t("Monthly budget"), r.monthlyBudget),
              f.moneyRow(t("Annual budget"), r.annualBudget),
            ]
          : [],
      },
      {
        title: t("Per year, by item"),
        rows: (r?.lines ?? []).map((l) => f.moneyRow(t(MAINTENANCE_ITEM_LABELS[l.id]), l.annual)),
      },
    ],
    note: r?.notIncluded.length
      ? t("Not included (needs annual distance): {items}", { items: notIncluded })
      : t("Budgeting estimate only — not a service schedule or mechanical diagnosis."),
  });

  const reset = () => {
    form.reset();
    setOpened(FIRST_OPEN);
    setBases(DEFAULT_BASES);
  };
  const loadExample = () => {
    form.load(EXAMPLES);
    setOpened(new Set());
    setBases(DEFAULT_BASES);
  };

  return (
    <CalculatorShell
      calculator="maintenance"
      title={t("Maintenance budget")}
      note={form.note}
      onReset={reset}
      onLoadExample={loadExample}
      copyText={copyText}
      sheet={sheet}
      headline={ready && r ? { label: headlineLabel, value: headlineValue(r) } : null}
      announcement={
        ready && r
          ? t("Maintenance budget {monthly} per month, {annual} per year", {
              monthly: f.money(r.monthlyBudget),
              annual: f.money(r.annualBudget),
            })
          : ""
      }
      form={
        <>
          <CalculatorFormSection title={t("Your driving")}>
            <NumberField
              label={t("Distance per year")}
              {...field("annualDistance")}
              suffix={
                <InlineUnitSelect
                  label={t("Distance unit")}
                  value={dist}
                  options={t.options(form.unitOptions(DISTANCE_OPTIONS))}
                  onChange={(u) => form.setUnit("distance", u)}
                />
              }
            />
          </CalculatorFormSection>
          <CalculatorFormSection title={t("Service items")}>
            <div className="rounded-[var(--radius-control)] border border-line sm:col-span-2">
              {ITEMS.map((item) => {
                const basis = bases[item.id];
                const label = t(MAINTENANCE_ITEM_LABELS[item.id]);
                return (
                  <details
                    key={item.id}
                    className="group border-b border-line last:border-b-0"
                    open={opened.has(item.id)}
                    onToggle={(e) => setOpen(item.id, e.currentTarget.open)}
                  >
                    <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                      <span className="flex grow flex-col sm:flex-row sm:items-baseline sm:justify-between sm:gap-x-4">
                        <span className="font-semibold text-ink">{label}</span>
                        <span
                          className={`tabular text-[0.95rem] ${incomplete(item.id) ? "text-danger" : "text-muted"}`}
                        >
                          {summary(item.id)}
                        </span>
                      </span>
                      <span aria-hidden="true" className="text-muted group-open:rotate-45">
                        +
                      </span>
                    </summary>
                    <fieldset className="field-grid grid gap-4 px-4 pt-1 pb-5 sm:grid-cols-2">
                      <legend className="sr-only">{label}</legend>
                      {item.bases.length > 1 && (
                        <div className="sm:col-span-2">
                          <SegmentedUnitControl
                            legend={t("{item}: how it recurs", { item: label })}
                            hideLegend
                            value={basis}
                            options={item.bases.map((b) => ({
                              value: b,
                              label: t(BASIS_LABEL[b]),
                            }))}
                            onChange={(b) => setBases((prev) => ({ ...prev, [item.id]: b }))}
                          />
                        </div>
                      )}
                      <NumberField
                        label={basis === "annual" ? t("Amount per year") : t("Cost each time")}
                        currency={f.symbol}
                        optionalLabel=""
                        hint={item.hint && t(item.hint)}
                        {...field(`${item.id}.cost`)}
                      />
                      {basis === "months" && (
                        <NumberField
                          label={t("Every")}
                          optionalLabel=""
                          {...field(`${item.id}.frequencyMonths`)}
                          suffix={<UnitText>{t("months")}</UnitText>}
                        />
                      )}
                      {basis === "distance" && (
                        <NumberField
                          label={t("Every")}
                          optionalLabel=""
                          {...field(`${item.id}.intervalDistance`)}
                          suffix={<UnitText>{du}</UnitText>}
                        />
                      )}
                    </fieldset>
                  </details>
                );
              })}
            </div>
          </CalculatorFormSection>
        </>
      }
      result={
        ready && r ? (
          <>
            <div className="print:hidden">
              <SegmentedUnitControl
                legend={t("Planning period")}
                value={period}
                onChange={setPeriod}
                options={[
                  { value: "monthly", label: t("Monthly") },
                  { value: "annual", label: t("Annual") },
                ]}
              />
            </div>
            <ResultSummaryCard
              label={headlineLabel}
              value={headlineValue(r)}
              sub={
                period === "monthly"
                  ? `${f.money(r.annualBudget)} ${t("per year")}`
                  : `${f.money(r.monthlyBudget)} ${t("per month")}`
              }
            />
            {r.costPerDistanceUnit !== undefined && (
              <StatGrid
                items={[
                  {
                    label: t("Per {unit} driven", { unit: du }),
                    value: f.unitPrice(r.costPerDistanceUnit),
                  },
                ]}
              />
            )}
            {r.notIncluded.length > 0 && (
              <WarningList
                warnings={[
                  t("Not included — add your annual distance to estimate: {items}.", {
                    items: notIncluded,
                  }),
                ]}
              />
            )}
            <WarningList warnings={outcome.warnings.map((w) => t(w.text))} />
            <BreakdownList
              title={period === "monthly" ? t("Per month, by item") : t("Per year, by item")}
              items={r.lines.map((l) => ({
                label: t(MAINTENANCE_ITEM_LABELS[l.id]),
                value: f.money(period === "monthly" ? l.monthly : l.annual),
                share: r.annualBudget > 0 ? l.annual / r.annualBudget : 0,
              }))}
            />
            <FormulaDisclosure>
              <FormulaLine>
                {t("By time: annual cost = cost × 12 ÷ months between services.")}
              </FormulaLine>
              <FormulaLine>
                {t(
                  "By distance: annual cost = cost × annual distance ÷ distance between services.",
                )}
              </FormulaLine>
              <FormulaLine>
                {t("Per year amounts are used as entered, never annualised twice.")}
              </FormulaLine>
              <FormulaLine>
                {t("Monthly budget = {annual} ÷ 12 = {monthly}", {
                  annual: f.money(r.annualBudget),
                  monthly: f.money(r.monthlyBudget),
                })}
              </FormulaLine>
            </FormulaDisclosure>
            <PrintInputs
              items={r.lines.map((l) => ({
                label: t(MAINTENANCE_ITEM_LABELS[l.id]),
                value: `${f.money(l.eventCost)} ${describe(l.id)}`,
              }))}
            />
          </>
        ) : (
          <EmptyResultState
            missing={
              outcome.ok && !hasAnyItem
                ? [t("At least one item cost")]
                : missingFields(outcome, LABELS, t)
            }
            hasErrors={hasNonRequiredErrors(outcome, Object.keys(form.parseErrors).length)}
          />
        )
      }
    />
  );
}
