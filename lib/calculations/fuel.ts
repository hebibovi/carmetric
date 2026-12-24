import {
  type ConsumptionUnit,
  type DistanceUnit,
  type VolumeUnit,
  fromKm,
  fromLitres,
  toKm,
  toLPer100Km,
  toPricePerLitre,
  KM_PER_MILE,
} from "@/lib/conversions/units";
import { type CalcOutcome, Validator } from "@/lib/validation/validator";

export interface FuelInput {
  distance: number | undefined;
  distanceUnit: DistanceUnit;
  consumption: number | undefined;
  consumptionUnit: ConsumptionUnit;
  fuelPrice: number | undefined;
  /** Volume unit the fuel price is quoted in (per litre or per US gallon). */
  priceVolumeUnit: VolumeUnit;
}

export type FuelField = "distance" | "consumption" | "fuelPrice";

export interface FuelResult {
  distanceKm: number;
  consumptionLPer100Km: number;
  pricePerLitre: number;
  fuelLitres: number;
  fuelGallons: number;
  fuelCost: number;
  costPer100Km: number;
  costPer100Mi: number;
  /** Cost per 1 unit of the distance unit the user entered. */
  costPerDistanceUnit: number;
  /** Cost per 100 units of the distance unit the user entered. */
  costPer100DistanceUnit: number;
}

/** Thresholds for "unusual value" warnings (never hard failures). */
export const FUEL_WARNINGS = {
  highConsumptionLPer100Km: 30,
  lowConsumptionLPer100Km: 2,
  longDistanceKm: 100_000,
};

/**
 * Validates the vehicle-fuel inputs shared by the fuel calculator and the EV
 * comparison. Returns normalised values (L/100 km and price per litre).
 */
export function validateFuelVehicle<F extends string>(
  v: Validator<F>,
  fields: { consumption: F; fuelPrice: F },
  consumption: number | undefined,
  consumptionUnit: ConsumptionUnit,
  fuelPrice: number | undefined,
  priceVolumeUnit: VolumeUnit,
): { lPer100Km: number; pricePerLitre: number } | undefined {
  const c = v.positive(fields.consumption, consumption, "Fuel consumption");
  const p = v.nonNegative(fields.fuelPrice, fuelPrice, "Fuel price");
  if (c === undefined || p === undefined) return undefined;
  const lPer100Km = toLPer100Km(c, consumptionUnit);
  warnUnusualConsumption(v, fields.consumption, lPer100Km);
  return { lPer100Km, pricePerLitre: toPricePerLitre(p, priceVolumeUnit) };
}

export function warnUnusualConsumption<F extends string>(
  v: Validator<F>,
  field: F,
  lPer100Km: number,
): void {
  v.warnAbove(
    field,
    lPer100Km,
    FUEL_WARNINGS.highConsumptionLPer100Km,
    "This consumption is unusually high (over 30 L/100 km / under 7.8 MPG). Check the unit.",
  );
  v.warnBelow(
    field,
    lPer100Km,
    FUEL_WARNINGS.lowConsumptionLPer100Km,
    "This consumption is unusually low for a combustion vehicle. Check the unit.",
  );
}

export function calculateFuel(input: FuelInput): CalcOutcome<FuelResult, FuelField> {
  const v = new Validator<FuelField>();
  const distance = v.positive("distance", input.distance, "Distance");
  const vehicle = validateFuelVehicle(
    v,
    { consumption: "consumption", fuelPrice: "fuelPrice" },
    input.consumption,
    input.consumptionUnit,
    input.fuelPrice,
    input.priceVolumeUnit,
  );
  if (distance === undefined || vehicle === undefined || !v.valid) return v.fail();

  const distanceKm = toKm(distance, input.distanceUnit);
  v.warnAbove(
    "distance",
    distanceKm,
    FUEL_WARNINGS.longDistanceKm,
    "That is a very long distance. Make sure it is the distance you intend to cost.",
  );

  const { lPer100Km, pricePerLitre } = vehicle;
  const fuelLitres = (distanceKm * lPer100Km) / 100;
  const fuelCost = fuelLitres * pricePerLitre;
  const costPer100Km = lPer100Km * pricePerLitre;

  return v.succeed({
    distanceKm,
    consumptionLPer100Km: lPer100Km,
    pricePerLitre,
    fuelLitres,
    fuelGallons: fromLitres(fuelLitres, "gal"),
    fuelCost,
    costPer100Km,
    costPer100Mi: costPer100Km * KM_PER_MILE,
    costPerDistanceUnit: fuelCost / distance,
    costPer100DistanceUnit: (fuelCost / fromKm(distanceKm, input.distanceUnit)) * 100,
  });
}
