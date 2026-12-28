import { type CalcOutcome, Validator } from "@/lib/validation/validator";
import {
  calculateCustoms,
  type CustomsField,
  type CustomsInput,
  type CustomsResult,
} from "./customs";
import { calculateLoan, type LoanResult } from "./loan";

export interface CarImportInput {
  customs: CustomsInput;
  /** Registration, insurance, repairs and the like, in AZN. */
  otherCosts: number | undefined;
  /** Left out when the car is paid for in full. */
  loan?: {
    /** Share of the full cost paid at the start, 0 to 100. */
    downPercent: number | undefined;
    apr: number | undefined;
    termMonths: number | undefined;
  };
}

export type CarImportField = CustomsField | "otherCosts" | "downPercent" | "apr" | "termMonths";

/** All amounts in AZN. */
export interface CarImportResult {
  customs: CustomsResult;
  otherCosts: number;
  /** Car, transport, customs and other costs, without a loan. */
  cashCost: number;
  loan: LoanResult | undefined;
  /** `cashCost` plus the loan's interest. */
  totalCost: number;
}

/** What a car from abroad costs in all, and what a loan for it costs a month. */
export function calculateCarImport(
  input: CarImportInput,
): CalcOutcome<CarImportResult, CarImportField> {
  const v = new Validator<CarImportField>();
  const customs = calculateCustoms(input.customs);
  if (!customs.ok) v.errors.push(...customs.errors);
  v.warnings.push(...customs.warnings);
  const otherCosts = v.optionalNonNegative("otherCosts", input.otherCosts, "Other costs") ?? 0;
  const cashCost = (customs.ok ? customs.result.landedCost : 0) + otherCosts;

  let loan: LoanResult | undefined;
  if (input.loan) {
    const { apr, termMonths } = input.loan;
    const share = v.number("downPercent", input.loan.downPercent, "Down payment", {
      required: true,
      min: 0,
      max: 100,
    });
    // Any price will do to check the terms while the car is not filled in yet.
    const vehiclePrice = customs.ok ? cashCost : 1;
    const downPayment = (vehiclePrice * (share ?? 0)) / 100;
    const outcome = calculateLoan({ vehiclePrice, downPayment, apr, termMonths });
    const here = <I extends { field: string }>(issue: I) => ({
      ...issue,
      field: (issue.field === "downPayment" ? "downPercent" : issue.field) as CarImportField,
    });
    if (!outcome.ok) v.errors.push(...outcome.errors.map(here));
    else loan = outcome.result;
    v.warnings.push(...outcome.warnings.map(here));
  }

  if (!customs.ok || !v.valid) return v.fail();
  return v.succeed({
    customs: customs.result,
    otherCosts,
    cashCost,
    loan,
    totalCost: cashCost + (loan?.totalInterest ?? 0),
  });
}
