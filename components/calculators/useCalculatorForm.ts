"use client";

import { useCallback, useMemo, useState } from "react";
import {
  convertConsumption,
  convertDistance,
  convertEvEfficiency,
  convertPricePerVolume,
  type ConsumptionUnit,
  type DistanceUnit,
  type EvEfficiencyUnit,
  type UnitSystem,
  UNIT_LABELS,
  type VolumeUnit,
} from "@/lib/conversions/units";
import { toInputString } from "@/lib/formatting/format";
import { parseStrictNumber } from "@/lib/validation/parse";
import type { CalcOutcome, FieldIssue } from "@/lib/validation/validator";
import { usePreferences } from "@/lib/storage/preferences";

/** What a unit selector measures, which decides how bound field values are converted. */
export type UnitDimension = "distance" | "pricePerVolume" | "consumption" | "evEfficiency";

type AnyUnit = DistanceUnit | VolumeUnit | ConsumptionUnit | EvEfficiencyUnit;

function convertValue(dimension: UnitDimension, value: number, from: string, to: string): number {
  switch (dimension) {
    case "distance":
      return convertDistance(value, from as DistanceUnit, to as DistanceUnit);
    case "pricePerVolume":
      return convertPricePerVolume(value, from as VolumeUnit, to as VolumeUnit);
    case "consumption":
      return convertConsumption(value, from as ConsumptionUnit, to as ConsumptionUnit);
    case "evEfficiency":
      return convertEvEfficiency(value, from as EvEfficiencyUnit, to as EvEfficiencyUnit);
  }
}

function unitLabel(unit: string): string {
  return (UNIT_LABELS as Record<string, string>)[unit] ?? unit;
}

export interface UnitBinding<F extends string> {
  dimension: UnitDimension;
  /** Fields whose values are expressed in this unit and must be converted on change. */
  fields: readonly F[];
}

export interface CalculatorFormConfig<F extends string, U extends Record<string, AnyUnit>> {
  fields: readonly F[];
  /** Units used before preferences are known (server render). */
  initialUnits: U;
  bindings: { [K in keyof U]: UnitBinding<F> };
  /** Maps the global unit-system preference to this calculator's units. */
  unitsForSystem: (system: UnitSystem) => U;
  /** Optional non-empty initial values (e.g. a field that explicitly defaults). */
  initialValues?: Partial<Record<F, string>>;
}

function emptyValues<F extends string>(fields: readonly F[], initial?: Partial<Record<F, string>>) {
  const out = {} as Record<F, string>;
  for (const f of fields) out[f] = initial?.[f] ?? "";
  return out;
}

/** Converts every bound field from `from` units to `to` units. Invalid values are left untouched. */
function convertAll<F extends string, U extends Record<string, AnyUnit>>(
  values: Record<F, string>,
  from: U,
  to: U,
  bindings: { [K in keyof U]: UnitBinding<F> },
): { values: Record<F, string>; changed: string[] } {
  const next = { ...values };
  const changed: string[] = [];
  for (const key of Object.keys(bindings) as (keyof U)[]) {
    if (from[key] === to[key]) continue;
    const binding = bindings[key];
    let convertedAny = false;
    for (const field of binding.fields) {
      const parsed = parseStrictNumber(values[field]);
      if (parsed.kind !== "number") continue;
      const reciprocal =
        binding.dimension === "consumption" || binding.dimension === "evEfficiency";
      if (reciprocal && parsed.value <= 0) continue;
      next[field] = toInputString(
        convertValue(binding.dimension, parsed.value, from[key], to[key]),
      );
      convertedAny = true;
    }
    if (convertedAny) changed.push(`${unitLabel(from[key])} to ${unitLabel(to[key])}`);
  }
  return { values: next, changed };
}

export function useCalculatorForm<F extends string, U extends Record<string, AnyUnit>>(
  config: CalculatorFormConfig<F, U>,
) {
  const { fields, initialUnits, bindings, unitsForSystem, initialValues } = config;
  const { unitSystem } = usePreferences();

  const [values, setValues] = useState(() => emptyValues(fields, initialValues));
  const [units, setUnits] = useState<U>(initialUnits);
  const [touched, setTouched] = useState<Partial<Record<F, boolean>>>({});
  const [note, setNote] = useState("");
  const [syncedSystem, setSyncedSystem] = useState<UnitSystem>("metric");

  // Follow the global unit-system preference (also applied once after hydration).
  // Adjusting state during render is React's recommended pattern for derived resets.
  if (syncedSystem !== unitSystem) {
    setSyncedSystem(unitSystem);
    const target = unitsForSystem(unitSystem);
    const { values: converted, changed } = convertAll(values, units, target, bindings);
    setUnits(target);
    setValues(converted);
    if (changed.length) setNote(`Converted entered values from ${changed.join(", ")}.`);
  }

  const setValue = useCallback((field: F, raw: string) => {
    setValues((prev) => ({ ...prev, [field]: raw }));
    setNote("");
  }, []);

  const touch = useCallback((field: F) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }, []);

  const setUnit = useCallback(
    <K extends keyof U>(key: K, unit: U[K]) => {
      if (units[key] === unit) return;
      const target = { ...units, [key]: unit };
      const { values: converted, changed } = convertAll(values, units, target, bindings);
      setUnits(target);
      setValues(converted);
      setNote(
        changed.length
          ? `Converted entered values from ${changed.join(", ")}.`
          : `Now using ${unitLabel(unit)}.`,
      );
    },
    [units, values, bindings],
  );

  const reset = useCallback(() => {
    setValues(emptyValues(fields, initialValues));
    setTouched({});
    setUnits(unitsForSystem(unitSystem));
    setNote("Form cleared.");
  }, [fields, initialValues, unitsForSystem, unitSystem]);

  /** Fill the form with the illustrative example for the active unit system. */
  const load = useCallback(
    (examples: Record<UnitSystem, Partial<Record<F, string>>>) => {
      setValues({ ...emptyValues(fields, initialValues), ...examples[unitSystem] });
      setUnits(unitsForSystem(unitSystem));
      setTouched({});
      setNote("Illustrative example loaded — replace the values with your own.");
    },
    [fields, initialValues, unitsForSystem, unitSystem],
  );

  const parsed = useMemo(() => {
    const numbers = {} as Record<F, number | undefined>;
    const parseErrors: Partial<Record<F, string>> = {};
    for (const f of fields) {
      const res = parseStrictNumber(values[f]);
      if (res.kind === "number") numbers[f] = res.value;
      else {
        numbers[f] = undefined;
        if (res.kind === "invalid") parseErrors[f] = res.message;
      }
    }
    return { numbers, parseErrors };
  }, [fields, values]);

  return {
    values,
    setValue,
    units,
    setUnit,
    touched,
    touch,
    reset,
    load,
    note,
    numbers: parsed.numbers,
    parseErrors: parsed.parseErrors,
    hasParseErrors: Object.keys(parsed.parseErrors).length > 0,
  };
}

export type CalculatorForm<F extends string, U extends Record<string, AnyUnit>> = ReturnType<
  typeof useCalculatorForm<F, U>
>;

/**
 * Merges parse errors and calculation issues into one message per field.
 * Calculation errors for empty fields only show once the field has been touched,
 * so a fresh form is not covered in "required" messages.
 */
export function fieldMessages<F extends string, R>(
  form: {
    values: Record<string, string>;
    touched: Partial<Record<string, boolean>>;
    parseErrors: Partial<Record<string, string>>;
  },
  outcome: CalcOutcome<R, F> | undefined,
): { errors: Partial<Record<F, string>>; warnings: Partial<Record<F, string>> } {
  const errors: Partial<Record<F, string>> = {};
  const warnings: Partial<Record<F, string>> = {};
  for (const [field, message] of Object.entries(form.parseErrors)) {
    if (message) errors[field as F] = message;
  }
  if (outcome && !outcome.ok) {
    for (const issue of outcome.errors) {
      if (errors[issue.field]) continue;
      const raw = form.values[issue.field] ?? "";
      const show = issue.code !== "required" || form.touched[issue.field] || raw.trim() !== "";
      if (show) errors[issue.field] = issue.message;
    }
  }
  if (outcome) {
    for (const w of outcome.warnings as FieldIssue<F>[]) {
      if (!errors[w.field] && !warnings[w.field]) warnings[w.field] = w.message;
    }
  }
  return { errors, warnings };
}
