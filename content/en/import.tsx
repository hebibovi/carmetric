import { calculateCarImport } from "@/lib/calculations/car-import";
import { md } from "@/lib/i18n/markdown";
import { amt, must } from "../format";
import type { CalculatorContent } from "../types";
import { exInput } from "./customs";

export const ex = must(
  calculateCarImport({
    customs: exInput,
    otherCosts: 500,
    loan: { downPercent: 20, apr: 12, termMonths: 40 },
  }),
);
const interest = ex.loan?.totalInterest ?? 0;
const payment = ex.loan?.monthlyPayment ?? 0;
const azn = (n: number) => `₼${amt(n)}`;

export const importContent: CalculatorContent = {
  id: "import",
  metaTitle: "Cost of Importing a Car to Azerbaijan – Full Price | CarMetric",
  metaDescription:
    "See what a car from abroad costs you in all: price, transport, Azerbaijan customs, other costs and loan interest, with the monthly payment.",
  h1: "What a car from abroad really costs",
  formula: md(`
1. **Without a loan** = car price + transport and insurance + customs charges + other costs.
2. **Customs charges** are worked out as in the [customs calculator](/customs-calculator).
3. **Down payment** = that sum × the share you choose. The rest is the loan.
4. **Loan interest** = monthly payment × months − loan, as in the [loan calculator](/auto-loan-calculator).
5. **In all** = the cost without a loan + loan interest.`),
  assumptions: md(`
- Everything is in manat. Dollar prices are converted at the official rate.
- The loan is taken to cover all costs except the down payment. A bank may finance only part of them.
- Bank fees and compulsory loan insurance are not included. Add them to “Other costs”.
- Customs has to be paid before the car can be registered, so ask the bank when it pays out.`),
  example: {
    scenario: md(
      "A five-year-old 2000 cm³ petrol car for $12,000, with $1,500 for transport and ₼500 of other costs. 20% down, 40 months at 12%.",
    ),
    steps: [
      { label: "Car and transport", value: azn(ex.customs.customsValue) },
      { label: "Customs charges", value: azn(ex.customs.totalCharges) },
      { label: "Without a loan", value: azn(ex.cashCost) },
      { label: "Loan interest", value: azn(interest) },
      { label: "Monthly payment", value: azn(payment) },
    ],
    conclusion: md(`The car costs ${azn(ex.totalCost)} in all.`),
  },
  faqs: [
    {
      question: "Why is the total higher than the price plus customs?",
      answer: md(
        "Because the interest of the loan is part of it. “Without a loan” shows the sum you would pay at once.",
      ),
    },
    {
      question: "Do I have to enter the car again after the customs calculator?",
      answer: md(
        "No. The car and its price stay the same on both pages until you reload the site.",
      ),
    },
  ],
};
