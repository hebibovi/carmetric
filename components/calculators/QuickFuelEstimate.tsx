"use client";

import Link from "next/link";
import { useMemo } from "react";
import { calculateFuel } from "@/lib/calculations/fuel";
import { fromLitres, UNIT_LABELS, unitDefaultsFor } from "@/lib/conversions/units";
import { InlineUnitSelect, NumberField } from "@/components/forms/fields";
import { fieldMessages, useCalculatorForm } from "./useCalculatorForm";
import { useFormatters } from "./useFormatters";
import {
  CONSUMPTION_OPTIONS,
  DISTANCE_OPTIONS,
  PRICE_VOLUME_OPTIONS,
  VOLUME_SHORT,
} from "./shared";

const FIELDS = ["distance", "consumption", "fuelPrice"] as const;
const unitsForSystem = (system: "metric" | "us") => {
  const d = unitDefaultsFor(system);
  return { distance: d.distance, consumption: d.consumption, priceVolume: d.volume };
};
const BINDINGS = {
  distance: { dimension: "distance", fields: ["distance"] },
  consumption: { dimension: "consumption", fields: ["consumption"] },
  priceVolume: { dimension: "pricePerVolume", fields: ["fuelPrice"] },
} as const;

/** Compact live fuel estimate for the home page hero. */
export function QuickFuelEstimate() {
  const form = useCalculatorForm({
    fields: FIELDS,
    initialUnits: unitsForSystem("metric"),
    bindings: BINDINGS,
    unitsForSystem,
  });
  const f = useFormatters();
  const { numbers, units } = form;
  const outcome = useMemo(
    () =>
      calculateFuel({
        distance: numbers.distance,
        distanceUnit: units.distance,
        consumption: numbers.consumption,
        consumptionUnit: units.consumption,
        fuelPrice: numbers.fuelPrice,
        priceVolumeUnit: units.priceVolume,
      }),
    [numbers, units],
  );
  const { errors } = fieldMessages(form, outcome);
  const r = outcome.ok && !form.hasParseErrors ? outcome.result : null;

  return (
    <section
      aria-labelledby="quick-heading"
      className="rounded-[var(--radius-card)] border border-line-strong bg-raised p-5 sm:p-6"
    >
      <h2 id="quick-heading" className="font-display text-[1.5rem] leading-tight font-semibold">
        Quick fuel estimate
      </h2>
      <form className="mt-4 flex flex-col gap-4" onSubmit={(e) => e.preventDefault()} noValidate>
        <NumberField
          label="Distance"
          required
          value={form.values.distance}
          onChange={(v) => form.setValue("distance", v)}
          onBlur={() => form.touch("distance")}
          error={errors.distance}
          suffix={
            <InlineUnitSelect
              label="Distance unit"
              value={units.distance}
              options={DISTANCE_OPTIONS}
              onChange={(u) => form.setUnit("distance", u)}
            />
          }
        />
        <NumberField
          label="Consumption"
          required
          value={form.values.consumption}
          onChange={(v) => form.setValue("consumption", v)}
          onBlur={() => form.touch("consumption")}
          error={errors.consumption}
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
          value={form.values.fuelPrice}
          onChange={(v) => form.setValue("fuelPrice", v)}
          onBlur={() => form.touch("fuelPrice")}
          error={errors.fuelPrice}
          suffix={
            <InlineUnitSelect
              label="Fuel price unit"
              value={units.priceVolume}
              options={PRICE_VOLUME_OPTIONS}
              onChange={(u) => form.setUnit("priceVolume", u)}
            />
          }
        />
      </form>
      <div className="mt-5 border-t border-line pt-4" aria-live="polite" aria-atomic="true">
        {r ? (
          <>
            <p className="text-[0.95rem] text-muted">Estimated fuel cost</p>
            <p
              className="font-display tabular text-[2.75rem] leading-none font-semibold text-accent-text"
              data-testid="quick-result"
            >
              {f.money(r.fuelCost)}
            </p>
            <p className="mt-1 text-sm text-muted">
              {f.num(fromLitres(r.fuelLitres, units.priceVolume), 1)}{" "}
              {VOLUME_SHORT[units.priceVolume]} of fuel at {form.values.consumption}{" "}
              {UNIT_LABELS[units.consumption]}
            </p>
          </>
        ) : (
          <p className="text-[0.95rem] text-muted">
            Fill in all three fields to see the cost. Use the price you actually pay.
          </p>
        )}
      </div>
      <p className="mt-4 text-[0.95rem]">
        <Link
          href="/fuel-cost-calculator"
          className="text-accent-text underline underline-offset-4"
        >
          Open the full fuel cost calculator
        </Link>
      </p>
    </section>
  );
}
