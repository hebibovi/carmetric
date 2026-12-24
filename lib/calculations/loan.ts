import { type CalcOutcome, EPSILON, Validator } from "@/lib/validation/validator";

export interface LoanInput {
  vehiclePrice: number | undefined;
  downPayment: number | undefined;
  /** Annual percentage rate, e.g. 6.9 for 6.9%. 0 is allowed. */
  apr: number | undefined;
  termMonths: number | undefined;
}

export type LoanField = "vehiclePrice" | "downPayment" | "apr" | "termMonths";

export const SUGGESTED_TERMS = [12, 24, 36, 48, 60, 72, 84] as const;
/** Hard safety cap for amortisation loops (50 years). */
export const MAX_TERM_MONTHS = 600;

export interface AmortizationYear {
  year: number;
  principal: number;
  interest: number;
  endingBalance: number;
}

export interface LoanResult {
  amountFinanced: number;
  monthlyRate: number;
  monthlyPayment: number;
  termMonths: number;
  totalScheduledPayments: number;
  totalInterest: number;
  downPayment: number;
  /** Down payment + all scheduled payments. */
  totalCostOfVehicle: number;
  schedule: AmortizationYear[];
}

/** Standard fixed-rate annuity payment. */
export function monthlyPayment(principal: number, monthlyRate: number, months: number): number {
  if (principal <= 0) return 0;
  if (monthlyRate === 0) return principal / months;
  const growth = Math.pow(1 + monthlyRate, months);
  return (principal * monthlyRate * growth) / (growth - 1);
}

/** Remaining balances below this (a millionth of a currency unit) count as paid off. */
const BALANCE_TOLERANCE = 1e-6;

/** Month-by-month amortisation. Stops when the balance is paid or the cap is reached. */
export function amortize(
  principal: number,
  monthlyRate: number,
  payment: number,
  maxMonths: number,
): AmortizationYear[] {
  let balance = principal;
  let months = 0;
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
  return schedule;
}

export function calculateLoan(input: LoanInput): CalcOutcome<LoanResult, LoanField> {
  const v = new Validator<LoanField>();
  const price = v.positive("vehiclePrice", input.vehiclePrice, "Vehicle price");
  const down = v.optionalNonNegative("downPayment", input.downPayment, "Down payment") ?? 0;
  const apr = v.nonNegative("apr", input.apr, "APR");
  const term = v.number("termMonths", input.termMonths, "Loan term", {
    required: true,
    min: 1,
    max: MAX_TERM_MONTHS,
    integer: true,
  });

  v.warnAbove("apr", apr, 30, "An APR above 30% is unusually high. Check the rate.");
  v.warnAbove("termMonths", term, 96, "Terms longer than 96 months are uncommon for auto loans.");

  if (price === undefined || apr === undefined || term === undefined || !v.valid) {
    return v.fail();
  }

  if (down > price + EPSILON) {
    v.error("downPayment", "invalid_combination", "Down payment cannot exceed the vehicle price.");
    return v.fail();
  }

  const principal = Math.max(0, price - down);
  if (principal === 0) {
    v.warn("downPayment", "Nothing left to finance — the price is fully covered upfront.");
  }

  const monthlyRate = apr / 100 / 12;
  const payment = monthlyPayment(principal, monthlyRate, term);
  const totalScheduledPayments = payment * term;
  const totalInterest = totalScheduledPayments - principal;

  return v.succeed({
    amountFinanced: principal,
    monthlyRate,
    monthlyPayment: payment,
    termMonths: term,
    totalScheduledPayments,
    totalInterest,
    downPayment: down,
    totalCostOfVehicle: down + totalScheduledPayments,
    schedule: amortize(principal, monthlyRate, payment, term),
  });
}
