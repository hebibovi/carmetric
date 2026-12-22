import { calculateLoan } from "@/lib/calculations/loan";
import type { CalculatorContent } from "../types";
import { amt, must } from "../format";

export const ex = must(
  calculateLoan({
    vehiclePrice: 30000,
    downPayment: 5000,
    tradeInValue: 2000,
    fees: 500,
    financeFees: true,
    apr: 6,
    termMonths: 60,
    extraMonthlyPayment: 100,
  }),
);

export const loanContent: CalculatorContent = {
  id: "loan",
  metaTitle: "Auto Loan Calculator – Monthly Payment & Interest | CarMetric",
  metaDescription:
    "Calculate your car loan payment, total interest and total cost from price, down payment, trade-in, fees, APR and term — and see how extra payments shorten the loan.",
  h1: "Auto loan calculator",
  intro: (
    <p>
      Enter the vehicle price, what you’re putting down, the APR and the term to see your monthly
      payment, the interest you’ll pay over the loan, and a year-by-year amortization. Add an extra
      monthly payment to see how much sooner you’d be debt-free.
    </p>
  ),
  formula: (
    <>
      <ol>
        <li>
          <strong>Amount financed (P)</strong> = vehicle price + fees (only if financed) − down
          payment − trade-in.
        </li>
        <li>
          <strong>Monthly rate (r)</strong> = APR ÷ 100 ÷ 12.
        </li>
        <li>
          <strong>Monthly payment</strong> = P × r × (1 + r)<sup>n</sup> ÷ ((1 + r)<sup>n</sup> −
          1), where n is the number of months. At 0% APR the payment is simply P ÷ n.
        </li>
        <li>
          <strong>Total interest</strong> = payment × n − P.
        </li>
        <li>
          <strong>Extra payments</strong> are simulated month by month: each month interest is added
          to the balance, then the payment plus the extra is subtracted, until the balance reaches
          zero.
        </li>
      </ol>
    </>
  ),
  assumptions: (
    <ul>
      <li>
        A fixed APR, monthly compounding and equal monthly payments made at the end of each month.
      </li>
      <li>Fees paid upfront are shown separately and are not part of the amount financed.</li>
      <li>
        Sales tax, registration, insurance and lender-specific terms are not included. Your lender’s
        figure may differ slightly because of payment timing and rounding.
      </li>
      <li>This is an illustration, not a loan offer or lending advice.</li>
    </ul>
  ),
  example: {
    scenario: (
      <p>
        A 30,000 car with 5,000 down, a 2,000 trade-in and 500 of fees added to the loan, at 6% APR
        over 60 months.
      </p>
    ),
    steps: [
      { label: "Amount financed: 30,000 + 500 − 5,000 − 2,000", value: amt(ex.amountFinanced) },
      { label: "Monthly rate: 6 ÷ 100 ÷ 12", value: "0.005" },
      { label: "Monthly payment", value: amt(ex.monthlyPayment) },
      { label: "Total interest over 60 months", value: amt(ex.totalInterest) },
      {
        label: "With 100 extra per month: paid off in",
        value: `${ex.extra?.payoffMonths ?? 0} months`,
      },
      { label: "Interest saved", value: amt(ex.extra?.interestSaved ?? 0) },
    ],
    conclusion: (
      <p>
        Paying 100 more each month clears the loan {ex.extra?.monthsSaved} months early and saves{" "}
        {amt(ex.extra?.interestSaved ?? 0)} in interest.
      </p>
    ),
  },
  faqs: [
    {
      question: "What is APR, and is it the same as the interest rate?",
      answer: (
        <p>
          APR (annual percentage rate) is the yearly cost of borrowing. Depending on your country it
          may include some lender fees. CarMetric uses the APR you enter as a fixed annual rate,
          divided by 12 for each month.
        </p>
      ),
    },
    {
      question: "Should I add fees to the loan or pay them upfront?",
      answer: (
        <p>
          Financing fees keeps cash in your pocket today, but you pay interest on them for the whole
          term. Toggle “Add fees to the loan” to compare the total interest both ways.
        </p>
      ),
    },
    {
      question: "Is a longer term cheaper?",
      answer: (
        <p>
          The monthly payment is lower, but you pay interest for longer, so the total cost is
          higher. Long terms also make it more likely you’ll owe more than the car is worth for a
          while.
        </p>
      ),
    },
    {
      question: "How accurate is the extra-payment estimate?",
      answer: (
        <p>
          It assumes every extra payment goes straight to principal and that your lender doesn’t
          charge early-repayment fees. Check both with your lender before relying on it.
        </p>
      ),
    },
    {
      question: "Why can’t my down payment exceed the price?",
      answer: (
        <p>
          The amount financed can’t be negative. If your down payment and trade-in cover the whole
          price, there’s nothing to borrow and no loan to calculate.
        </p>
      ),
    },
  ],
};
