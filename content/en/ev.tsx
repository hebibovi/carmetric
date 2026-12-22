import { calculateEv } from "@/lib/calculations/ev";
import type { CalculatorContent } from "../types";
import { amt, must, num } from "../format";

export const ex = must(
  calculateEv({
    distance: 1000,
    distanceUnit: "km",
    efficiency: 18,
    efficiencyUnit: "kWh/100km",
    pricingMode: "split",
    pricePerKWh: undefined,
    homePrice: 0.2,
    publicPrice: 0.5,
    homeSharePercent: 70,
    chargingLossPercent: 10,
    sessionEnergyKWh: undefined,
    compare: true,
    fuelConsumption: 7,
    fuelConsumptionUnit: "L/100km",
    fuelPrice: 1.8,
    fuelPriceVolumeUnit: "L",
  }),
);

export const evContent: CalculatorContent = {
  id: "ev",
  metaTitle: "EV Charging Cost Calculator – Estimate Charging Expenses | CarMetric",
  metaDescription:
    "Estimate what it costs to charge an electric car, including charging losses and a home/public price split, and compare it with a petrol or diesel car. Free, no sign-up.",
  h1: "EV charging cost calculator",
  intro: (
    <p>
      Work out what your electric car costs to run. Enter how far you drive, your car’s efficiency
      and your electricity price — or separate home and public prices — and CarMetric accounts for
      the energy lost while charging.
    </p>
  ),
  formula: (
    <>
      <ol>
        <li>
          <strong>Battery energy</strong> = distance (km) × efficiency (kWh/100 km) ÷ 100. Other
          efficiency units (km/kWh, mi/kWh, kWh/100 mi) are converted first.
        </li>
        <li>
          <strong>Grid energy</strong> = battery energy ÷ (1 − charging loss %). This is the energy
          your meter or charger bills you for.
        </li>
        <li>
          <strong>Charging cost</strong> = grid energy × price per kWh. With a home/public split:
          grid energy × home share × home price + grid energy × (1 − home share) × public price.
        </li>
        <li>
          <strong>Cost per 100 km</strong> = charging cost ÷ distance × 100.
        </li>
      </ol>
    </>
  ),
  assumptions: (
    <ul>
      <li>
        EV efficiency varies by car, speed, temperature and use of heating or air conditioning. Use
        the figure your car reports for similar driving.
      </li>
      <li>
        Charging losses differ between chargers and conditions; CarMetric uses the percentage you
        enter (0% if left empty) and flags values above 30%.
      </li>
      <li>
        Session and subscription fees at public chargers are not included unless you fold them into
        the price per kWh.
      </li>
      <li>
        The petrol comparison uses your own consumption and fuel price, and compares energy costs
        only.
      </li>
    </ul>
  ),
  example: {
    scenario: (
      <p>
        1,000 km in an EV using 18 kWh/100 km with 10% charging losses. 70% of charging is at home
        for 0.20 per kWh and 30% at public chargers for 0.50 per kWh. For comparison, a petrol car
        using 7 L/100 km with fuel at 1.80 per litre.
      </p>
    ),
    steps: [
      { label: "Battery energy: 1,000 × 18 ÷ 100", value: `${num(ex.energyAtBattery, 1)} kWh` },
      { label: "Grid energy: 180 ÷ 0.9", value: `${num(ex.energyFromGrid, 1)} kWh` },
      { label: "Home: 140 kWh × 0.20", value: amt(ex.homeCost ?? 0) },
      { label: "Public: 60 kWh × 0.50", value: amt(ex.publicCost ?? 0) },
      { label: "Charging cost", value: amt(ex.chargingCost) },
      {
        label: "Petrol for the same distance: 70 L × 1.80",
        value: amt(ex.comparison?.fuelCost ?? 0),
      },
    ],
    conclusion: (
      <p>
        In this scenario charging costs {amt(ex.chargingCost)}, or {amt(ex.costPer100Km)} per 100 km
        — {amt(ex.comparison?.savings ?? 0)} less than the petrol car over the same distance.
      </p>
    ),
  },
  faqs: [
    {
      question: "What are charging losses?",
      answer: (
        <p>
          Some electricity is turned into heat in the charger, cables and battery, so the energy
          drawn from the grid is more than what ends up in the battery. Losses tend to be higher on
          slow AC charging in the cold. You pay for grid energy, so CarMetric shows both figures.
        </p>
      ),
    },
    {
      question: "How do I convert mi/kWh to kWh/100 km?",
      answer: (
        <p>
          kWh/100 km = 100 ÷ (mi/kWh × 1.609344). For example 4 mi/kWh is about 15.5 kWh/100 km. You
          don’t need to do it yourself — choose your unit in the efficiency field.
        </p>
      ),
    },
    {
      question: "Why split home and public charging?",
      answer: (
        <p>
          Public rapid charging often costs several times more per kWh than charging at home, so the
          mix has a big effect on your running costs. Try different home shares to see the impact.
        </p>
      ),
    },
    {
      question: "What does the charging-session option do?",
      answer: (
        <p>
          Enter how much energy one session adds to the battery — for example 10% to 80% of a 60 kWh
          battery is 42 kWh — to see what that session costs and roughly how much range it adds.
        </p>
      ),
    },
    {
      question: "Does CarMetric know my electricity tariff?",
      answer: (
        <p>
          No. Tariffs vary by supplier, time of day and charger. Use the per-kWh price on your bill
          or the charging app.
        </p>
      ),
    },
  ],
};
