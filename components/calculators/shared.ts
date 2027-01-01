type Option<T extends string> = { value: T; label: MsgKey };

import type { Msg, MsgKey, Translate } from "@/lib/i18n/translate";
import type {
  ConsumptionUnit,
  DistanceUnit,
  EvEfficiencyUnit,
  VolumeUnit,
} from "@/lib/conversions/units";
import type { CalcOutcome } from "@/lib/validation/validator";

/** Whether the distance is driven once or there and back. */
export type Way = "one" | "return";
export const WAY_OPTIONS: { value: Way; label: MsgKey }[] = [
  { value: "one", label: "One way" },
  { value: "return", label: "Round trip" },
];

export const DISTANCE_OPTIONS: readonly Option<DistanceUnit>[] = [
  { value: "km", label: "km" },
  { value: "mi", label: "mi" },
];

export const CONSUMPTION_OPTIONS: readonly Option<ConsumptionUnit>[] = [
  { value: "L/100km", label: "L/100 km" },
  { value: "km/L", label: "km/L" },
  { value: "mpg", label: "MPG (US)" },
];

export const PRICE_VOLUME_OPTIONS: readonly Option<VolumeUnit>[] = [
  { value: "L", label: "per litre" },
  { value: "gal", label: "per US gal" },
];

export const EV_EFFICIENCY_OPTIONS: readonly Option<EvEfficiencyUnit>[] = [
  { value: "kWh/100km", label: "kWh/100 km" },
  { value: "km/kWh", label: "km/kWh" },
  { value: "mi/kWh", label: "mi/kWh" },
  { value: "kWh/100mi", label: "kWh/100 mi" },
];

export const VOLUME_PER: Record<VolumeUnit, MsgKey> = { L: "per litre", gal: "per US gallon" };
export const VOLUME_SHORT: Record<VolumeUnit, MsgKey> = { L: "L", gal: "gal" };

/** Labels of required fields that are still empty, for the empty-result state. */
export function missingFields<F extends string, R>(
  outcome: CalcOutcome<R, F>,
  labels: Partial<Record<F, MsgKey | Msg>>,
  t: Translate,
): string[] {
  if (outcome.ok) return [];
  return outcome.errors
    .filter((e) => e.code === "required")
    .map((e) => {
      const label = labels[e.field];
      return label ? t(label) : e.field;
    });
}

export function hasNonRequiredErrors<R, F extends string>(
  outcome: CalcOutcome<R, F>,
  parseErrorCount: number,
): boolean {
  if (parseErrorCount > 0) return true;
  return !outcome.ok && outcome.errors.some((e) => e.code !== "required");
}

/** Joins non-empty lines for clipboard text. */
export function lines(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join("\n");
}
