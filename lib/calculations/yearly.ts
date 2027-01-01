import {
  type ConsumptionUnit,
  type DistanceUnit,
  toKm,
  type VolumeUnit,
} from "@/lib/conversions/units";
import { type CalcOutcome, sumDefined, Validator } from "@/lib/validation/validator";
import { validateFuelVehicle } from "./fuel";

export interface YearlyInput {
  annualDistance: number | undefined;
  distanceUnit: DistanceUnit;
  consumption: number | undefined;
  consumptionUnit: ConsumptionUnit;
  fuelPrice: number | undefined;
  priceVolumeUnit: VolumeUnit;
  /** Per year. */
  service: number | undefined;
  /** Per year. */
  insurance: number | undefined;
  /** Per month, for all twelve months. */
  loanPayment: number | undefined;
}

export type YearlyField =
  "annualDistance" | "consumption" | "fuelPrice" | "service" | "insurance" | "loanPayment";

export type YearlyPart = "fuel" | "service" | "insurance" | "loan";

export interface YearlyResult {
  yearly: number;
  monthly: number;
  perDistanceUnit: number;
  fuelLitres: number;
  /** What was filled in, the largest first. */
  parts: { id: YearlyPart; yearly: number; share: number }[];
}

/** What a car costs in a year: fuel, service, insurance and loan payments. */
export function calculateYearly(input: YearlyInput): CalcOutcome<YearlyResult, YearlyField> {
  const v = new Validator<YearlyField>();
  const distance = v.positive("annualDistance", input.annualDistance, "Annual distance");
  const fuel = validateFuelVehicle(
    v,
    { consumption: "consumption", fuelPrice: "fuelPrice" },
    input.consumption,
    input.consumptionUnit,
    input.fuelPrice,
    input.priceVolumeUnit,
  );
  const service = v.optionalNonNegative("service", input.service, "Service and repairs");
  const insurance = v.optionalNonNegative("insurance", input.insurance, "Insurance");
  const payment = v.optionalNonNegative("loanPayment", input.loanPayment, "Loan payment");
  if (distance === undefined || !fuel || !v.valid) return v.fail();

  const fuelLitres = (toKm(distance, input.distanceUnit) * fuel.lPer100Km) / 100;
  const costs: [YearlyPart, number | undefined][] = [
    ["fuel", fuelLitres * fuel.pricePerLitre],
    ["service", service],
    ["insurance", insurance],
    ["loan", payment && payment * 12],
  ];
  const yearly = sumDefined(...costs.map(([, cost]) => cost));
  return v.succeed({
    yearly,
    monthly: yearly / 12,
    perDistanceUnit: yearly / distance,
    fuelLitres,
    parts: costs
      .flatMap(([id, cost]) =>
        cost ? [{ id, yearly: cost, share: yearly > 0 ? cost / yearly : 0 }] : [],
      )
      .sort((a, b) => b.yearly - a.yearly),
  });
}
