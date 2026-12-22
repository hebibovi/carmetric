"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { calculateVehicleTrip, type VehicleTripField } from "@/lib/calculations/vehicle";
import {
  fromLitres,
  fromLPer100Km,
  fromPricePerLitre,
  toPricePerLitre,
  UNIT_LABELS,
  unitDefaultsFor,
} from "@/lib/conversions/units";
import { AZN_FUEL_PRICES } from "@/lib/constants/fuel-prices";
import { toInputString } from "@/lib/formatting/format";
import { type DrivingMix, type Vehicle, vehicleName } from "@/lib/vehicles/catalog";
import {
  InlineUnitSelect,
  NumberField,
  SegmentedUnitControl,
  UnitText,
} from "@/components/forms/fields";
import { StatGrid } from "@/components/results/results";
import { fieldMessages, useCalculatorForm } from "./useCalculatorForm";
import { useFormatters } from "./useFormatters";
import { DISTANCE_OPTIONS, PRICE_VOLUME_OPTIONS, VOLUME_SHORT } from "./shared";
import { VehiclePicker } from "./VehiclePicker";

const FIELDS = ["distance", "fuelPrice", "electricityPrice"] as const;
const unitsForSystem = (system: "metric" | "us") => {
  const d = unitDefaultsFor(system);
  return { distance: d.distance, priceVolume: d.volume };
};
const BINDINGS = {
  distance: { dimension: "distance", fields: ["distance"] },
  priceVolume: { dimension: "pricePerVolume", fields: ["fuelPrice"] },
} as const;
const MIX_OPTIONS: { value: DrivingMix; label: string }[] = [
  { value: "combined", label: "Mixed" },
  { value: "city", label: "City" },
  { value: "highway", label: "Highway" },
];

/** Home page estimate: distance + car model → fuel or electricity used, and its cost. */
export function CarEstimate() {
  const form = useCalculatorForm({
    fields: FIELDS,
    initialUnits: unitsForSystem("metric"),
    bindings: BINDINGS,
    unitsForSystem,
  });
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [mix, setMix] = useState<DrivingMix>("combined");
  const f = useFormatters();
  const { numbers, units } = form;
  const electric = vehicle?.fuel === "electric";
  const priceField = electric ? "electricityPrice" : "fuelPrice";
  const price = numbers[priceField];
  const vol = units.priceVolume;

  const outcome = useMemo(
    () =>
      calculateVehicleTrip({
        vehicle,
        mix,
        distance: numbers.distance,
        distanceUnit: units.distance,
        energyPrice:
          price === undefined ? undefined : electric ? price : toPricePerLitre(price, vol),
      }),
    [vehicle, mix, numbers.distance, units.distance, price, electric, vol],
  );
  const { errors } = fieldMessages<VehicleTripField, unknown>(form, outcome);
  const priceError =
    form.parseErrors[priceField] ??
    (outcome.ok ? undefined : outcome.errors.find((e) => e.field === "energyPrice")?.message);
  const r =
    outcome.ok && !form.parseErrors.distance && !form.parseErrors[priceField]
      ? outcome.result
      : null;

  const used = r
    ? r.electric
      ? `${f.num(r.energyUsed, 1)} kWh`
      : `${f.num(fromLitres(r.energyUsed, vol), 1)} ${VOLUME_SHORT[vol]}`
    : "";
  const consumptionUnit = unitDefaultsFor(units.distance === "mi" ? "us" : "metric").consumption;

  return (
    <section
      aria-labelledby="estimate-heading"
      className="rounded-[var(--radius-card)] border border-line-strong bg-raised p-5 sm:p-6"
    >
      <h2 id="estimate-heading" className="font-display text-[1.5rem] leading-tight font-semibold">
        How much will your car use?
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
        <VehiclePicker onSelect={setVehicle} />
        <SegmentedUnitControl
          legend="Driving"
          value={mix}
          options={MIX_OPTIONS}
          onChange={setMix}
        />
        {electric ? (
          <NumberField
            label="Electricity price"
            optionalLabel="for the cost"
            prefix={f.symbol}
            value={form.values.electricityPrice}
            onChange={(v) => form.setValue("electricityPrice", v)}
            error={priceError}
            suffix={<UnitText>per kWh</UnitText>}
          />
        ) : (
          <NumberField
            label="Fuel price"
            optionalLabel="for the cost"
            prefix={f.symbol}
            value={form.values.fuelPrice}
            onChange={(v) => form.setValue("fuelPrice", v)}
            error={priceError}
            suffix={
              <InlineUnitSelect
                label="Fuel price unit"
                value={vol}
                options={PRICE_VOLUME_OPTIONS}
                onChange={(u) => form.setUnit("priceVolume", u)}
              />
            }
          />
        )}
        {f.currency === "AZN" && !electric && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <span>Azerbaijan, {AZN_FUEL_PRICES.asOf}:</span>
            {AZN_FUEL_PRICES.items.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() =>
                  form.setValue(
                    "fuelPrice",
                    toInputString(fromPricePerLitre(p.pricePerLitre, vol), 2),
                  )
                }
                className="min-h-9 rounded-full border border-line-strong px-3 text-ink hover:border-accent"
              >
                {p.label} {p.pricePerLitre.toFixed(2)}
              </button>
            ))}
          </div>
        )}
      </form>
      <div className="mt-5 border-t border-line pt-4" aria-live="polite" aria-atomic="true">
        {r && vehicle ? (
          <>
            <p className="text-[0.95rem] text-muted">{vehicleName(vehicle)} will use about</p>
            <p
              className="font-display tabular text-[2.75rem] leading-none font-semibold text-accent-text"
              data-testid="estimate-used"
            >
              {used}
            </p>
            <div className="mt-4">
              <StatGrid
                items={[
                  {
                    label: r.electric ? "Electricity cost" : "Fuel cost",
                    value: r.cost === undefined ? "Add a price" : f.money(r.cost),
                  },
                  {
                    label: "Cost per 100 km",
                    value: r.costPer100Km === undefined ? "—" : f.money(r.costPer100Km),
                  },
                  {
                    label: "Consumption",
                    value: r.electric
                      ? `${f.num(r.consumption, 1)} kWh/100 km`
                      : `${f.num(fromLPer100Km(r.consumption, consumptionUnit), 1)} ${UNIT_LABELS[consumptionUnit]}`,
                  },
                  { label: "Exhaust CO₂", value: `${f.num(r.tailpipeCo2Kg, 1)} kg` },
                ]}
              />
            </div>
            {vehicle.fuel === "premium" && (
              <p className="mt-3 text-sm text-muted">
                The manufacturer specifies higher-octane petrol for this engine.
              </p>
            )}
            {vehicle.plugIn && (
              <p className="mt-3 text-sm text-muted">
                Plug-in hybrid: this is for driving on petrol, once the battery is empty.
              </p>
            )}
          </>
        ) : (
          <p className="text-[0.95rem] text-muted">
            Enter the distance and choose your car. We look up its consumption for you.
          </p>
        )}
      </div>
      <p className="mt-4 text-[0.95rem]">
        Car not listed?{" "}
        <Link
          href="/fuel-cost-calculator"
          className="text-accent-text underline underline-offset-4"
        >
          Enter the consumption yourself
        </Link>
      </p>
    </section>
  );
}
