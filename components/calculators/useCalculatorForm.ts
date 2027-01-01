"use client";

import { useLang, useT } from "@/lib/i18n/client";
import type { Msg, Translate } from "@/lib/i18n/translate";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  convertConsumption,
  convertDistance,
  convertEvEfficiency,
  convertPricePerVolume,
  CONSUMPTION_UNITS,
  type ConsumptionUnit,
  DISTANCE_UNITS,
  type DistanceUnit,
  EV_EFFICIENCY_UNITS,
  type EvEfficiencyUnit,
  type UnitSystem,
  UNIT_LABELS,
  VOLUME_UNITS,
  type VolumeUnit,
} from "@/lib/conversions/units";
import { toInputString } from "@/lib/formatting/format";
import { parseStrictNumber } from "@/lib/validation/parse";
import type { CalcOutcome, FieldIssue } from "@/lib/validation/validator";
import { recall, remember } from "@/lib/storage/kept";
import { useUnitSystem } from "@/lib/storage/useUnitSystem";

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

/** Fields without a unit binding whose values are always far below a thousand. */
const SMALL_FIELDS: ReadonlySet<string> = new Set([
  "apr",
  "downPercent",
  "pricePerKWh",
  "stationPrice",
  "homeShare",
  "electricityPrice",
  "electricConsumption",
]);

function isSmall(field: string, bindings: Record<string, UnitBinding<string>>): boolean {
  return (
    SMALL_FIELDS.has(field) ||
    Object.values(bindings).some((b) => b.dimension !== "distance" && b.fields.includes(field))
  );
}

const UNITS_OF: Record<UnitDimension, readonly AnyUnit[]> = {
  distance: DISTANCE_UNITS,
  pricePerVolume: VOLUME_UNITS,
  consumption: CONSUMPTION_UNITS,
  evEfficiency: EV_EFFICIENCY_UNITS,
};

/** Offered only to readers who chose US units. */
const US_ONLY: ReadonlySet<AnyUnit> = new Set(["gal", "mpg", "mi/kWh", "kWh/100mi"]);

function unitLabel(unit: AnyUnit): Msg {
  return { key: UNIT_LABELS[unit] };
}

export interface UnitBinding<F extends string> {
  dimension: UnitDimension;
  /** Fields whose values are expressed in this unit and must be converted on change. */
  fields: readonly F[];
}

export interface CalculatorFormConfig<F extends string, U extends Record<string, AnyUnit>> {
  /** Name under which the entered values are kept while visiting other pages. */
  id: string;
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

/** Program-written values use the decimal separator the reader is used to. */
function withSeparator(value: string, decimalComma: boolean): string {
  return decimalComma ? value.replace(".", ",") : value;
}

function localised<F extends string, V extends Partial<Record<F, string>>>(
  values: V,
  decimalComma: boolean,
): V {
  if (!decimalComma) return values;
  return Object.fromEntries(
    Object.entries(values).map(([k, v]) => [k, withSeparator(String(v), true)]),
  ) as V;
}

/** Converts every bound field from `from` units to `to` units. Invalid values are left untouched. */
function convertAll<F extends string, U extends Record<string, AnyUnit>>(
  values: Record<F, string>,
  from: U,
  to: U,
  bindings: { [K in keyof U]: UnitBinding<F> },
  decimalComma: boolean,
): { values: Record<F, string>; changed: Msg[] } {
  const next = { ...values };
  const changed: Msg[] = [];
  for (const key of Object.keys(bindings) as (keyof U)[]) {
    if (from[key] === to[key]) continue;
    const binding = bindings[key];
    let convertedAny = false;
    for (const field of binding.fields) {
      const parsed = parseStrictNumber(
        values[field],
        decimalComma,
        binding.dimension !== "distance",
      );
      if (parsed.kind !== "number") continue;
      const reciprocal =
        binding.dimension === "consumption" || binding.dimension === "evEfficiency";
      if (reciprocal && parsed.value <= 0) continue;
      next[field] = withSeparator(
        toInputString(convertValue(binding.dimension, parsed.value, from[key], to[key])),
        decimalComma,
      );
      convertedAny = true;
    }
    if (convertedAny)
      changed.push({
        key: "{from} to {to}",
        params: { from: unitLabel(from[key]), to: unitLabel(to[key]) },
      });
  }
  return { values: next, changed };
}

interface KeptForm<F extends string, U> {
  values: Record<F, string>;
  units: U;
  system: UnitSystem;
  decimalComma: boolean;
}

/** The kept form, made whole: one that came with a link can lack fields or name odd units. */
function restore<F extends string, U extends Record<string, AnyUnit>>(
  config: CalculatorFormConfig<F, U>,
): KeptForm<F, U> | undefined {
  const before = recall<KeptForm<F, U>>(config.id);
  if (!before) return undefined;
  const usual = config.unitsForSystem(before.system);
  const units = Object.entries(usual).map(([key, unit]) => {
    const kept = before.units[key];
    return [key, UNITS_OF[config.bindings[key].dimension].includes(kept) ? kept : unit];
  });
  return {
    ...before,
    values: { ...emptyValues(config.fields), ...pickFields(config.fields, before.values) },
    units: Object.fromEntries(units) as U,
  };
}

function pickFields<F extends string>(fields: readonly F[], from: Partial<Record<F, string>>) {
  return Object.fromEntries(
    fields.filter((f) => Object.hasOwn(from, f)).map((f) => [f, from[f]]),
  ) as Partial<Record<F, string>>;
}

/** Rewrites numbers for a page in another language: 6,5 becomes 6.5 and back. */
function changeSeparator<F extends string>(
  values: Record<F, string>,
  toComma: boolean,
  bindings: Record<string, UnitBinding<string>>,
): Record<F, string> {
  const next = { ...values };
  for (const field of Object.keys(values) as F[]) {
    const parsed = parseStrictNumber(values[field], !toComma, isSmall(field, bindings));
    if (parsed.kind === "number") next[field] = withSeparator(toInputString(parsed.value), toComma);
  }
  return next;
}

export function useCalculatorForm<F extends string, U extends Record<string, AnyUnit>>(
  config: CalculatorFormConfig<F, U>,
) {
  const { id, fields, initialUnits, bindings, unitsForSystem, initialValues } = config;
  const unitSystem = useUnitSystem();
  const t = useT();
  // Azerbaijani and Russian readers write 1,5; English readers write 1.5.
  const decimalComma = useLang() !== "en";
  const fresh = useCallback(
    () => localised(emptyValues(fields, initialValues), decimalComma),
    [fields, initialValues, decimalComma],
  );
  const convertedNote = useCallback(
    (changed: Msg[]) =>
      t("Converted entered values from {list}.", { list: changed.map((c) => t(c)).join(", ") }),
    [t],
  );

  const [before] = useState(() => restore(config));
  const [values, setValues] = useState(() => {
    if (!before) return fresh();
    return before.decimalComma === decimalComma
      ? before.values
      : changeSeparator(before.values, decimalComma, bindings);
  });
  const [units, setUnits] = useState<U>(before?.units ?? initialUnits);
  const [touched, setTouched] = useState<Partial<Record<F, boolean>>>({});
  const [note, setNote] = useState("");
  const [syncedSystem, setSyncedSystem] = useState<UnitSystem>(before?.system ?? "metric");
  useEffect(() => {
    const now: KeptForm<F, U> = { values, units, system: syncedSystem, decimalComma };
    remember(id, now);
  }, [id, values, units, syncedSystem, decimalComma]);

  // Follow the global unit-system preference (also applied once after hydration).
  // Adjusting state during render is React's recommended pattern for derived resets.
  if (syncedSystem !== unitSystem) {
    setSyncedSystem(unitSystem);
    const target = unitsForSystem(unitSystem);
    const { values: converted, changed } = convertAll(
      values,
      units,
      target,
      bindings,
      decimalComma,
    );
    setUnits(target);
    setValues(converted);
    if (changed.length) setNote(convertedNote(changed));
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
      const { values: converted, changed } = convertAll(
        values,
        units,
        target,
        bindings,
        decimalComma,
      );
      setUnits(target);
      setValues(converted);
      setNote(
        changed.length ? convertedNote(changed) : t("Now using {unit}.", { unit: unitLabel(unit) }),
      );
    },
    [units, values, bindings, decimalComma, convertedNote, t],
  );

  const reset = useCallback(() => {
    setValues(fresh());
    setTouched({});
    setUnits(unitsForSystem(unitSystem));
    setNote(t("Form cleared."));
  }, [fresh, unitsForSystem, unitSystem, t]);

  /** Fill the form with the illustrative example for the active unit system. */
  const load = useCallback(
    (examples: Record<UnitSystem, Partial<Record<F, string>>>) => {
      setValues({ ...fresh(), ...localised(examples[unitSystem], decimalComma) });
      setUnits(unitsForSystem(unitSystem));
      setTouched({});
      setNote(t("Illustrative example loaded — replace the values with your own."));
    },
    [fresh, unitsForSystem, unitSystem, t, decimalComma],
  );

  /** Writes a computed number into a field, e.g. a consumption looked up by car model. */
  const fill = useCallback(
    (field: F, value: number, decimals = 2) =>
      setValue(field, withSeparator(toInputString(value, decimals), decimalComma)),
    [setValue, decimalComma],
  );

  /** Like `fill`, for a value the form starts with: the note above the form stays. */
  const prefill = useCallback(
    (field: F, value: number) =>
      setValues((prev) => ({
        ...prev,
        [field]: withSeparator(toInputString(value, 2), decimalComma),
      })),
    [decimalComma],
  );

  const parsed = useMemo(() => {
    const numbers = {} as Record<F, number | undefined>;
    const parseErrors: Partial<Record<F, string>> = {};
    for (const f of fields) {
      const res = parseStrictNumber(values[f], decimalComma, isSmall(f, bindings));
      if (res.kind === "number") numbers[f] = res.value;
      else {
        numbers[f] = undefined;
        if (res.kind === "invalid") parseErrors[f] = t(res.message);
      }
    }
    return { numbers, parseErrors };
  }, [fields, values, bindings, decimalComma, t]);

  const unitOptions = <O extends { value: AnyUnit }>(options: readonly O[]): O[] =>
    options.filter((o) => unitSystem === "us" || !US_ONLY.has(o.value));

  return {
    values,
    setValue,
    fill,
    prefill,
    synced: syncedSystem === unitSystem,
    units,
    unitOptions,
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
  t: Translate,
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
      if (show) errors[issue.field] = t(issue.text);
    }
  }
  if (outcome) {
    for (const w of outcome.warnings as FieldIssue<F>[]) {
      if (!errors[w.field] && !warnings[w.field]) warnings[w.field] = t(w.text);
    }
  }
  return { errors, warnings };
}
