import { InfoPage, infoMetadata } from "@/components/layout/InfoPage";
import { SITE } from "@/lib/constants/site";

export const metadata = infoMetadata(
  "/contact",
  "Contact",
  "How to get in touch with CarMetric about a calculation, a bug or a feature idea.",
);

export default function Page() {
  return (
    <InfoPage
      title="Contact"
      lead={<p>Spotted a wrong number, a bug or a missing feature? We’d like to hear about it.</p>}
    >
      <p>
        Email <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.
      </p>
      <p>
        If you’re reporting a calculation issue, include the calculator, the units you selected and
        the values you entered — CarMetric doesn’t store them, so we can’t look them up.
      </p>
    </InfoPage>
  );
}
