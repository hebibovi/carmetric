import {
  type ConsumptionUnit,
  type DistanceUnit,
  type EvEfficiencyUnit,
  type VolumeUnit,
  KM_PER_MILE,
  toKm,
  toKWhPer100Km,
} from "@/lib/conversions/units";
import { type CalcOutcome, EPSILON, Validator } from "@/lib/validation/validator";
import { validateFuelVehicle } from "./fuel";

/** Share of the energy lost while charging, assumed for a figure read from the car itself. */
export const CHARGING_LOSS_PERCENT = 10;

export interface EvInput {
  distance: number | undefined;
  distanceUnit: DistanceUnit;
  efficiency: number | undefined;
  efficiencyUnit: EvEfficiencyUnit;
  /** At home, when `station` is given. */
  pricePerKWh: number | undefined;
  /** For charging partly at stations: their price and the percentage charged at home. */
  station?: { price: number | undefined; homeShare: number | undefined };
  /** 0 for a figure measured at the wall, which already includes the losses. */
  chargingLossPercent: number;
  /** Optional comparison with a petrol/diesel vehicle. */
  compare: boolean;
  fuelConsumption: number | undefined;
  fuelConsumptionUnit: ConsumptionUnit;
  fuelPrice: number | undefined;
  fuelPriceVolumeUnit: VolumeUnit;
  /** How much more the EV costs to buy. With it, the comparison says when that is earned back. */
  priceDifference?: number;
  /** In `distanceUnit`; needed along with the price difference. */
  monthlyDistance?: number;
}

export type EvField =
  | "distance"
  | "efficiency"
  | "pricePerKWh"
  | "stationPrice"
  | "homeShare"
  | "fuelConsumption"
  | "fuelPrice"
  | "priceDifference"
  | "monthlyDistance";

export interface EvPayback {
  monthlySavings: number;
  /** Whole months until the price difference is earned back; undefined when it never is. */
  months: number | undefined;
}

export interface EvComparison {
  fuelLitres: number;
  fuelCost: number;
  /** Fuel cost − charging cost. Negative means the EV costs more for this distance. */
  savings: number;
  fuelCostPer100Km: number;
  fuelCostPer100Mi: number;
  payback: EvPayback | undefined;
}

export interface EvResult {
  distanceKm: number;
  efficiencyKWhPer100Km: number;
  energyAtBattery: number;
  energyFromGrid: number;
  chargingLossEnergy: number;
  /** The average of home and station, when both are used. */
  pricePerKWh: number;
  chargingCost: number;
  costPer100Km: number;
  costPer100Mi: number;
  comparison: EvComparison | undefined;
}

export function warnUnusualEfficiency<F extends string>(
  v: Validator<F>,
  field: F,
  kWhPer100Km: number,
): void {
  v.warnAbove(
    field,
    kWhPer100Km,
    40,
    "That efficiency is unusually high for a passenger EV (over 40 kWh/100 km). Check the unit.",
  );
  v.warnBelow(
    field,
    kWhPer100Km,
    8,
    "That efficiency is unusually low for a passenger EV (under 8 kWh/100 km). Check the unit.",
  );
}

function payback(priceDifference: number, monthlySavings: number): EvPayback {
  return {
    monthlySavings,
    // Less than a tiny part of a month is a rounding error, not another month.
    months:
      monthlySavings > EPSILON
        ? Math.max(1, Math.ceil(priceDifference / monthlySavings - EPSILON))
        : undefined,
  };
}

export function calculateEv(input: EvInput): CalcOutcome<EvResult, EvField> {
  const v = new Validator<EvField>();
  const distance = v.positive("distance", input.distance, "Distance");
  const efficiency = v.positive("efficiency", input.efficiency, "EV efficiency");
  const ownPrice = v.nonNegative("pricePerKWh", input.pricePerKWh, "Electricity price");
  let pricePerKWh = ownPrice;
  if (input.station) {
    const { price, homeShare } = input.station;
    const stationPrice = v.nonNegative("stationPrice", price, "Price at stations");
    const share = v.number("homeShare", homeShare, "Charged at home", {
      required: true,
      min: 0,
      max: 100,
    });
    if (ownPrice !== undefined && stationPrice !== undefined && share !== undefined)
      pricePerKWh = (ownPrice * share + stationPrice * (100 - share)) / 100;
  }
  const fuel = input.compare
    ? validateFuelVehicle(
        v,
        { consumption: "fuelConsumption", fuelPrice: "fuelPrice" },
        input.fuelConsumption,
        input.fuelConsumptionUnit,
        input.fuelPrice,
        input.fuelPriceVolumeUnit,
      )
    : undefined;
  const priceDifference = input.compare
    ? v.number("priceDifference", input.priceDifference, "EV price difference", { min: 0 })
    : undefined;
  const monthlyDistance =
    priceDifference === undefined
      ? undefined
      : v.positive("monthlyDistance", input.monthlyDistance, "Distance per month");

  if (distance === undefined || efficiency === undefined || pricePerKWh === undefined || !v.valid)
    return v.fail();

  const distanceKm = toKm(distance, input.distanceUnit);
  const efficiencyKWhPer100Km = toKWhPer100Km(efficiency, input.efficiencyUnit);
  warnUnusualEfficiency(v, "efficiency", efficiencyKWhPer100Km);

  const energyAtBattery = (distanceKm * efficiencyKWhPer100Km) / 100;
  const energyFromGrid = energyAtBattery / (1 - input.chargingLossPercent / 100);

  const chargingCost = energyFromGrid * pricePerKWh;
  const costPer100Km = (chargingCost / distanceKm) * 100;

  let comparison: EvComparison | undefined;
  if (fuel) {
    const fuelLitres = (distanceKm * fuel.lPer100Km) / 100;
    const fuelCost = fuelLitres * fuel.pricePerLitre;
    const fuelCostPer100Km = fuel.lPer100Km * fuel.pricePerLitre;
    comparison = {
      fuelLitres,
      fuelCost,
      savings: fuelCost - chargingCost,
      fuelCostPer100Km,
      fuelCostPer100Mi: fuelCostPer100Km * KM_PER_MILE,
      payback:
        priceDifference && monthlyDistance
          ? payback(
              priceDifference,
              ((fuelCostPer100Km - costPer100Km) * toKm(monthlyDistance, input.distanceUnit)) / 100,
            )
          : undefined,
    };
  }

  return v.succeed({
    distanceKm,
    efficiencyKWhPer100Km,
    energyAtBattery,
    energyFromGrid,
    chargingLossEnergy: energyFromGrid - energyAtBattery,
    pricePerKWh,
    chargingCost,
    costPer100Km,
    costPer100Mi: costPer100Km * KM_PER_MILE,
    comparison,
  });
}
