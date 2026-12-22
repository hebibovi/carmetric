import { calculateMaintenance } from "@/lib/calculations/maintenance";
import type { CalculatorContent } from "../types";
import { amt, must } from "../format";

export const ex = must(
  calculateMaintenance({
    annualDistance: 15000,
    distanceUnit: "km",
    items: [
      { id: "oil", cost: 80, basis: "months", frequencyMonths: 6, intervalDistance: undefined },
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
  intro: (
    <p>
      Servicing costs arrive in lumps: an oil change here, a set of tyres there. Enter what each job
      costs you and how often it comes round, and CarMetric turns it into a steady monthly amount to
      set aside.
    </p>
  ),
  formula: (
    <>
      <p>Each item is converted to an annual cost using the one basis you choose for it:</p>
      <ul>
        <li>
          <strong>By time</strong>: annual cost = cost per service × 12 ÷ months between services.
        </li>
        <li>
          <strong>By distance</strong>: annual cost = cost per service × annual distance ÷ distance
          between services.
        </li>
        <li>
          <strong>Per year</strong> items, such as a repairs contingency, are used as entered.
        </li>
      </ul>
      <p>
        The annual budget is the sum of all included items; the monthly budget is that total ÷ 12.
        Each item uses exactly one basis, so nothing is counted twice.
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
        If you budget an item by distance but leave annual distance empty, that item is listed as
        “not included” instead of being guessed.
      </li>
      <li>
        Actual intervals depend on manufacturer guidance, driving conditions, vehicle age and use.
      </li>
    </ul>
  ),
  example: {
    scenario: (
      <p>
        An oil service costing 80 every 6 months, a set of tyres costing 800 every 40,000 km with
        15,000 km driven a year, and a 500-a-year repairs contingency.
      </p>
    ),
    steps: [
      { label: "Oil: 80 × 12 ÷ 6", value: amt(line("oil")) },
      { label: "Tyres: 800 × 15,000 ÷ 40,000", value: amt(line("tyres")) },
      { label: "Repairs contingency", value: amt(line("repairs")) },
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
          In your owner’s manual or service book, or from your dealer. Many cars use “whichever
          comes first” rules — for example 12 months or 15,000 km. Pick the basis that you’ll reach
          first with your driving.
        </p>
      ),
    },
    {
      question: "Why do I have to choose time or distance for each item?",
      answer: (
        <p>
          Counting an item both ways would double its cost. Choosing one basis keeps the budget
          honest and makes it clear how each figure was reached.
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
    {
      question: "Should I include this in the ownership calculator?",
      answer: (
        <p>
          Yes — copy the annual budget into the “Maintenance” field of the car ownership cost
          calculator to see it alongside fuel, insurance and depreciation.
        </p>
      ),
    },
  ],
};
