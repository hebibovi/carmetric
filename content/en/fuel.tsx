import { calculateFuel } from "@/lib/calculations/fuel";
import type { CalculatorContent } from "../types";
import { amt, must, num } from "../format";

export const ex = must(
  calculateFuel({
    distance: 250,
    distanceUnit: "km",
    consumption: 6.5,
    consumptionUnit: "L/100km",
    fuelPrice: 1.8,
    priceVolumeUnit: "L",
  }),
);

export const fuelContent: CalculatorContent = {
  id: "fuel",
  metaTitle: "Fuel Cost Calculator – Estimate Fuel Cost per Trip | CarMetric",
  metaDescription:
    "Estimate how much fuel a drive will use and what it will cost. Works in km or miles, L/100 km, km/L or US MPG, with any currency. Free, no sign-up.",
  h1: "Fuel cost calculator",
  intro: (
    <p>
      Enter a distance, your car’s fuel consumption and the price you pay at the pump. Don’t know
      the consumption? Find your car by make and model. You’ll see how much fuel you’ll burn, what
      it costs, and the cost per 100 km or 100 miles. Nothing is sent anywhere — the maths runs in
      your browser.
    </p>
  ),
  formula: (
    <>
      <p>
        Every input is first converted to the same base units — kilometres, litres and litres per
        100 km — so mixed units never distort the result.
      </p>
      <ol>
        <li>
          <strong>Fuel used</strong> = distance (km) × consumption (L/100 km) ÷ 100
        </li>
        <li>
          <strong>Fuel cost</strong> = fuel used (L) × price per litre. A price per US gallon is
          divided by 3.785411784 to get the price per litre.
        </li>
        <li>
          <strong>Cost per 100 km</strong> = consumption (L/100 km) × price per litre. Cost per 100
          miles multiplies that by 1.609344.
        </li>
      </ol>
      <p>
        Values are kept at full precision internally and rounded only for display, so the cost per
        100 km and the total always agree.
      </p>
    </>
  ),
  assumptions: (
    <ul>
      <li>
        MPG means US MPG (1 US gallon = 3.785411784 L). Imperial (UK) MPG is not supported yet — a
        UK MPG figure entered as US MPG would overstate efficiency by about 20%.
      </li>
      <li>Conversions: MPG (US) = 235.214583 ÷ L/100 km; km/L = 100 ÷ L/100 km.</li>
      <li>
        Consumption is treated as constant over the distance. Real consumption varies with speed,
        load, weather, terrain and traffic.
      </li>
      <li>The fuel price is whatever you enter. CarMetric has no live fuel prices.</li>
    </ul>
  ),
  example: {
    scenario: (
      <p>
        A 250 km drive in a car that uses 6.5 L/100 km, with fuel at 1.80 per litre (in whichever
        currency you use).
      </p>
    ),
    steps: [
      { label: "Fuel used: 250 × 6.5 ÷ 100", value: `${num(ex.fuelLitres)} L` },
      { label: "Fuel cost: 16.25 L × 1.80", value: amt(ex.fuelCost) },
      { label: "Cost per 100 km: 6.5 × 1.80", value: amt(ex.costPer100Km) },
    ],
    conclusion: (
      <p>
        The trip costs {amt(ex.fuelCost)} in fuel — about {num(ex.costPerDistanceUnit, 3)} per
        kilometre.
      </p>
    ),
  },
  faqs: [
    {
      question: "Where do I find my car’s real fuel consumption?",
      answer: (
        <p>
          The most reliable figure is your own: fill the tank, reset the trip meter, drive normally,
          then refill. Litres added ÷ km driven × 100 gives L/100 km. Official test figures are
          often optimistic for everyday driving, so use them only as a starting point.
        </p>
      ),
    },
    {
      question: "Is a lower or higher number better?",
      answer: (
        <p>
          It depends on the unit. For L/100 km, lower is better (less fuel per distance). For km/L
          and MPG, higher is better (more distance per unit of fuel). The calculator converts
          between them for you, so pick whichever your dashboard shows.
        </p>
      ),
    },
    {
      question: "Can I use a UK (Imperial) MPG figure?",
      answer: (
        <p>
          Not directly. A UK gallon is larger than a US gallon, so convert first: US MPG = UK MPG ×
          0.8327. Alternatively, switch the consumption unit to L/100 km and enter that figure.
        </p>
      ),
    },
    {
      question: "Why does switching units change the numbers I typed?",
      answer: (
        <p>
          So the result stays the same. When you switch from km to miles, for example, the distance
          you entered is converted (100 km becomes 62.1371 mi) rather than being silently
          reinterpreted. A note confirms every conversion.
        </p>
      ),
    },
    {
      question: "Does CarMetric know today’s fuel price?",
      answer: (
        <p>
          No. CarMetric never shows live or “average” prices, because they vary by country, station
          and day. Enter the price from your receipt or the pump for an accurate estimate.
        </p>
      ),
    },
  ],
};
