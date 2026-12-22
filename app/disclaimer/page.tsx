import { InfoPage, infoMetadata } from "@/components/layout/InfoPage";

export const metadata = infoMetadata(
  "/disclaimer",
  "Disclaimer",
  "CarMetric results are estimates based on your inputs, not quotes or financial, lending, insurance or mechanical advice.",
);

export default function Page() {
  return (
    <InfoPage
      title="Disclaimer"
      lead={<p>CarMetric gives estimates. Please treat them as a starting point.</p>}
    >
      <h2>Estimates, not quotes</h2>
      <p>
        Every result is calculated from the values you enter and the formulas described on the
        methodology page. Real costs depend on factors CarMetric cannot see, including driving
        style, traffic, weather, prices on the day, lender terms and the condition of your vehicle.
      </p>
      <h2>No professional advice</h2>
      <p>
        Nothing on CarMetric is financial, lending, tax, insurance or mechanical advice. Loan
        results are illustrative and assume a fixed APR and equal monthly payments; your lender’s
        figures may differ. Maintenance budgets are planning estimates, not a service schedule —
        follow your manufacturer’s guidance and a qualified mechanic.
      </p>
      <h2>No live data</h2>
      <p>
        CarMetric does not provide live fuel or electricity prices, exchange rates or insurance
        quotes. Consumption by car model comes from US EPA tests, and customs rates and suggested
        Azerbaijani fuel prices are fixed figures that can go out of date. Example values on the
        site are illustrative only and are clearly labelled. Choosing a currency changes formatting
        only; no currency conversion takes place.
      </p>
      <h2>Accuracy</h2>
      <p>
        We test the formulas carefully, but we can’t guarantee the site is free of errors. Check
        important figures independently before making decisions based on them.
      </p>
    </InfoPage>
  );
}
