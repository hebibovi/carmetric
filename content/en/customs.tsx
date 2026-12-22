import { calculateCustoms } from "@/lib/calculations/customs";
import { CUSTOMS_AZ } from "@/lib/constants/customs-az";
import type { CalculatorContent } from "../types";
import { amt, must } from "../format";

export const ex = must(
  calculateCustoms({
    carPrice: 12000,
    shipping: 1500,
    priceCurrency: "USD",
    usdRate: 1.7,
    engineCc: 2000,
    fuel: "petrol",
    age: "from4To7",
    freeTradeOrigin: false,
    vatExempt: false,
    otherFees: undefined,
  }),
);
const { dutyUsdPerCc: duty, excise, utilisationFee } = CUSTOMS_AZ;
const azn = (n: number) => `${amt(n)} AZN`;

export const customsContent: CalculatorContent = {
  id: "customs",
  metaTitle: "Azerbaijan Car Customs Calculator – Duty, Excise, VAT | CarMetric",
  metaDescription:
    "Estimate what it costs to import a car into Azerbaijan in 2026: import duty, excise, VAT, utilisation and clearance fees for petrol, diesel, hybrid and electric.",
  h1: "Car customs calculator",
  intro: (
    <p>
      Bringing a car into Azerbaijan? Enter its price, engine size, age and fuel type to see the
      import duty (rüsum), excise (aksiz), VAT (ƏDV) and fees in manat, and what the car costs you
      in total.
    </p>
  ),
  formula: (
    <ol>
      <li>
        <strong>Customs value</strong> = car price + transport and insurance to the border, in
        manat.
      </li>
      <li>
        <strong>Import duty</strong> = engine capacity × a dollar rate per cm³ × the exchange rate.
        Up to 1 year old: ${duty.new.small.toFixed(2)} up to {duty.smallEngineMaxCc} cm³, $
        {duty.new.large.toFixed(2)} above. Older: ${duty.used.small.toFixed(2)} and $
        {duty.used.large.toFixed(2)}. Electric cars pay no duty up to 3 years old and 15% of the
        customs value after that.
      </li>
      <li>
        <strong>Excise</strong> = {excise[0].perCc.toFixed(2)} AZN per cm³ up to 2000 cm³. From 2000
        to 3000 cm³ it is {excise[1].base} AZN plus {excise[1].perCc} AZN for each cm³ above 2000,
        and it climbs steeply after 3000. Over 7 years old, it is multiplied by 1.5 for petrol and 2
        for diesel. Electric cars pay none.
      </li>
      <li>
        <strong>VAT</strong> = (customs value + duty + excise + clearance fee + certificate) × 18%.
      </li>
      <li>
        <strong>Fees</strong> = clearance fee by customs value (15 to 1000 AZN), vehicle certificate
        30 AZN, electronic service 30 AZN plus VAT, and a utilisation fee of{" "}
        {utilisationFee.from4To7} AZN from 4 years or {utilisationFee.over7} AZN from 7 years.
      </li>
    </ol>
  ),
  assumptions: (
    <ul>
      <li>
        Rates are for passenger cars imported in {CUSTOMS_AZ.asOf}. Duty, excise, VAT and customs
        fees follow the documents published by the State Customs Committee; the utilisation fee
        comes from press summaries. The Committee sets the final amount.
      </li>
      <li>
        Electric and hybrid cars pay VAT: the Tax Code no longer exempts them in 2026. Hybrids pay
        the same duty and excise as other cars with that engine.
      </li>
      <li>
        Engine capacity should be the exact figure from the registration document. 1498 and 1598 cm³
        fall into different duty bands.
      </li>
      <li>Results are always in manat, whatever display currency you have chosen.</li>
    </ul>
  ),
  example: {
    scenario: (
      <p>
        A five-year-old 2000 cm³ petrol car bought for $12,000, with $1,500 for transport and an
        exchange rate of 1.70.
      </p>
    ),
    steps: [
      { label: "Customs value: 13,500 × 1.70", value: azn(ex.customsValue) },
      { label: "Import duty: 2000 × $1.20 × 1.70", value: azn(ex.duty) },
      { label: "Excise: 2000 × 0.30", value: azn(ex.excise) },
      { label: "VAT: 18% of value, duty, excise and fees", value: azn(ex.vat) },
      {
        label: "Clearance, certificate and electronic service",
        value: azn(ex.clearanceFee + ex.certificateFee + ex.electronicServiceFee),
      },
      { label: "Utilisation fee", value: azn(ex.utilisationFee) },
    ],
    conclusion: (
      <p>
        Customs charges come to {azn(ex.totalCharges)}, so the car costs {azn(ex.landedCost)}{" "}
        altogether.
      </p>
    ),
  },
  faqs: [
    {
      question: "Do electric cars pay VAT in 2026?",
      answer: (
        <p>
          Yes. The exemption for electric and hybrid passenger cars is no longer in the Tax Code for
          2026, so 18% is charged. Electric cars still pay no excise, and no import duty for the
          first three years after production.
        </p>
      ),
    },
    {
      question: "Why does a car over 7 years old cost so much more?",
      answer: (
        <p>
          Since 1 January 2026 its excise is multiplied by 1.5 for petrol or 2 for diesel, and the
          utilisation fee is higher. VAT is then charged on the larger amount.
        </p>
      ),
    },
    {
      question: "When is no import duty charged?",
      answer: (
        <p>
          When the car was made in a country that has a free-trade agreement with Azerbaijan, is
          shipped from that same country, and has a CT-1 certificate of origin. Excise, VAT and fees
          still apply.
        </p>
      ),
    },
    {
      question: "Why does the calculator on the customs website show a different total?",
      answer: (
        <p>
          When we checked in December 2026, it still applied the older coefficients for cars over 7
          years old (1.2 and 1.5) and the expired VAT exemption for electric and hybrid cars, and it
          leaves out the utilisation fee. For a petrol or diesel car up to 7 years old, everything
          except that fee should match.
        </p>
      ),
    },
    {
      question: "Can customs use a different price from mine?",
      answer: (
        <p>
          Yes. If the declared price looks too low, customs can value the car itself. That raises
          VAT, and for older electric cars the duty as well.
        </p>
      ),
    },
  ],
};
