import { CUSTOMS_AZ } from "@/lib/constants/customs-az";
import { type CalcOutcome, sumDefined, Validator } from "@/lib/validation/validator";

export type CustomsFuel = "petrol" | "diesel" | "hybrid" | "hybridDiesel" | "electric";
export type CarAge = keyof typeof CUSTOMS_AZ.utilisationFee;
export type PriceCurrency = "USD" | "AZN";

export interface CustomsInput {
  carPrice: number | undefined;
  /** Transport and insurance to the border, in the same currency as the price. */
  shipping: number | undefined;
  priceCurrency: PriceCurrency;
  /** AZN per 1 USD. */
  usdRate: number | undefined;
  /** Ignored for electric cars. */
  engineCc: number | undefined;
  fuel: CustomsFuel;
  age: CarAge;
  /** Made in and shipped from the same free-trade country: no import duty. */
  freeTradeOrigin: boolean;
  vatExempt: boolean;
  /** Broker, expertise, registration etc. in AZN. */
  otherFees: number | undefined;
}

export type CustomsField = "carPrice" | "shipping" | "usdRate" | "engineCc" | "otherFees";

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
  otherFees: number;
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
  const usdRate = v.positive("usdRate", input.usdRate, "Exchange rate");
  const cc = electric
    ? 0
    : v.number("engineCc", input.engineCc, "Engine capacity", {
        required: true,
        min: 0,
        minExclusive: true,
        max: 10_000,
      });
  const otherFees = v.optionalNonNegative("otherFees", input.otherFees, "Other fees") ?? 0;
  if (price === undefined || usdRate === undefined || cc === undefined || !v.valid) {
    return v.fail();
  }
  if (!electric) {
    v.warnBelow(
      "engineCc",
      cc,
      500,
      "Enter the capacity in cm³, not litres: a 2.0 L engine is about 2000 cm³.",
    );
  }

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
  const vat = input.vatExempt ? 0 : vatBase * CUSTOMS_AZ.vatRate;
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
    otherFees,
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
    otherFees,
    totalCharges,
    landedCost: customsValue + totalCharges,
  });
}
