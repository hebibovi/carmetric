import { calculateMaintenance } from "@/lib/calculations/maintenance";
import type { CalculatorContent } from "../types";
import { amt, must } from "../format";

export const ex = must(
  calculateMaintenance({
    annualDistance: 15000,
    distanceUnit: "km",
    items: [
      {
        id: "oil",
        cost: 80,
        basis: "distance",
        frequencyMonths: undefined,
        intervalDistance: 10000,
      },
      {
        id: "tyres",
        cost: 800,
        basis: "distance",
        frequencyMonths: undefined,
        intervalDistance: 40000,
      },
      {
        id: "repairs",
        cost: 500,
        basis: "annual",
        frequencyMonths: undefined,
        intervalDistance: undefined,
      },
    ],
  }),
);
const line = (id: string) => ex.lines.find((l) => l.id === id)?.annual ?? 0;

export const maintenanceContent: CalculatorContent = {
  id: "maintenance",
  metaTitle: "Car Maintenance Cost Calculator – Plan Service Budget | CarMetric",
  metaDescription:
    "Plan a realistic car maintenance budget from your own service costs and intervals — oil, tyres, brakes, battery and repairs — as a monthly and annual figure.",
  h1: "Car maintenance cost calculator",
  formula: (
    <>
      <p>Each item is converted to an annual cost as follows:</p>
      <ul>
        <li>
          <strong>By time</strong> (battery, inspection): annual cost = cost per service × 12 ÷
          months between services.
        </li>
        <li>
          <strong>By distance</strong> (oil, tyres, brakes): annual cost = cost per service × annual
          distance ÷ distance between services.
        </li>
        <li>
          <strong>Repairs and other</strong> costs are a yearly amount, used as entered.
        </li>
      </ul>
      <p>
        The annual budget is the sum of all included items; the monthly budget is that total ÷ 12.
      </p>
    </>
  ),
  assumptions: (
    <ul>
      <li>
        Costs and intervals are your own planning estimates. CarMetric does not provide manufacturer
        service schedules or diagnose your car.
      </li>
      <li>
        If you leave the annual distance empty, oil, tyres and brakes are listed as “not included”
        instead of being guessed.
      </li>
      <li>
        Actual intervals depend on manufacturer guidance, driving conditions, vehicle age and use.
      </li>
    </ul>
  ),
  example: {
    scenario: (
      <p>
        An oil service costing 80 every 10,000 km, a set of tyres costing 800 every 40,000 km with
        15,000 km driven a year, and repairs of 500 a year.
      </p>
    ),
    steps: [
      { label: "Oil: 80 × 15,000 ÷ 10,000", value: amt(line("oil")) },
      { label: "Tyres: 800 × 15,000 ÷ 40,000", value: amt(line("tyres")) },
      { label: "Repairs and other", value: amt(line("repairs")) },
      { label: "Annual budget", value: amt(ex.annualBudget) },
      { label: "Monthly budget (÷ 12)", value: amt(ex.monthlyBudget) },
    ],
    conclusion: (
      <p>Setting aside {amt(ex.monthlyBudget)} a month covers all three items on average.</p>
    ),
  },
  faqs: [
    {
      question: "Where do I find the right service intervals?",
      answer: (
        <p>
          In your owner’s manual or service book, or from your dealer. For oil it is often
          “whichever comes first”, for example 10,000 km or 12 months.
        </p>
      ),
    },
    {
      question: "How much should I keep for unexpected repairs?",
      answer: (
        <p>
          It depends heavily on the car’s age, mileage and reliability record. Older cars out of
          warranty generally need a larger cushion. Use your own repair history if you have it.
        </p>
      ),
    },
  ],
};
