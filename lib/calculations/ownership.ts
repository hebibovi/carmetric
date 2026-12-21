import {
  type ConsumptionUnit,
  type DistanceUnit,
  type VolumeUnit,
  toKm,
} from "@/lib/conversions/units";
import { type CalcOutcome, Validator } from "@/lib/validation/validator";
import { validateFuelVehicle } from "./fuel";

export interface OwnershipInput {
  annualDistance: number | undefined;
  distanceUnit: DistanceUnit;
  consumption: number | undefined;
  consumptionUnit: ConsumptionUnit;
  fuelPrice: number | undefined;
  priceVolumeUnit: VolumeUnit;
  insurancePerYear: number | undefined;
  taxPerYear: number | undefined;
  maintenancePerYear: number | undefined;
  parkingPerMonth: number | undefined;
  financePerMonth: number | undefined;
  otherPerYear: number | undefined;
  purchasePrice: number | undefined;
  resaleValue: number | undefined;
  ownershipYears: number | undefined;
  oneTimeFees: number | undefined;
}

export type OwnershipField =
  | "annualDistance"
  | "consumption"
  | "fuelPrice"
  | "insurancePerYear"
  | "taxPerYear"
  | "maintenancePerYear"
  | "parkingPerMonth"
  | "financePerMonth"
  | "otherPerYear"
  | "purchasePrice"
  | "resaleValue"
  | "ownershipYears"
  | "oneTimeFees";

export type OwnershipCategory =
  | "fuel"
  | "insurance"
  | "tax"
  | "maintenance"
  | "parking"
  | "other"
  | "finance"
  | "oneTimeFees"
  | "depreciation";

export interface OwnershipLine {
  category: OwnershipCategory;
  annual: number;
  monthly: number;
  /** Share of the view's total (0–1). 0 when the total is 0. */
  share: number;
}

export interface OwnershipView {
  annual: number;
  monthly: number;
  lines: OwnershipLine[];
  /** Cost per km or mile in the entered distance unit. */
  costPerDistanceUnit: number;
}

export interface OwnershipResult {
  annualDistanceKm: number;
  annualFuelLitres: number;
  annualFuelCost: number;
  /** Fuel + insurance + tax + maintenance + parking + other (no finance, no depreciation). */
  annualRunningCost: number;
  /**
   * Spec "annualOperatingCost": running costs + finance payments (cash leaving the
   * account each year, excluding allocated one-time fees).
   */
  annualOperatingCost: number;
  monthlyOperatingCost: number;
  /** Share of fuel in the cash-flow total (0–1). */
  fuelShareOfCashFlow: number;
  /** Monthly depreciation estimate; undefined when purchase price or resale value is missing. */
  monthlyDepreciation: number | undefined;
  monthlyOneTimeFees: number | undefined;
  /** Monthly cash outflow: running + finance + allocated one-time fees. */
  cashFlow: OwnershipView;
  /** Economic cost: running + allocated one-time fees + depreciation (no loan cash flow). */
  economic: OwnershipView;
  depreciationIncluded: boolean;
  /** True when resale value exceeds purchase price (optimistic scenario). */
  appreciation: boolean;
}

function buildView(
  entries: [OwnershipCategory, number | undefined][],
  annualDistance: number,
): OwnershipView {
  const present = entries.filter((e): e is [OwnershipCategory, number] => e[1] !== undefined);
  const annual = present.reduce((acc, [, value]) => acc + value, 0);
  const lines = present.map(([category, value]) => ({
    category,
    annual: value,
    monthly: value / 12,
    share: annual > 0 ? value / annual : 0,
  }));
  return { annual, monthly: annual / 12, lines, costPerDistanceUnit: annual / annualDistance };
}

export function calculateOwnership(
  input: OwnershipInput,
): CalcOutcome<OwnershipResult, OwnershipField> {
  const v = new Validator<OwnershipField>();
  const annualDistance = v.positive("annualDistance", input.annualDistance, "Annual distance");
  const vehicle = validateFuelVehicle(
    v,
    { consumption: "consumption", fuelPrice: "fuelPrice" },
    input.consumption,
    input.consumptionUnit,
    input.fuelPrice,
    input.priceVolumeUnit,
  );
  const insurance = v.optionalNonNegative("insurancePerYear", input.insurancePerYear, "Insurance");
  const tax = v.optionalNonNegative("taxPerYear", input.taxPerYear, "Tax / registration");
  const maintenance = v.optionalNonNegative(
    "maintenancePerYear",
    input.maintenancePerYear,
    "Maintenance",
  );
  const parkingPerMonth = v.optionalNonNegative(
    "parkingPerMonth",
    input.parkingPerMonth,
    "Parking",
  );
  const financePerMonth = v.optionalNonNegative(
    "financePerMonth",
    input.financePerMonth,
    "Finance payment",
  );
  const other = v.optionalNonNegative("otherPerYear", input.otherPerYear, "Other costs");
  const purchasePrice = v.optionalNonNegative(
    "purchasePrice",
    input.purchasePrice,
    "Purchase price",
  );
  const resaleValue = v.optionalNonNegative("resaleValue", input.resaleValue, "Resale value");
  const oneTimeFees = v.optionalNonNegative("oneTimeFees", input.oneTimeFees, "One-time fees");

  const needsPeriod =
    input.purchasePrice !== undefined ||
    input.resaleValue !== undefined ||
    input.oneTimeFees !== undefined;
  let ownershipYears: number | undefined;
  if (needsPeriod && input.ownershipYears === undefined) {
    v.error(
      "ownershipYears",
      "required",
      "Ownership period is required to spread purchase price, resale value or fees.",
    );
  } else {
    ownershipYears = v.optionalPositive("ownershipYears", input.ownershipYears, "Ownership period");
  }
  v.warnAbove(
    "ownershipYears",
    ownershipYears,
    30,
    "An ownership period over 30 years is unusual.",
  );

  if (purchasePrice !== undefined && resaleValue === undefined && input.resaleValue === undefined) {
    v.warn("resaleValue", "Enter an expected resale value (0 if none) to estimate depreciation.");
  }
  if (resaleValue !== undefined && input.purchasePrice === undefined) {
    v.warn("purchasePrice", "Enter the purchase price to estimate depreciation.");
  }
  const appreciation =
    purchasePrice !== undefined && resaleValue !== undefined && resaleValue > purchasePrice;
  if (appreciation) {
    v.warn(
      "resaleValue",
      "Resale value is above the purchase price — this is an optimistic scenario and shows as negative depreciation.",
    );
  }

  if (annualDistance === undefined || vehicle === undefined || !v.valid) return v.fail();

  const annualDistanceKm = toKm(annualDistance, input.distanceUnit);
  const annualFuelLitres = (annualDistanceKm * vehicle.lPer100Km) / 100;
  const annualFuelCost = annualFuelLitres * vehicle.pricePerLitre;
  const annualParking = parkingPerMonth !== undefined ? parkingPerMonth * 12 : undefined;
  const annualFinance = financePerMonth !== undefined ? financePerMonth * 12 : undefined;

  const months = ownershipYears !== undefined ? ownershipYears * 12 : undefined;
  const depreciationIncluded =
    purchasePrice !== undefined && resaleValue !== undefined && months !== undefined;
  const monthlyDepreciation = depreciationIncluded
    ? (purchasePrice - resaleValue) / months
    : undefined;
  const monthlyOneTimeFees =
    oneTimeFees !== undefined && months !== undefined ? oneTimeFees / months : undefined;

  const running: [OwnershipCategory, number | undefined][] = [
    ["fuel", annualFuelCost],
    ["insurance", insurance],
    ["tax", tax],
    ["maintenance", maintenance],
    ["parking", annualParking],
    ["other", other],
  ];
  const annualRunningCost = running.reduce((acc, [, val]) => acc + (val ?? 0), 0);
  const annualOperatingCost = annualRunningCost + (annualFinance ?? 0);
  const annualFees = monthlyOneTimeFees !== undefined ? monthlyOneTimeFees * 12 : undefined;
  const annualDepreciation =
    monthlyDepreciation !== undefined ? monthlyDepreciation * 12 : undefined;

  const cashFlow = buildView(
    [...running, ["finance", annualFinance], ["oneTimeFees", annualFees]],
    annualDistance,
  );
  const economic = buildView(
    [...running, ["oneTimeFees", annualFees], ["depreciation", annualDepreciation]],
    annualDistance,
  );

  return v.succeed({
    annualDistanceKm,
    annualFuelLitres,
    annualFuelCost,
    annualRunningCost,
    annualOperatingCost,
    monthlyOperatingCost: annualOperatingCost / 12,
    fuelShareOfCashFlow: cashFlow.annual > 0 ? annualFuelCost / cashFlow.annual : 0,
    monthlyDepreciation,
    monthlyOneTimeFees,
    cashFlow,
    economic,
    depreciationIncluded,
    appreciation,
  });
}
