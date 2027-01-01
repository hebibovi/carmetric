import { calculateCarImport } from "@/lib/calculations/car-import";
import type { CustomsInput } from "@/lib/calculations/customs";
import { CUSTOMS_AZ } from "@/lib/constants/customs-az";
import type { CalculatorContent } from "../types";
import { amt, must } from "../format";

const exInput: CustomsInput = {
  carPrice: 12000,
  shipping: 1500,
  priceCurrency: "USD",
  engineCc: 2000,
  fuel: "petrol",
  age: "from4To7",
  freeTradeOrigin: false,
};

export const ex = must(
  calculateCarImport({
    customs: exInput,
    otherCosts: 500,
    loan: { downPercent: 20, apr: 12, termMonths: 40 },
  }),
);
const { customs } = ex;
const { dutyUsdPerCc: duty, excise, utilisationFee } = CUSTOMS_AZ;
const azn = (n: number) => `₼${amt(n)}`;

export const customsContent: CalculatorContent = {
  id: "customs",
  metaTitle: "Azerbaijan Car Customs Calculator – Duty, Excise, VAT | CarMetric",
  metaDescription:
    "Estimate what it costs to import a car into Azerbaijan in 2026: import duty, excise, VAT, utilisation and clearance fees for petrol, diesel, hybrid and electric.",
  h1: "Car customs costs",
  formula: (
    <ol>
      <li>
        <strong>Customs value</strong> = car price + transport and insurance to the border, in
        manat.
      </li>
      <li>
        <strong>Import duty</strong> = engine capacity × a dollar rate per cm³ × the exchange rate
        ($1 = ₼{CUSTOMS_AZ.usdRate.toFixed(2)}). Up to 1 year old: ${duty.new.small.toFixed(2)} up
        to {duty.smallEngineMaxCc} cm³, ${duty.new.large.toFixed(2)} above. Older: $
        {duty.used.small.toFixed(2)} and ${duty.used.large.toFixed(2)}. Electric cars pay no duty up
        to 3 years old and 15% of the customs value after that.
      </li>
      <li>
        <strong>Excise</strong> = ₼{excise[0].perCc.toFixed(2)} per cm³ up to 2000 cm³. From 2000 to
        3000 cm³ it is ₼{excise[1].base} plus ₼{excise[1].perCc} for each cm³ above 2000, and it
        climbs steeply after 3000. Over 7 years old, it is multiplied by 1.5 for petrol and 2 for
        diesel. Electric cars pay none.
      </li>
      <li>
        <strong>VAT</strong> = (customs value + duty + excise + clearance fee + certificate) × 18%.
      </li>
      <li>
        <strong>Fees</strong> = clearance fee by customs value (₼15 to ₼1000), vehicle certificate
        ₼30, electronic service ₼30 plus VAT, and a utilisation fee of ₼{utilisationFee.from4To7}{" "}
        from 4 years or ₼{utilisationFee.over7} from 7 years.
      </li>
      <li>
        <strong>Full cost</strong> = customs value + customs charges + other costs + loan interest.
        The loan covers everything except the down payment.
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
        Electric and hybrid cars pay VAT: the Tax Code no longer exempts them in 2026. A hybrid pays
        the same duty and excise as an ordinary car with that engine; for a diesel hybrid, choose
        “Diesel”.
      </li>
      <li>
        Engine capacity should be the exact figure from the registration document. 1498 and 1598 cm³
        fall into different duty bands.
      </li>
      <li>
        Bank fees and compulsory loan insurance are not included. Add them to “Other costs”. Customs
        has to be paid before the car can be registered, so ask the bank when it pays out.
      </li>
      <li>Results are always in manat, whatever display currency you have chosen.</li>
    </ul>
  ),
  example: {
    scenario: (
      <p>
        A five-year-old 2000 cm³ petrol car bought for $12,000, with $1,500 for transport and an
        exchange rate of 1.70. Other costs are ₼500; 20% is paid down and the rest is a 40-month
        loan at 12%.
      </p>
    ),
    steps: [
      { label: "Customs value: 13,500 × 1.70", value: azn(customs.customsValue) },
      { label: "Import duty: 2000 × $1.20 × 1.70", value: azn(customs.duty) },
      { label: "Excise: 2000 × 0.30", value: azn(customs.excise) },
      { label: "VAT: 18% of value, duty, excise and fees", value: azn(customs.vat) },
      {
        label: "Clearance, certificate and electronic service",
        value: azn(customs.clearanceFee + customs.certificateFee + customs.electronicServiceFee),
      },
      { label: "Utilisation fee", value: azn(customs.utilisationFee) },
      { label: "Loan interest", value: azn(ex.loan?.totalInterest ?? 0) },
    ],
    conclusion: (
      <p>
        Customs charges come to {azn(customs.totalCharges)}, so the car costs {azn(ex.totalCost)} in
        all, loan interest included.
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
