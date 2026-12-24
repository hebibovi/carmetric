import {
  type ConsumptionUnit,
  type DistanceUnit,
  type EvEfficiencyUnit,
  type VolumeUnit,
  KM_PER_MILE,
  toKm,
  toKWhPer100Km,
} from "@/lib/conversions/units";
import { type CalcOutcome, Validator } from "@/lib/validation/validator";
import { validateFuelVehicle } from "./fuel";

export type EvPricingMode = "single" | "split";

export interface EvInput {
  distance: number | undefined;
  distanceUnit: DistanceUnit;
  efficiency: number | undefined;
  efficiencyUnit: EvEfficiencyUnit;
  pricingMode: EvPricingMode;
  /** Price per kWh (single mode). */
  pricePerKWh: number | undefined;
  /** Home price per kWh (split mode). */
  homePrice: number | undefined;
  /** Public price per kWh (split mode). */
  publicPrice: number | undefined;
  /** Share of energy charged at home, 0–100 (split mode). */
  homeSharePercent: number | undefined;
  /** Energy lost while charging, 0 ≤ x < 100. Empty = 0. */
  chargingLossPercent: number | undefined;
  /** Optional: energy added to the battery in one session, kWh. */
  sessionEnergyKWh: number | undefined;
  /** Optional comparison with a petrol/diesel vehicle. */
  compare: boolean;
  fuelConsumption: number | undefined;
  fuelConsumptionUnit: ConsumptionUnit;
  fuelPrice: number | undefined;
  fuelPriceVolumeUnit: VolumeUnit;
}

export type EvField =
  | "distance"
  | "efficiency"
  | "pricePerKWh"
  | "homePrice"
  | "publicPrice"
  | "homeSharePercent"
  | "chargingLossPercent"
  | "sessionEnergyKWh"
  | "fuelConsumption"
  | "fuelPrice";

export interface EvComparison {
  fuelLitres: number;
  fuelCost: number;
  /** Fuel cost − charging cost. Negative means the EV costs more for this distance. */
  savings: number;
  fuelCostPer100Km: number;
  fuelCostPer100Mi: number;
}

export interface EvSession {
  energyAtBattery: number;
  energyFromGrid: number;
  cost: number;
  /** Estimated distance added, in km. */
  rangeKm: number;
}

export interface EvResult {
  distanceKm: number;
  efficiencyKWhPer100Km: number;
  energyAtBattery: number;
  energyFromGrid: number;
  chargingLossEnergy: number;
  chargingLossPercent: number;
  /** Effective (blended) price per kWh drawn from the grid. */
  effectivePricePerKWh: number;
  chargingCost: number;
  homeEnergy: number | undefined;
  publicEnergy: number | undefined;
  homeCost: number | undefined;
  publicCost: number | undefined;
  costPer100Km: number;
  costPer100Mi: number;
  session: EvSession | undefined;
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

export function calculateEv(input: EvInput): CalcOutcome<EvResult, EvField> {
  const v = new Validator<EvField>();
  const distance = v.positive("distance", input.distance, "Distance");
  const efficiency = v.positive("efficiency", input.efficiency, "EV efficiency");
  const loss =
    v.number("chargingLossPercent", input.chargingLossPercent, "Charging loss", {
      min: 0,
      max: 100,
      maxExclusive: true,
    }) ?? 0;
  v.warnAbove(
    "chargingLossPercent",
    loss,
    30,
    "Charging losses above 30% are unusual. Typical values are roughly 5–20%.",
  );

  let homePrice: number | undefined;
  let publicPrice: number | undefined;
  let homeShare: number | undefined;
  let singlePrice: number | undefined;
  if (input.pricingMode === "split") {
    homePrice = v.nonNegative("homePrice", input.homePrice, "Home electricity price");
    publicPrice = v.nonNegative("publicPrice", input.publicPrice, "Public charging price");
    const sharePct = v.number("homeSharePercent", input.homeSharePercent, "Home charging share", {
      required: true,
      min: 0,
      max: 100,
    });
    homeShare = sharePct !== undefined ? sharePct / 100 : undefined;
  } else {
    singlePrice = v.nonNegative("pricePerKWh", input.pricePerKWh, "Electricity price");
  }

  const sessionEnergy = v.optionalPositive(
    "sessionEnergyKWh",
    input.sessionEnergyKWh,
    "Session energy",
  );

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

  if (distance === undefined || efficiency === undefined || !v.valid) return v.fail();

  const distanceKm = toKm(distance, input.distanceUnit);
  const efficiencyKWhPer100Km = toKWhPer100Km(efficiency, input.efficiencyUnit);
  warnUnusualEfficiency(v, "efficiency", efficiencyKWhPer100Km);

  const lossFraction = loss / 100;
  const energyAtBattery = (distanceKm * efficiencyKWhPer100Km) / 100;
  const energyFromGrid = energyAtBattery / (1 - lossFraction);

  let effectivePricePerKWh: number;
  let homeEnergy: number | undefined;
  let publicEnergy: number | undefined;
  let homeCost: number | undefined;
  let publicCost: number | undefined;
  if (input.pricingMode === "split") {
    const share = homeShare as number;
    homeEnergy = energyFromGrid * share;
    publicEnergy = energyFromGrid * (1 - share);
    homeCost = homeEnergy * (homePrice as number);
    publicCost = publicEnergy * (publicPrice as number);
    effectivePricePerKWh = share * (homePrice as number) + (1 - share) * (publicPrice as number);
  } else {
    effectivePricePerKWh = singlePrice as number;
  }
  const chargingCost =
    homeCost !== undefined && publicCost !== undefined
      ? homeCost + publicCost
      : energyFromGrid * effectivePricePerKWh;
  const costPer100Km = (chargingCost / distanceKm) * 100;

  let session: EvSession | undefined;
  if (sessionEnergy !== undefined) {
    const fromGrid = sessionEnergy / (1 - lossFraction);
    session = {
      energyAtBattery: sessionEnergy,
      energyFromGrid: fromGrid,
      cost: fromGrid * effectivePricePerKWh,
      rangeKm: (sessionEnergy / efficiencyKWhPer100Km) * 100,
    };
  }

  let comparison: EvComparison | undefined;
  if (fuel) {
    const fuelLitres = (distanceKm * fuel.lPer100Km) / 100;
    const fuelCost = fuelLitres * fuel.pricePerLitre;
    comparison = {
      fuelLitres,
      fuelCost,
      savings: fuelCost - chargingCost,
      fuelCostPer100Km: fuel.lPer100Km * fuel.pricePerLitre,
      fuelCostPer100Mi: fuel.lPer100Km * fuel.pricePerLitre * KM_PER_MILE,
    };
  }

  return v.succeed({
    distanceKm,
    efficiencyKWhPer100Km,
    energyAtBattery,
    energyFromGrid,
    chargingLossEnergy: energyFromGrid - energyAtBattery,
    chargingLossPercent: loss,
    effectivePricePerKWh,
    chargingCost,
    homeEnergy,
    publicEnergy,
    homeCost,
    publicCost,
    costPer100Km,
    costPer100Mi: costPer100Km * KM_PER_MILE,
    session,
    comparison,
  });
}
