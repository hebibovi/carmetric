import { type CalcOutcome, EPSILON, Validator } from "@/lib/validation/validator";

export interface LoanInput {
  vehiclePrice: number | undefined;
  downPayment: number | undefined;
  tradeInValue: number | undefined;
  fees: number | undefined;
  /** When true, fees are added to the amount financed instead of paid upfront. */
  financeFees: boolean;
  /** Annual percentage rate, e.g. 6.9 for 6.9%. 0 is allowed. */
  apr: number | undefined;
  termMonths: number | undefined;
  extraMonthlyPayment: number | undefined;
}

export type LoanField =
  | "vehiclePrice"
  | "downPayment"
  | "tradeInValue"
  | "fees"
  | "apr"
  | "termMonths"
  | "extraMonthlyPayment";

export const SUGGESTED_TERMS = [12, 24, 36, 48, 60, 72, 84] as const;
/** Hard safety cap for amortisation loops (50 years). */
export const MAX_TERM_MONTHS = 600;

export interface AmortizationYear {
  year: number;
  principal: number;
  interest: number;
  endingBalance: number;
}

export interface ExtraPaymentResult {
  extraMonthlyPayment: number;
  payoffMonths: number;
  totalInterest: number;
  totalPaid: number;
  interestSaved: number;
  monthsSaved: number;
}

export interface LoanResult {
  amountFinanced: number;
  monthlyRate: number;
  monthlyPayment: number;
  termMonths: number;
  totalScheduledPayments: number;
  totalInterest: number;
  /** Fees paid upfront (0 when fees are financed). */
  upfrontFees: number;
  /** Down payment + trade-in value. */
  downPaymentAndTradeIn: number;
  /** Down payment + upfront fees. Trade-in is not cash and is excluded. */
  upfrontCash: number;
  /** Down payment + trade-in + upfront fees + all scheduled payments. */
  totalCostOfVehicle: number;
  schedule: AmortizationYear[];
  /** Present only when an extra monthly payment > 0 is entered. */
  extra: ExtraPaymentResult | undefined;
}

/** Standard fixed-rate annuity payment. */
export function monthlyPayment(principal: number, monthlyRate: number, months: number): number {
  if (principal <= 0) return 0;
  if (monthlyRate === 0) return principal / months;
  const growth = Math.pow(1 + monthlyRate, months);
  return (principal * monthlyRate * growth) / (growth - 1);
}

interface AmortizationRun {
  months: number;
  totalInterest: number;
  totalPaid: number;
  schedule: AmortizationYear[];
}

/** Remaining balances below this (a millionth of a currency unit) count as paid off. */
const BALANCE_TOLERANCE = 1e-6;

/** Month-by-month amortisation. Stops when the balance is paid or the cap is reached. */
export function amortize(
  principal: number,
  monthlyRate: number,
  payment: number,
  maxMonths: number,
): AmortizationRun {
  let balance = principal;
  let months = 0;
  let totalInterest = 0;
  let totalPaid = 0;
  const schedule: AmortizationYear[] = [];
  let yearPrincipal = 0;
  let yearInterest = 0;

  while (balance > BALANCE_TOLERANCE && months < maxMonths) {
    months += 1;
    const interest = balance * monthlyRate;
    const paid = Math.min(payment, balance + interest);
    const principalPaid = paid - interest;
    balance -= principalPaid;
    if (balance < BALANCE_TOLERANCE) balance = 0;
    totalInterest += interest;
    totalPaid += paid;
    yearPrincipal += principalPaid;
    yearInterest += interest;
    if (months % 12 === 0 || balance === 0 || months === maxMonths) {
      schedule.push({
        year: Math.ceil(months / 12),
        principal: yearPrincipal,
        interest: yearInterest,
        endingBalance: balance,
      });
      yearPrincipal = 0;
      yearInterest = 0;
    }
  }
  return { months, totalInterest, totalPaid, schedule };
}

export function calculateLoan(input: LoanInput): CalcOutcome<LoanResult, LoanField> {
  const v = new Validator<LoanField>();
  const price = v.positive("vehiclePrice", input.vehiclePrice, "Vehicle price");
  const down = v.optionalNonNegative("downPayment", input.downPayment, "Down payment") ?? 0;
  const tradeIn = v.optionalNonNegative("tradeInValue", input.tradeInValue, "Trade-in value") ?? 0;
  const fees = v.optionalNonNegative("fees", input.fees, "Fees") ?? 0;
  const apr = v.nonNegative("apr", input.apr, "APR");
  const term = v.number("termMonths", input.termMonths, "Loan term", {
    required: true,
    min: 1,
    max: MAX_TERM_MONTHS,
    integer: true,
  });
  const extraPayment =
    v.optionalNonNegative("extraMonthlyPayment", input.extraMonthlyPayment, "Extra payment") ?? 0;

  v.warnAbove("apr", apr, 30, "An APR above 30% is unusually high. Check the rate.");
  v.warnAbove("termMonths", term, 96, "Terms longer than 96 months are uncommon for auto loans.");

  if (price === undefined || apr === undefined || term === undefined || !v.valid) {
    return v.fail();
  }

  const eligibleFees = input.financeFees ? fees : 0;
  if (down > price + eligibleFees + EPSILON) {
    v.error(
      "downPayment",
      "invalid_combination",
      "Down payment cannot exceed the vehicle price plus financed fees.",
    );
  }
  const amountFinanced = price + eligibleFees - down - tradeIn;
  if (amountFinanced < -EPSILON && !v.hasError("downPayment")) {
    v.error(
      "tradeInValue",
      "invalid_combination",
      "Down payment and trade-in exceed the price — the amount financed would be negative.",
    );
  }
  if (!v.valid) return v.fail();

  const principal = Math.max(0, amountFinanced);
  if (principal === 0) {
    v.warn("downPayment", "Nothing left to finance — the price is fully covered upfront.");
  }

  const monthlyRate = apr / 100 / 12;
  const payment = monthlyPayment(principal, monthlyRate, term);
  const totalScheduledPayments = payment * term;
  const totalInterest = totalScheduledPayments - principal;
  const upfrontFees = input.financeFees ? 0 : fees;
  const standard = amortize(principal, monthlyRate, payment, term);

  let extra: ExtraPaymentResult | undefined;
  if (extraPayment > 0 && principal > 0) {
    const run = amortize(principal, monthlyRate, payment + extraPayment, term);
    extra = {
      extraMonthlyPayment: extraPayment,
      payoffMonths: run.months,
      totalInterest: run.totalInterest,
      totalPaid: run.totalPaid,
      interestSaved: totalInterest - run.totalInterest,
      monthsSaved: term - run.months,
    };
  }

  return v.succeed({
    amountFinanced: principal,
    monthlyRate,
    monthlyPayment: payment,
    termMonths: term,
    totalScheduledPayments,
    totalInterest,
    upfrontFees,
    downPaymentAndTradeIn: down + tradeIn,
    upfrontCash: down + upfrontFees,
    totalCostOfVehicle: down + tradeIn + upfrontFees + totalScheduledPayments,
    schedule: standard.schedule,
    extra,
  });
}
