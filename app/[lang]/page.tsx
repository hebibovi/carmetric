import type { Metadata } from "next";
import { CarEstimate } from "@/components/calculators/CarEstimate";
import { RelatedCalculatorCard } from "@/components/layout/CalculatorPage";
import { JsonLd } from "@/components/layout/JsonLd";
import { PageBand } from "@/components/layout/PageBand";
import { CALCULATORS } from "@/lib/constants/calculators";
import { absoluteUrl, SITE } from "@/lib/constants/site";
import { localePath } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/dictionaries";
import { inline } from "@/lib/i18n/markdown";
import { type LangProps, pageLocale } from "@/lib/i18n/params";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(props: LangProps): Promise<Metadata> {
  const locale = await pageLocale(props);
  const t = getT(locale);
  return pageMetadata({
    locale,
    path: "/",
    title: t("CarMetric – Know What Your Car Really Costs"),
    description: t(SITE.description),
  });
}

export default async function Home(props: LangProps) {
  const locale = await pageLocale(props);
  const t = getT(locale);
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: SITE.name,
          url: absoluteUrl(localePath(locale, "/")),
          inLanguage: locale,
          description: t(SITE.description),
        }}
      />
      <PageBand title={t("Know what your car really costs.")} active="fuel" />
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <CarEstimate />

        <section aria-labelledby="calculators-heading" className="mt-12">
          <h2 id="calculators-heading" className="text-[1.375rem] leading-tight font-bold">
            {t("Calculators")}
          </h2>
          <p className="mt-1 max-w-[72ch] text-muted">
            {t(
              "Enter how far you drive and pick your car: we look up its consumption and work out the fuel and the cost. Seven free calculators cover the rest, including customs. No account.",
            )}
          </p>
          <ul className="mt-5 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {CALCULATORS.map((c) => (
              <li key={c.id}>
                <RelatedCalculatorCard href={c.href} name={t(c.title)} question={t(c.tagline)} />
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="principles-heading"
          className="grid gap-6 pt-12 md:grid-cols-[minmax(0,260px)_minmax(0,1fr)] md:gap-12"
        >
          <h2 id="principles-heading" className="text-[1.375rem] leading-tight font-bold text-ink">
            {t("Estimates you can check")}
          </h2>
          <div className="grid gap-8 sm:grid-cols-3">
            <div>
              <h3 className="font-semibold text-ink">{t("The formula is always visible")}</h3>
              <p className="mt-2 text-[0.95rem] text-muted">
                {t("Every result opens up to show the calculation with your own numbers in it.")}
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-ink">{t("No live-price claims")}</h3>
              <p className="mt-2 text-[0.95rem] text-muted">
                {t(
                  "Fuel and electricity prices change daily. You choose the price; we never claim it is live.",
                )}
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-ink">{t("Private by design")}</h3>
              <p className="mt-2 text-[0.95rem] text-muted">
                {t(
                  "Calculations run on your device. Only your theme, units, currency and language are remembered.",
                )}
              </p>
            </div>
          </div>
        </section>
        <p className="mt-12 text-[0.95rem] text-muted">
          {inline(t("Curious about the details? [Read how we calculate](/how-we-calculate)."))}
        </p>
      </div>
    </>
  );
}
