import { type DistanceUnit, toKm } from "@/lib/conversions/units";
import { type CalcOutcome, Validator } from "@/lib/validation/validator";
import { warnUnusualEfficiency } from "./ev";
import { warnUnusualConsumption } from "./fuel";
import type { DrivingMix, VehicleVariant } from "@/lib/vehicles/catalog";

/** Tailpipe CO₂ in kg per litre burned (US EPA: 8,887 g and 10,180 g per US gallon). */
export const CO2_KG_PER_LITRE = { petrol: 8.887 / 3.785411784, diesel: 10.18 / 3.785411784 };

export interface VehicleTripInput {
  vehicle: Pick<VehicleVariant, "fuel" | "consumption"> | null;
  mix: DrivingMix;
  distance: number | undefined;
  distanceUnit: DistanceUnit;
  /** Per litre, or per kWh for an electric car. Optional: usage works without it. */
  energyPrice: number | undefined;
}

export type VehicleTripField = "vehicle" | "consumption" | "distance" | "energyPrice";

export interface VehicleTripResult {
  distanceKm: number;
  electric: boolean;
  /** L/100 km or kWh/100 km for the chosen driving mix. */
  consumption: number;
  /** Litres, or kWh for an electric car. */
  energyUsed: number;
  cost: number | undefined;
  costPer100Km: number | undefined;
  tailpipeCo2Kg: number;
}

export function calculateVehicleTrip(
  input: VehicleTripInput,
): CalcOutcome<VehicleTripResult, VehicleTripField> {
  const v = new Validator<VehicleTripField>();
  const { vehicle } = input;
  if (!vehicle) v.error("vehicle", "required", "Choose your car.");
  // A car without a figure for this kind of driving uses its combined one.
  const consumption =
    vehicle &&
    v.positive(
      "consumption",
      vehicle.consumption[input.mix] ?? vehicle.consumption.combined,
      "Consumption",
    );
  const distance = v.positive("distance", input.distance, "Distance");
  const price = v.optionalNonNegative("energyPrice", input.energyPrice, "Price");
  if (!vehicle || consumption == null || distance === undefined || !v.valid) return v.fail();

  const distanceKm = toKm(distance, input.distanceUnit);
  const electric = vehicle.fuel === "electric";
  const warn = electric ? warnUnusualEfficiency : warnUnusualConsumption;
  warn(v, "consumption", consumption);
  const energyUsed = (distanceKm * consumption) / 100;
  const co2Factor = electric
    ? 0
    : vehicle.fuel === "diesel"
      ? CO2_KG_PER_LITRE.diesel
      : CO2_KG_PER_LITRE.petrol;
  return v.succeed({
    distanceKm,
    electric,
    consumption,
    energyUsed,
    cost: price === undefined ? undefined : energyUsed * price,
    costPer100Km: price === undefined ? undefined : consumption * price,
    tailpipeCo2Kg: energyUsed * co2Factor,
  });
}
