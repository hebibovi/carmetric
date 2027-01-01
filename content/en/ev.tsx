import { calculateEv } from "@/lib/calculations/ev";
import type { CalculatorContent } from "../types";
import { amt, must, num } from "../format";

export const ex = must(
  calculateEv({
    distance: 1000,
    distanceUnit: "km",
    efficiency: 18,
    efficiencyUnit: "kWh/100km",
    pricePerKWh: 0.3,
    chargingLossPercent: 10,
    compare: true,
    fuelConsumption: 7,
    fuelConsumptionUnit: "L/100km",
    fuelPrice: 1.8,
    fuelPriceVolumeUnit: "L",
  }),
);

export const evContent: CalculatorContent = {
  id: "ev",
  metaTitle: "EV Charging Cost Calculator – Estimate Charging Expenses | Roadsum",
  metaDescription:
    "Estimate what it costs to charge an electric car, including charging losses, and compare it with a petrol or diesel car. Free, no sign-up.",
  h1: "EV charging cost calculator",
  formula: (
    <>
      <ol>
        <li>
          <strong>Battery energy</strong> = distance (km) × efficiency (kWh/100 km) ÷ 100. Other
          efficiency units (km/kWh, mi/kWh, kWh/100 mi) are converted first.
        </li>
        <li>
          <strong>Grid energy</strong> = battery energy ÷ (1 − 10% charging loss). This is the
          energy your meter or charger bills you for.
        </li>
        <li>
          <strong>Charging cost</strong> = grid energy × price per kWh.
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
        Charging losses are taken as 10%; typical values are 5–20%. For a car chosen from the list
        nothing is added, because test figures already include them.
      </li>
      <li>
        If you charge both at home and at stations, the average price follows the share charged at
        home.
      </li>
      <li>
        Time to earn back the price difference = difference ÷ energy savings per month. Servicing,
        insurance and resale value are not included.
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
        1,000 km in an EV using 18 kWh/100 km with 10% charging losses, at 0.30 per kWh. For
        comparison, a petrol car using 7 L/100 km with fuel at 1.80 per litre.
      </p>
    ),
    steps: [
      { label: "Battery energy: 1,000 × 18 ÷ 100", value: `${num(ex.energyAtBattery, 1)} kWh` },
      { label: "Grid energy: 180 ÷ 0.9", value: `${num(ex.energyFromGrid, 1)} kWh` },
      { label: "Charging cost: 200 kWh × 0.30", value: amt(ex.chargingCost) },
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
          slow AC charging in the cold. You pay for grid energy, so Roadsum shows both figures.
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
      question: "Does Roadsum know my electricity tariff?",
      answer: (
        <p>
          No. Tariffs vary by supplier, time of day and charger. Use the per-kWh price on your bill
          or the charging app.
        </p>
      ),
    },
  ],
};
