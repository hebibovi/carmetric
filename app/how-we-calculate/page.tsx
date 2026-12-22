import Link from "next/link";
import { InfoPage, infoMetadata } from "@/components/layout/InfoPage";
import { CALCULATORS } from "@/lib/constants/calculators";
import { CUSTOMS_AZ } from "@/lib/constants/customs-az";
import { CATALOG_YEARS } from "@/lib/vehicles/catalog";
import { KM_PER_MILE, LITRES_PER_US_GALLON, MPG_US_FACTOR } from "@/lib/conversions/units";

export const metadata = infoMetadata(
  "/how-we-calculate",
  "How We Calculate – Methodology",
  "The formulas, unit conversions and assumptions behind every CarMetric calculator, explained in plain English.",
);

export default function Page() {
  return (
    <InfoPage
      title="How we calculate"
      lead={
        <p>
          Every CarMetric result comes from a short, published formula and the numbers you enter.
          Here is the full method, including the conventions that matter when you compare results.
        </p>
      }
    >
      <h2>Shared rules</h2>
      <ul>
        <li>
          Inputs are converted to base units before any maths: kilometres, litres, L/100 km for fuel
          consumption, kWh and kWh/100 km for EV efficiency.
        </li>
        <li>
          Calculations use full precision. Rounding happens only when a number is displayed, using
          your browser’s number format and your chosen currency’s usual decimals.
        </li>
        <li>
          Numbers must be typed with a dot for decimals and no thousands separators, e.g.{" "}
          <code>1234.5</code>. Ambiguous input such as <code>1,234</code> is rejected rather than
          guessed.
        </li>
        <li>
          Empty optional fields mean “not included”, not zero, unless the field says it defaults to
          a value.
        </li>
        <li>
          Changing a unit converts what you typed (100 km becomes 62.1371 mi) so the result stays
          the same. A message confirms each conversion.
        </li>
      </ul>

      <h2>Unit conversions</h2>
      <ul>
        <li>1 mile = {KM_PER_MILE} km (international mile).</li>
        <li>1 US gallon = {LITRES_PER_US_GALLON} litres.</li>
        <li>
          MPG means US MPG: MPG = {MPG_US_FACTOR} ÷ L/100 km, and L/100 km = {MPG_US_FACTOR} ÷ MPG.
          Imperial (UK) MPG is not supported yet.
        </li>
        <li>km/L = 100 ÷ L/100 km.</li>
        <li>
          EV efficiency: kWh/100 km = 100 ÷ km/kWh = 100 ÷ (mi/kWh × {KM_PER_MILE}) = kWh/100 mi ÷{" "}
          {KM_PER_MILE}.
        </li>
      </ul>

      <h2>Currency</h2>
      <p>
        Choosing a currency only changes how amounts are formatted. CarMetric never converts between
        currencies and has no exchange rates: if you select EUR, every price you type is read as
        euros.
      </p>

      <h2>Consumption by car model</h2>
      <p>
        Figures come from the US Environmental Protection Agency’s public fuel economy data for cars
        sold in the USA from {CATALOG_YEARS.from} to {CATALOG_YEARS.to}, converted from MPG to L/100
        km. Versions with the same engine, gearbox and drive are averaged. Electric cars use kWh
        measured at the wall, so charging losses are already included; set the loss to 0% if you use
        that figure in the EV calculator. Exhaust CO₂ is 8.887 kg per US gallon of petrol and 10.18
        kg per US gallon of diesel.
      </p>

      <h2>Fuel cost</h2>
      <p>
        Fuel used = distance (km) × consumption (L/100 km) ÷ 100. Fuel cost = fuel used × price per
        litre (a per-gallon price is divided by {LITRES_PER_US_GALLON}). Cost per 100 km =
        consumption × price per litre.
      </p>

      <h2>Trip cost</h2>
      <p>
        Trip distance is the entered distance, doubled for a return journey. Fuel cost follows the
        fuel formula. Tolls, parking and other costs are added as trip totals — they are never
        doubled. The total is divided by the number of travellers for the per-person figure.
      </p>

      <h2>Car ownership cost</h2>
      <p>
        Recurring costs are annualised (monthly amounts × 12). Two separate views are shown and
        never combined:
      </p>
      <ul>
        <li>
          <strong>Cash outflow</strong>: fuel, insurance, tax, maintenance, parking, other costs,
          loan payments, and one-time fees spread over the ownership period.
        </li>
        <li>
          <strong>Economic cost</strong>: the same running costs and spread fees, plus depreciation
          = (purchase price − resale value) ÷ (years × 12) per month. Loan payments are excluded
          because they repay the purchase price that depreciation already covers.
        </li>
      </ul>

      <h2>Auto loan</h2>
      <p>
        Amount financed = price + financed fees − down payment − trade-in. With monthly rate r = APR
        ÷ 100 ÷ 12 and n months, payment = P × r × (1 + r)<sup>n</sup> ÷ ((1 + r)<sup>n</sup> − 1);
        at 0% APR, payment = P ÷ n. Total interest = payment × n − P. Extra payments are simulated
        month by month (capped at the original term) until the balance reaches zero.
      </p>

      <h2>Maintenance budget</h2>
      <p>
        Each item uses one basis. Time-based: cost × 12 ÷ months between services. Distance-based:
        cost × annual distance ÷ distance between services. Annual amounts are used as entered.
        Distance-based items without an annual distance are listed as not included instead of being
        guessed.
      </p>

      <h2>EV charging</h2>
      <p>
        Battery energy = distance × efficiency ÷ 100. Grid energy = battery energy ÷ (1 − loss %).
        Cost = grid energy × price, or with a split: grid energy × home share × home price + grid
        energy × public share × public price. The optional petrol comparison uses the fuel formula
        with your own figures.
      </p>

      <h2>Azerbaijan customs</h2>
      <p>
        Duty is charged per cm³ of engine capacity in US dollars, excise per cm³ in manat, and VAT
        at 18% on customs value, duty, excise, clearance fee and certificate. Electronic service and
        utilisation fees are added. The calculator page lists every rate. They are {CUSTOMS_AZ.asOf}{" "}
        rates, and the State Customs Committee has the final word.
      </p>

      <h2>What we don’t do</h2>
      <ul>
        <li>No live fuel or electricity prices or exchange rates.</li>
        <li>No manufacturer service schedules or mechanical diagnosis.</li>
        <li>No financial, lending, tax or insurance advice.</li>
      </ul>

      <h2>Calculators</h2>
      <ul>
        {CALCULATORS.map((c) => (
          <li key={c.id}>
            <Link href={c.href}>{c.name}</Link> — {c.summary}
          </li>
        ))}
      </ul>
    </InfoPage>
  );
}
