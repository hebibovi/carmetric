import { CUSTOMS_AZ } from "@/lib/constants/customs-az";
import { type CalcOutcome, sumDefined, Validator } from "@/lib/validation/validator";

/** A hybrid is charged like any car with the same engine. */
export type CustomsFuel = "petrol" | "diesel" | "electric";
export type CarAge = keyof typeof CUSTOMS_AZ.utilisationFee;
export type PriceCurrency = "USD" | "AZN";

export interface CustomsInput {
  carPrice: number | undefined;
  /** Transport and insurance to the border, in the same currency as the price. */
  shipping: number | undefined;
  priceCurrency: PriceCurrency;
  /** Ignored for electric cars. */
  engineCc: number | undefined;
  fuel: CustomsFuel;
  age: CarAge;
  /** Made in and shipped from the same free-trade country: no import duty. */
  freeTradeOrigin: boolean;
}

/** Age group of a car of this model year, taken as built in the middle of it. */
export function ageOfModelYear(year: number, today = new Date()): CarAge {
  const age = today.getFullYear() + today.getMonth() / 12 - (year + 0.5);
  if (age <= 1) return "upTo1";
  if (age <= 3) return "from1To3";
  if (age <= 4) return "from3To4";
  return age <= 7 ? "from4To7" : "over7";
}

export type CustomsField = "carPrice" | "shipping" | "engineCc";

const LITRES_ENTERED = "Enter the capacity in cm³, not litres: a 2.0 L engine is about 2000 cm³.";

/** All amounts in AZN. */
export interface CustomsResult {
  carPrice: number;
  shipping: number;
  customsValue: number;
  dutyUsdPerCc: number | undefined;
  duty: number;
  exciseBase: number;
  exciseCoefficient: number;
  excise: number;
  vat: number;
  clearanceFee: number;
  certificateFee: number;
  /** Including VAT. */
  electronicServiceFee: number;
  utilisationFee: number;
  /** Everything payable on top of the car and its transport. */
  totalCharges: number;
  landedCost: number;
}

export function exciseForEngine(cc: number, olderThan3Years: boolean): number {
  const band = CUSTOMS_AZ.excise.findLast((b) => cc > b.over) ?? CUSTOMS_AZ.excise[0];
  return olderThan3Years
    ? band.baseUsed + (cc - band.over) * band.perCcUsed
    : band.base + (cc - band.over) * band.perCc;
}

export function clearanceFeeFor(customsValue: number): number {
  const tier = CUSTOMS_AZ.clearanceFee.find((t) => customsValue <= t.upTo);
  return (tier ?? CUSTOMS_AZ.clearanceFee[CUSTOMS_AZ.clearanceFee.length - 1]).fee;
}

export function calculateCustoms(input: CustomsInput): CalcOutcome<CustomsResult, CustomsField> {
  const v = new Validator<CustomsField>();
  const electric = input.fuel === "electric";
  const price = v.positive("carPrice", input.carPrice, "Car price");
  const shipping = v.optionalNonNegative("shipping", input.shipping, "Transport and insurance");
  const cc = electric
    ? 0
    : v.number("engineCc", input.engineCc, "Engine capacity", {
        required: true,
        min: 0,
        minExclusive: true,
        max: 10_000,
      });
  if (!electric && cc !== undefined && cc < 100) {
    v.error("engineCc", "out_of_range", LITRES_ENTERED);
  }
  if (price === undefined || cc === undefined || !v.valid) {
    return v.fail();
  }
  if (!electric) {
    v.warnBelow("engineCc", cc, 500, LITRES_ENTERED);
  }

  const { usdRate } = CUSTOMS_AZ;
  const toAzn = input.priceCurrency === "USD" ? usdRate : 1;
  const carPrice = price * toAzn;
  const shippingAzn = (shipping ?? 0) * toAzn;
  const customsValue = carPrice + shippingAzn;

  const olderThan1 = input.age !== "upTo1";
  const olderThan3 = olderThan1 && input.age !== "from1To3";
  const { dutyUsdPerCc: dutyRates } = CUSTOMS_AZ;
  const dutyUsdPerCc = electric
    ? undefined
    : dutyRates[olderThan1 ? "used" : "new"][cc <= dutyRates.smallEngineMaxCc ? "small" : "large"];
  const fullDuty =
    dutyUsdPerCc === undefined
      ? customsValue * CUSTOMS_AZ.electricDuty[olderThan3 ? "used" : "new"]
      : cc * dutyUsdPerCc * usdRate;
  const duty = input.freeTradeOrigin ? 0 : fullDuty;

  const exciseBase = electric ? 0 : exciseForEngine(cc, olderThan3);
  const exciseCoefficient =
    input.fuel !== "electric" && input.age === "over7"
      ? CUSTOMS_AZ.exciseOldCoefficient[input.fuel]
      : 1;
  const excise = exciseBase * exciseCoefficient;

  const clearanceFee = clearanceFeeFor(customsValue);
  const certificateFee = CUSTOMS_AZ.vehicleCertificateFee;
  const vatBase = customsValue + duty + excise + clearanceFee + certificateFee;
  const vat = vatBase * CUSTOMS_AZ.vatRate;
  const electronicServiceFee = CUSTOMS_AZ.electronicServiceFee * (1 + CUSTOMS_AZ.vatRate);
  const utilisationFee = CUSTOMS_AZ.utilisationFee[input.age];
  const totalCharges = sumDefined(
    duty,
    excise,
    vat,
    clearanceFee,
    certificateFee,
    electronicServiceFee,
    utilisationFee,
  );

  return v.succeed({
    carPrice,
    shipping: shippingAzn,
    customsValue,
    dutyUsdPerCc,
    duty,
    exciseBase,
    exciseCoefficient,
    excise,
    vat,
    clearanceFee,
    certificateFee,
    electronicServiceFee,
    utilisationFee,
    totalCharges,
    landedCost: customsValue + totalCharges,
  });
}
