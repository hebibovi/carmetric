import Link from "next/link";
import { InfoPage, infoMetadata } from "@/components/layout/InfoPage";

export const metadata = infoMetadata(
  "/about",
  "About CarMetric",
  "CarMetric is a free set of car cost calculators that run in your browser with no account, no live-price guesses and transparent formulas.",
);

export default function Page() {
  return (
    <InfoPage
      title="About CarMetric"
      lead={<p>Free, honest calculators for the real cost of driving and owning a car.</p>}
    >
      <p>
        Most people know their car’s price but not what it costs to keep on the road. CarMetric
        exists to make that number easy to find: fuel for a trip, a road-trip budget, the monthly
        cost of ownership, loan repayments, a maintenance fund and the cost of charging an EV.
      </p>
      <h2>How CarMetric is different</h2>
      <ul>
        <li>
          <strong>No sign-up.</strong> Open a calculator and start typing. There is no account and
          no personal data to give.
        </li>
        <li>
          <strong>Transparent maths.</strong> Every result can be expanded to show the formula with
          your numbers. The full method is on <Link href="/how-we-calculate">How we calculate</Link>
          .
        </li>
        <li>
          <strong>Your prices, not ours.</strong> We never show “current” fuel or electricity
          prices, because we can’t verify them for your street today.
        </li>
        <li>
          <strong>Made for everywhere.</strong> Kilometres or miles, litres or US gallons, L/100 km,
          km/L or US MPG, and a currency of your choice.
        </li>
      </ul>
      <h2>What CarMetric is not</h2>
      <p>
        The results are estimates based on what you enter. They are not quotes, and they are not
        financial, lending, insurance or mechanical advice. Read the{" "}
        <Link href="/disclaimer">disclaimer</Link> for details.
      </p>
    </InfoPage>
  );
}
