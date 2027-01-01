import { calculateYearly } from "@/lib/calculations/yearly";
import { INSURANCE_AZ, insurancePremium } from "@/lib/constants/insurance-az";
import type { CalculatorContent } from "../types";
import { amt, must, num } from "../format";

export const ex = must(
  calculateYearly({
    annualDistance: 15000,
    distanceUnit: "km",
    consumption: 8,
    consumptionUnit: "L/100km",
    fuelPrice: 1.35,
    priceVolumeUnit: "L",
    service: 900,
    insurance: insurancePremium(2000),
    loanPayment: undefined,
  }),
);
const part = (id: string) => ex.parts.find((p) => p.id === id)?.yearly ?? 0;

export const yearlyContent: CalculatorContent = {
  id: "yearly",
  metaTitle: "Yearly Car Cost Calculator – Fuel, Service, Insurance | Roadsum",
  metaDescription:
    "What does your car cost in a year? Fuel, service, compulsory insurance in Azerbaijan and loan payments in one figure, per year, per month and per km.",
  h1: "What a car costs in a year",
  formula: (
    <ul>
      <li>
        <strong>Fuel</strong> = distance per year × consumption ÷ 100 × price.
      </li>
      <li>
        <strong>Loan</strong> = monthly payment × 12.
      </li>
      <li>
        <strong>Cost per year</strong> = fuel + service and repairs + insurance + loan. Divided by
        12 it is the cost per month.
      </li>
    </ul>
  ),
  assumptions: (
    <ul>
      <li>
        The insurance buttons give the compulsory insurance in Azerbaijan: {INSURANCE_AZ.base} AZN ×
        engine size (1 to 5) × {INSURANCE_AZ.baku} for Baku, by the{" "}
        <a href="https://e-qanun.az/framework/50079" target="_blank" rel="noreferrer">
          Central Bank’s rules
        </a>
        . Outside Baku it is a little less. Little experience, an older car or accidents raise it,
        years without accidents lower it.
      </li>
      <li>Fines, parking, washing and the car’s loss of value are not included.</li>
    </ul>
  ),
  example: {
    scenario: (
      <p>
        15,000 km a year at 8 L/100 km, petrol at 1.35 per litre, 900 for service, a 2.0 L engine
        insured in Baku, no loan.
      </p>
    ),
    steps: [
      { label: "Fuel: 15,000 × 8 ÷ 100 × 1.35", value: amt(part("fuel")) },
      { label: "Service and repairs", value: amt(part("service")) },
      { label: "Insurance: 50 × 1.5 × 1.1", value: amt(part("insurance")) },
      { label: "Cost per year", value: amt(ex.yearly) },
    ],
    conclusion: (
      <p>
        That is {amt(ex.monthly)} a month, or {num(ex.perDistanceUnit, 2)} per kilometre.
      </p>
    ),
  },
  faqs: [
    {
      question: "Is there a yearly road tax in Azerbaijan?",
      answer: (
        <p>
          Not as a separate bill for cars registered in Azerbaijan. The Tax Code (articles 210 and
          211) charges it on petrol and diesel, so it is already in the price at the pump.
        </p>
      ),
    },
    {
      question: "Does a loan belong to the cost of the car?",
      answer: (
        <p>
          It is money that leaves your account every month, so it is shown here. Leave it empty to
          see only what it costs to run the car.
        </p>
      ),
    },
  ],
};
