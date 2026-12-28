"use client";

import { useId } from "react";
import { NumberField, UnitText } from "@/components/forms/fields";
import { calculateVehicleTrip } from "@/lib/calculations/vehicle";
import {
  type DistanceUnit,
  fromLPer100Km,
  toLPer100Km,
  toPricePerLitre,
  UNIT_LABELS,
  unitDefaultsFor,
} from "@/lib/conversions/units";
import { useT } from "@/lib/i18n/client";
import { useKeptState } from "@/lib/storage/kept";
import { type DrivingMix, type Vehicle, vehicleName } from "@/lib/vehicles/catalog";
import { FuelPriceButtons } from "./FuelPriceButtons";
import { VOLUME_PER } from "./shared";
import { useCalculatorForm } from "./useCalculatorForm";
import { useFormatters } from "./useFormatters";
import { useManatFuelPrice } from "./useManatFuelPrice";
import { VehiclePicker } from "./VehiclePicker";

const FIELDS = ["fuelPrice", "electricityPrice", "consumption", "electricConsumption"] as const;
const unitsForSystem = (system: "metric" | "us") => {
  const d = unitDefaultsFor(system);
  return { priceVolume: d.volume, consumption: d.consumption };
};
const BINDINGS = {
  priceVolume: { dimension: "pricePerVolume", fields: ["fuelPrice"] },
  consumption: { dimension: "consumption", fields: ["consumption"] },
} as const;

const kindOf = (v: Vehicle) =>
  v.fuel === "electric" || v.fuel === "diesel" ? v.fuel : ("petrol" as const);

/** A second car on the same trip, next to the one of the home page estimate. */
export function CarCompare({
  first,
  mix,
  monthly,
  distance,
  distanceUnit,
}: {
  /** `price` is per litre or kWh, `consumption` per 100 km. */
  first: { vehicle: Vehicle; cost: number; price: number; consumption: number };
  mix: DrivingMix;
  /** The distance is driven every month. */
  monthly: boolean;
  distance: number | undefined;
  distanceUnit: DistanceUnit;
}) {
  const t = useT();
  const f = useFormatters();
  const panel = useId();
  const [open, setOpen] = useKeptState("compare.open", false);
  const [vehicle, setVehicle] = useKeptState<Vehicle | null>("compare.vehicle", null);
  const form = useCalculatorForm({
    id: "compare",
    fields: FIELDS,
    initialUnits: unitsForSystem("metric"),
    bindings: BINDINGS,
    unitsForSystem,
  });
  const { numbers, units } = form;
  const fuelPrice = useManatFuelPrice("compare", form, f.currency, units.priceVolume);

  const electric = vehicle?.fuel === "electric";
  // The same kind of fuel costs the same for both cars.
  const samePrice = vehicle !== null && kindOf(vehicle) === kindOf(first.vehicle);
  const priceField = electric ? "electricityPrice" : "fuelPrice";
  const typedPrice = numbers[priceField];
  const ownPrice =
    typedPrice === undefined || electric
      ? typedPrice
      : toPricePerLitre(typedPrice, units.priceVolume);
  const askConsumption = vehicle !== null && vehicle.consumption.combined === undefined;
  const consumptionField = electric ? "electricConsumption" : "consumption";
  const typedConsumption = numbers[consumptionField];

  const outcome = calculateVehicleTrip({
    vehicle:
      vehicle && askConsumption
        ? {
            fuel: vehicle.fuel,
            consumption: {
              combined:
                electric || !typedConsumption
                  ? typedConsumption
                  : toLPer100Km(typedConsumption, units.consumption),
            },
          }
        : vehicle,
    mix,
    distance,
    distanceUnit,
    energyPrice: samePrice ? first.price : ownPrice,
  });
  const issue = (field: string) => {
    const found = outcome.ok ? undefined : outcome.errors.find((e) => e.field === field);
    return found && t(found.text);
  };
  const second = outcome.ok ? outcome.result : null;

  const consumptionText = (v: Vehicle, value: number) =>
    v.fuel === "electric"
      ? `${f.num(value, 1)} ${t("kWh/100 km")}`
      : `${f.num(fromLPer100Km(value, units.consumption), 1)} ${t(UNIT_LABELS[units.consumption])}`;

  const rows =
    vehicle && second?.cost !== undefined
      ? [
          { vehicle: first.vehicle, cost: first.cost, consumption: first.consumption },
          { vehicle, cost: second.cost, consumption: second.consumption },
        ]
      : null;
  const most = rows ? Math.max(rows[0].cost, rows[1].cost) : 0;
  const difference = rows ? Math.abs(rows[0].cost - rows[1].cost) : 0;
  const cheaper = rows && (rows[0].cost <= rows[1].cost ? rows[0] : rows[1]);

  return (
    <div className="border-t border-line p-5 sm:px-8 sm:py-6 print:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? panel : undefined}
        onClick={() => setOpen(!open)}
        className="min-h-10 rounded-[var(--radius-control)] border border-line-strong bg-surface px-4 py-2 text-[0.95rem] font-medium text-ink hover:border-focus"
      >
        {t(open ? "Close the comparison" : "Compare with another car")}
      </button>
      {open && (
        <div
          id={panel}
          role="group"
          aria-label={t("Second car")}
          className="mt-5 flex flex-col gap-5"
        >
          <VehiclePicker
            id="compare.car"
            wide
            onSelect={(v) => {
              setVehicle(v);
              if (v && v.fuel !== "electric") fuelPrice.followCar(v.fuel === "diesel");
            }}
          />
          {vehicle && (!samePrice || askConsumption) && (
            <div className="field-grid grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {!samePrice && (
                <NumberField
                  label={t(electric ? "Electricity price" : "Fuel price")}
                  required
                  currency={f.symbol}
                  value={form.values[priceField]}
                  onChange={electric ? (v) => form.setValue(priceField, v) : fuelPrice.type}
                  error={form.parseErrors[priceField] ?? issue("energyPrice")}
                  shortcuts={
                    !electric &&
                    fuelPrice.inManat && (
                      <FuelPriceButtons pricePerLitre={ownPrice} onPick={fuelPrice.pick} />
                    )
                  }
                  suffix={
                    <UnitText>{t(electric ? "per kWh" : VOLUME_PER[units.priceVolume])}</UnitText>
                  }
                />
              )}
              {askConsumption && (
                <NumberField
                  label={t("Consumption")}
                  required
                  hint={t("See the car’s documents or its screen.")}
                  value={form.values[consumptionField]}
                  onChange={(v) => form.setValue(consumptionField, v)}
                  error={
                    form.parseErrors[consumptionField] ??
                    (typedConsumption === undefined ? undefined : issue("consumption"))
                  }
                  suffix={
                    <UnitText>
                      {t(electric ? "kWh/100 km" : UNIT_LABELS[units.consumption])}
                    </UnitText>
                  }
                />
              )}
            </div>
          )}
          <div aria-live="polite" aria-atomic="true" className="empty:hidden">
            {rows && cheaper && (
              <>
                <p className="text-[1.125rem] font-bold text-ink">
                  {difference < 0.005
                    ? t(monthly ? "Both cost the same." : "Both cost the same on this trip.")
                    : t(
                        monthly
                          ? "{car} costs {amount} less a month."
                          : "{car} costs {amount} less on this trip.",
                        {
                          car: vehicleName(cheaper.vehicle),
                          amount: f.money(difference),
                        },
                      )}
                </p>
                <ul className="mt-4 flex flex-col gap-4">
                  {rows.map((row, i) => (
                    <li key={i}>
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="min-w-0">
                          <span className="font-semibold">{vehicleName(row.vehicle)}</span>{" "}
                          <span className="tabular text-sm whitespace-nowrap text-muted">
                            {consumptionText(row.vehicle, row.consumption)}
                          </span>
                        </span>
                        <span className="tabular shrink-0 text-[1.2rem] font-bold">
                          {f.money(row.cost)}
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="mt-1.5 h-2 overflow-hidden rounded-full bg-track"
                      >
                        <div
                          className="h-full rounded-full bg-accent-strong"
                          style={{ width: `${most ? (row.cost / most) * 100 : 0}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
