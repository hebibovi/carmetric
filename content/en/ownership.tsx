import { calculateOwnership } from "@/lib/calculations/ownership";
import type { CalculatorContent } from "../types";
import { amt, must, num } from "../format";

export const ex = must(
  calculateOwnership({
    annualDistance: 15000,
    distanceUnit: "km",
    consumption: 7,
    consumptionUnit: "L/100km",
    fuelPrice: 1.5,
    priceVolumeUnit: "L",
    insurancePerYear: 900,
    taxPerYear: 300,
    maintenancePerYear: 600,
    parkingPerMonth: 50,
    financePerMonth: 400,
    otherPerYear: 200,
    purchasePrice: 30000,
    resaleValue: 15000,
    ownershipYears: 5,
    oneTimeFees: 1200,
  }),
);

export const ownershipContent: CalculatorContent = {
  id: "ownership",
  metaTitle: "Car Ownership Cost Calculator – Monthly & Annual Costs | CarMetric",
  metaDescription:
    "Work out what a car really costs per month and year: fuel, insurance, tax, servicing, parking and loan payments, plus depreciation shown separately. Free, no sign-up.",
  h1: "Car ownership cost calculator",
  intro: (
    <p>
      The sticker price is only the start. Add your driving, fuel and running costs to see the
      monthly cash leaving your account, and — separately — the economic cost of ownership once
      depreciation is counted.
    </p>
  ),
  formula: (
    <>
      <p>All recurring costs are converted to annual amounts first:</p>
      <ul>
        <li>
          Fuel per year = annual distance (km) × consumption (L/100 km) ÷ 100 × price per litre.
        </li>
        <li>Parking and finance payments per year = monthly amount × 12.</li>
        <li>Insurance, tax, maintenance and other costs are already annual.</li>
      </ul>
      <p>CarMetric then shows two figures that are deliberately never added together:</p>
      <ol>
        <li>
          <strong>Cash outflow</strong> = running costs + loan payments + one-time fees spread over
          the ownership period. This is what your budget feels each month.
        </li>
        <li>
          <strong>Economic cost</strong> = running costs + spread one-time fees +{" "}
          <strong>depreciation</strong>, where depreciation per month = (purchase price − expected
          resale value) ÷ (years × 12). Loan payments are excluded, because they repay the purchase
          price that depreciation already accounts for.
        </li>
      </ol>
    </>
  ),
  assumptions: (
    <ul>
      <li>
        Counting both loan payments and the full purchase price would charge you for the car twice —
        that’s why the views are separate.
      </li>
      <li>
        Loan interest is a real economic cost, but its split from principal changes over the loan.
        If you want it in the economic view, add your estimated annual interest under “Other costs”.
        The auto loan calculator shows total interest.
      </li>
      <li>
        A resale value above the purchase price is allowed (some cars appreciate) but flagged as an
        optimistic scenario, producing negative depreciation.
      </li>
      <li>Every amount is your own estimate. There are no built-in prices or insurance quotes.</li>
    </ul>
  ),
  example: {
    scenario: (
      <p>
        15,000 km a year at 7 L/100 km with fuel at 1.50 per litre; insurance 900, tax 300 and
        maintenance 600 per year; parking 50 and a loan payment of 400 per month; other costs 200
        per year. The car cost 30,000 with 1,200 in one-time fees and should sell for 15,000 after 5
        years.
      </p>
    ),
    steps: [
      { label: "Fuel per year: 1,050 L × 1.50", value: amt(ex.annualFuelCost) },
      { label: "Running costs per year", value: amt(ex.annualRunningCost) },
      { label: "Depreciation per month: 15,000 ÷ 60", value: amt(ex.monthlyDepreciation ?? 0) },
      { label: "One-time fees per month: 1,200 ÷ 60", value: amt(ex.monthlyOneTimeFees ?? 0) },
      { label: "Monthly cash outflow", value: amt(ex.cashFlow.monthly) },
      { label: "Monthly economic cost", value: amt(ex.economic.monthly) },
    ],
    conclusion: (
      <p>
        About {amt(ex.cashFlow.monthly)} leaves the account each month while the loan runs. The
        economic cost, {amt(ex.economic.monthly)} a month or{" "}
        {num(ex.economic.costPerDistanceUnit, 3)} per km, is what the car consumes in value whether
        or not it is financed.
      </p>
    ),
  },
  faqs: [
    {
      question: "Which figure should I use for my budget?",
      answer: (
        <p>
          Use the cash outflow for month-to-month budgeting — it’s what your bank account sees. Use
          the economic cost to compare cars or decide whether to keep or replace one, because it
          captures the value the car loses even after the loan is paid off.
        </p>
      ),
    },
    {
      question: "Why isn’t my loan payment in the economic cost?",
      answer: (
        <p>
          A loan payment is mostly the purchase price paid back over time. Depreciation already
          measures the part of that price you actually lose, so adding loan payments too would count
          the car twice.
        </p>
      ),
    },
    {
      question: "How do I estimate the resale value?",
      answer: (
        <p>
          Look at listings for the same model at the age and mileage you expect to sell at, and use
          a conservative figure. Resale values swing with the market, so try a pessimistic and an
          optimistic number to see the range.
        </p>
      ),
    },
    {
      question: "I bought the car with cash. What do I enter?",
      answer: (
        <p>
          Leave the finance payment empty and enter the purchase price, resale value and ownership
          period. The cash outflow then shows running costs, and the economic cost adds
          depreciation.
        </p>
      ),
    },
    {
      question: "Is the cost per kilometre useful?",
      answer: (
        <p>
          Yes, it’s a good way to compare cars that are driven different amounts, or to judge
          whether a long commute is worth it. It is the annual figure divided by your annual
          distance.
        </p>
      ),
    },
  ],
};
