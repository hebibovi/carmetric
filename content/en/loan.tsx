import { calculateLoan } from "@/lib/calculations/loan";
import type { CalculatorContent } from "../types";
import { amt, must } from "../format";

export const ex = must(
  calculateLoan({
    vehiclePrice: 30000,
    downPayment: 5000,
    apr: 6,
    termMonths: 60,
  }),
);

export const loanContent: CalculatorContent = {
  id: "loan",
  metaTitle: "Auto Loan Calculator – Monthly Payment & Interest | CarMetric",
  metaDescription:
    "Calculate your car loan payment, total interest and total cost from price, down payment, APR and term, with a year-by-year schedule.",
  h1: "Auto loan calculator",
  formula: (
    <>
      <ol>
        <li>
          <strong>Amount financed (P)</strong> = vehicle price − down payment.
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
      </ol>
    </>
  ),
  assumptions: (
    <ul>
      <li>
        A fixed APR, monthly compounding and equal monthly payments made at the end of each month.
      </li>
      <li>If you trade in your old car, add its value to the down payment.</li>
      <li>
        Lender fees, sales tax, registration, insurance and lender-specific terms are not included.
        Your lender’s figure may differ slightly because of payment timing and rounding.
      </li>
      <li>This is an illustration, not a loan offer or lending advice.</li>
    </ul>
  ),
  example: {
    scenario: <p>A 30,000 car with 5,000 down, at 6% APR over 60 months.</p>,
    steps: [
      { label: "Amount financed: 30,000 − 5,000", value: amt(ex.amountFinanced) },
      { label: "Monthly rate: 6 ÷ 100 ÷ 12", value: "0.005" },
      { label: "Monthly payment", value: amt(ex.monthlyPayment) },
      { label: "Total interest over 60 months", value: amt(ex.totalInterest) },
    ],
    conclusion: (
      <p>
        You pay {amt(ex.monthlyPayment)} a month, and the car costs {amt(ex.totalCostOfVehicle)}{" "}
        including interest.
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
      question: "Why can’t my down payment exceed the price?",
      answer: (
        <p>
          The amount financed can’t be negative. If your down payment covers the whole price,
          there’s nothing to borrow and no loan to calculate.
        </p>
      ),
    },
  ],
};
