import type { MsgKey } from "@/lib/i18n/translate";
import { type DistanceUnit, toKm } from "@/lib/conversions/units";
import { type CalcOutcome, Validator } from "@/lib/validation/validator";

/** How an item's cost recurs. Each item uses exactly one basis to avoid double counting. */
export type MaintenanceBasis = "months" | "distance" | "annual";

export type MaintenanceItemId =
  "oil" | "tyres" | "brakes" | "battery" | "fluids" | "inspection" | "repairs" | "other";

export interface MaintenanceItemInput {
  id: MaintenanceItemId;
  /** Cost per event, or annual amount when basis is "annual". Empty = item not used. */
  cost: number | undefined;
  basis: MaintenanceBasis;
  /** Months between events (basis "months"). */
  frequencyMonths: number | undefined;
  /** Distance between events in the shared distance unit (basis "distance"). */
  intervalDistance: number | undefined;
}

export interface MaintenanceInput {
  /** Optional. Needed only for distance-based items. */
  annualDistance: number | undefined;
  distanceUnit: DistanceUnit;
  items: MaintenanceItemInput[];
}

export type MaintenanceField =
  | "annualDistance"
  | `${MaintenanceItemId}.cost`
  | `${MaintenanceItemId}.frequencyMonths`
  | `${MaintenanceItemId}.intervalDistance`;

export interface MaintenanceLine {
  id: MaintenanceItemId;
  basis: MaintenanceBasis;
  eventCost: number;
  /** Expected events per year (1 for annual amounts). */
  eventsPerYear: number;
  annual: number;
  monthly: number;
}

export type ExclusionReason = "missing_annual_distance";

export interface MaintenanceExclusion {
  id: MaintenanceItemId;
  reason: ExclusionReason;
}

export interface MaintenanceResult {
  annualBudget: number;
  monthlyBudget: number;
  /** Budget per km or mile driven; undefined without annual distance. */
  costPerDistanceUnit: number | undefined;
  lines: MaintenanceLine[];
  /** Items with a cost that could not be estimated (e.g. distance-based without annual distance). */
  notIncluded: MaintenanceExclusion[];
  /** Item ids that were left empty and therefore not part of the budget. */
  emptyItems: MaintenanceItemId[];
}

export const MAINTENANCE_ITEM_LABELS = {
  oil: "Oil & filter service",
  tyres: "Tyres",
  brakes: "Brake service",
  battery: "12 V battery",
  fluids: "Fluids & filters",
  inspection: "Inspection / registration service",
  repairs: "Repairs contingency",
  other: "Other maintenance",
} as const satisfies Record<MaintenanceItemId, MsgKey>;

export function calculateMaintenance(
  input: MaintenanceInput,
): CalcOutcome<MaintenanceResult, MaintenanceField> {
  const v = new Validator<MaintenanceField>();
  const annualDistance = v.optionalPositive(
    "annualDistance",
    input.annualDistance,
    "Annual distance",
  );
  const annualDistanceKm =
    annualDistance !== undefined ? toKm(annualDistance, input.distanceUnit) : undefined;

  const lines: MaintenanceLine[] = [];
  const notIncluded: MaintenanceExclusion[] = [];
  const emptyItems: MaintenanceItemId[] = [];

  for (const item of input.items) {
    const params = { item: { key: MAINTENANCE_ITEM_LABELS[item.id] } };
    const cost = v.optionalNonNegative(`${item.id}.cost`, item.cost, {
      key: "{item} cost",
      params,
    });
    if (item.cost === undefined) {
      emptyItems.push(item.id);
      continue;
    }
    if (cost === undefined) continue;

    if (item.basis === "annual") {
      lines.push({
        id: item.id,
        basis: "annual",
        eventCost: cost,
        eventsPerYear: 1,
        annual: cost,
        monthly: cost / 12,
      });
      continue;
    }

    if (item.basis === "months") {
      const freq = v.positive(`${item.id}.frequencyMonths`, item.frequencyMonths, {
        key: "{item} frequency",
        params,
      });
      if (freq === undefined) continue;
      const annual = (cost * 12) / freq;
      lines.push({
        id: item.id,
        basis: "months",
        eventCost: cost,
        eventsPerYear: 12 / freq,
        annual,
        monthly: annual / 12,
      });
      continue;
    }

    // distance basis
    const interval = v.positive(`${item.id}.intervalDistance`, item.intervalDistance, {
      key: "{item} interval",
      params,
    });
    if (interval === undefined) continue;
    if (annualDistanceKm === undefined) {
      if (!v.hasError("annualDistance")) {
        notIncluded.push({ id: item.id, reason: "missing_annual_distance" });
      }
      continue;
    }
    const intervalKm = toKm(interval, input.distanceUnit);
    const eventsPerYear = annualDistanceKm / intervalKm;
    const annual = cost * eventsPerYear;
    lines.push({
      id: item.id,
      basis: "distance",
      eventCost: cost,
      eventsPerYear,
      annual,
      monthly: annual / 12,
    });
  }

  if (!v.valid) return v.fail();

  const annualBudget = lines.reduce((acc, line) => acc + line.annual, 0);
  return v.succeed({
    annualBudget,
    monthlyBudget: annualBudget / 12,
    costPerDistanceUnit: annualDistance !== undefined ? annualBudget / annualDistance : undefined,
    lines,
    notIncluded,
    emptyItems,
  });
}
