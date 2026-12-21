import {
  type ConsumptionUnit,
  type DistanceUnit,
  type VolumeUnit,
  fromLitres,
  toKm,
} from "@/lib/conversions/units";
import { type CalcOutcome, Validator } from "@/lib/validation/validator";
import { validateFuelVehicle } from "./fuel";

export interface TripInput {
  /** Distance as entered by the user. */
  distance: number | undefined;
  distanceUnit: DistanceUnit;
  /**
   * When true, the entered distance is one way and the traveller returns, so the
   * driven distance is doubled. When false, the entered distance is used as-is.
   */
  returnJourney: boolean;
  consumption: number | undefined;
  consumptionUnit: ConsumptionUnit;
  fuelPrice: number | undefined;
  priceVolumeUnit: VolumeUnit;
  /** Total toll cost for the whole trip. Empty = not included. */
  tolls: number | undefined;
  /** Total parking cost for the whole trip. Empty = not included. */
  parking: number | undefined;
  /** Other total trip costs. Empty = not included. */
  otherCosts: number | undefined;
  /** Number of people sharing the cost. Empty = 1. */
  travellers: number | undefined;
}

export type TripField =
  "distance" | "consumption" | "fuelPrice" | "tolls" | "parking" | "otherCosts" | "travellers";

export interface TripResult {
  /** Driven distance in the user's unit (doubled for return journeys). */
  tripDistance: number;
  tripDistanceKm: number;
  fuelLitres: number;
  fuelGallons: number;
  fuelCost: number;
  tolls: number;
  parking: number;
  otherCosts: number;
  additionalCosts: number;
  totalTripCost: number;
  travellers: number;
  costPerPerson: number;
  /** Total cost per km or per mile, matching the entered distance unit. */
  costPerDistanceUnit: number;
}

export function calculateTrip(input: TripInput): CalcOutcome<TripResult, TripField> {
  const v = new Validator<TripField>();
  const distance = v.positive("distance", input.distance, "Distance");
  const vehicle = validateFuelVehicle(
    v,
    { consumption: "consumption", fuelPrice: "fuelPrice" },
    input.consumption,
    input.consumptionUnit,
    input.fuelPrice,
    input.priceVolumeUnit,
  );
  const tolls = v.optionalNonNegative("tolls", input.tolls, "Tolls") ?? 0;
  const parking = v.optionalNonNegative("parking", input.parking, "Parking") ?? 0;
  const otherCosts = v.optionalNonNegative("otherCosts", input.otherCosts, "Other costs") ?? 0;
  const travellers =
    v.number("travellers", input.travellers, "Number of travellers", { min: 1, integer: true }) ??
    1;
  v.warnAbove("travellers", travellers, 60, "That is a lot of travellers for one vehicle.");

  if (distance === undefined || vehicle === undefined || !v.valid) return v.fail();

  const tripDistance = input.returnJourney ? distance * 2 : distance;
  const tripDistanceKm = toKm(tripDistance, input.distanceUnit);
  const fuelLitres = (tripDistanceKm * vehicle.lPer100Km) / 100;
  const fuelCost = fuelLitres * vehicle.pricePerLitre;
  const additionalCosts = tolls + parking + otherCosts;
  const totalTripCost = fuelCost + additionalCosts;

  return v.succeed({
    tripDistance,
    tripDistanceKm,
    fuelLitres,
    fuelGallons: fromLitres(fuelLitres, "gal"),
    fuelCost,
    tolls,
    parking,
    otherCosts,
    additionalCosts,
    totalTripCost,
    travellers,
    costPerPerson: totalTripCost / travellers,
    costPerDistanceUnit: totalTripCost / tripDistance,
  });
}
