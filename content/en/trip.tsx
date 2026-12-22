import { calculateTrip } from "@/lib/calculations/trip";
import type { CalculatorContent } from "../types";
import { amt, must, num } from "../format";

export const ex = must(
  calculateTrip({
    distance: 320,
    distanceUnit: "km",
    returnJourney: true,
    consumption: 7,
    consumptionUnit: "L/100km",
    fuelPrice: 1.75,
    priceVolumeUnit: "L",
    tolls: 24,
    parking: 30,
    otherCosts: undefined,
    travellers: 3,
  }),
);

export const tripContent: CalculatorContent = {
  id: "trip",
  metaTitle: "Trip Cost Calculator – Estimate Road Trip Expenses | CarMetric",
  metaDescription:
    "Budget a road trip: fuel for the route plus tolls, parking and extras, with the total split per traveller. Km or miles, any currency. Free, no sign-up.",
  h1: "Trip cost calculator",
  intro: (
    <p>
      Planning a drive? Enter the distance, your car’s consumption and the fuel price, then add
      tolls, parking and anything else the trip costs. You get the total, the cost per person and
      the cost per kilometre or mile.
    </p>
  ),
  formula: (
    <>
      <ol>
        <li>
          <strong>Trip distance</strong> = the entered distance, doubled if you tick “Return
          journey”.
        </li>
        <li>
          <strong>Fuel used</strong> = trip distance (km) × consumption (L/100 km) ÷ 100, and{" "}
          <strong>fuel cost</strong> = fuel used × price per litre.
        </li>
        <li>
          <strong>Extras</strong> = tolls + parking + other costs, exactly as entered.
        </li>
        <li>
          <strong>Total</strong> = fuel cost + extras. <strong>Per person</strong> = total ÷
          travellers. <strong>Per km or mile</strong> = total ÷ trip distance.
        </li>
      </ol>
    </>
  ),
  assumptions: (
    <ul>
      <li>
        Tolls, parking and other costs are totals for the whole trip. They are never doubled for a
        return journey — enter the round-trip amount yourself.
      </li>
      <li>Travellers must be a whole number of at least 1. Leave it empty for a solo trip.</li>
      <li>MPG means US MPG. Fuel prices are entered by you; there are no live prices.</li>
      <li>
        Consumption on motorways and in mountains can differ noticeably from your average figure.
      </li>
    </ul>
  ),
  example: {
    scenario: (
      <p>
        Three friends drive 320 km to the coast and back in a car using 7 L/100 km, with fuel at
        1.75 per litre, 24 in tolls for the whole trip and 30 for parking.
      </p>
    ),
    steps: [
      { label: "Trip distance: 320 × 2", value: `${num(ex.tripDistance, 0)} km` },
      { label: "Fuel used: 640 × 7 ÷ 100", value: `${num(ex.fuelLitres)} L` },
      { label: "Fuel cost: 44.8 L × 1.75", value: amt(ex.fuelCost) },
      { label: "Extras: 24 + 30", value: amt(ex.additionalCosts) },
      { label: "Total trip cost", value: amt(ex.totalTripCost) },
      { label: "Per person (÷ 3)", value: amt(ex.costPerPerson) },
    ],
    conclusion: (
      <p>
        Each traveller pays {amt(ex.costPerPerson)}. The trip works out at{" "}
        {num(ex.costPerDistanceUnit, 3)} per kilometre driven.
      </p>
    ),
  },
  faqs: [
    {
      question: "Should I enter the one-way or the round-trip distance?",
      answer: (
        <p>
          Either works. Enter the one-way distance and tick “Return journey” to double it, or enter
          the full distance you’ll drive and leave the box unticked. The result panel always shows
          the distance actually used.
        </p>
      ),
    },
    {
      question: "Why aren’t tolls doubled for a return journey?",
      answer: (
        <p>
          Tolls and parking often differ by direction and time of day, and some roads charge only
          one way. Rather than guess, CarMetric treats them as trip totals so what you enter is
          exactly what’s added.
        </p>
      ),
    },
    {
      question: "How is the cost split between travellers?",
      answer: (
        <p>
          Equally: the whole trip cost, including fuel and extras, divided by the number of
          travellers. If someone pays for a specific item, settle that separately.
        </p>
      ),
    },
    {
      question: "Does the estimate include wear and tear?",
      answer: (
        <p>
          No — only the costs you enter. To include an allowance for tyres and servicing, estimate a
          per-kilometre figure with the maintenance calculator and add it under “Other costs”.
        </p>
      ),
    },
  ],
};
