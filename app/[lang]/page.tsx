import type { Metadata } from "next";
import { CarEstimate } from "@/components/calculators/CarEstimate";
import { JsonLd } from "@/components/layout/JsonLd";
import { CALCULATORS } from "@/lib/constants/calculators";
import { absoluteUrl, SITE } from "@/lib/constants/site";
import { LocaleLink } from "@/lib/i18n/client";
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
    <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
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
      <section className="grid items-start gap-10 pt-12 pb-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,440px)] lg:gap-16 lg:pt-20">
        <div>
          <h1 className="font-display text-[clamp(3rem,8vw,6.25rem)] leading-[0.92] font-semibold tracking-[-0.02em] text-ink [&:lang(ru)]:text-[clamp(2.5rem,6vw,4.75rem)] [&:lang(ru)]:leading-none">
            {t("Know what your car really costs.")}
          </h1>
          <p className="mt-6 max-w-[52ch] text-[1.2rem] leading-relaxed text-muted">
            {t(
              "Enter how far you drive and pick your car: we look up its consumption and work out the fuel and the cost. Seven free calculators cover the rest, including customs. No account.",
            )}
          </p>
          <ul className="mt-8 flex flex-col gap-2 text-[1rem] text-ink">
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-2.5 h-0.5 w-4 shrink-0 bg-accent" />
              {t("Kilometres or miles, L/100 km, km/L or US MPG, and your own currency.")}
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-2.5 h-0.5 w-4 shrink-0 bg-accent" />
              {t("You enter the prices you actually pay, and your numbers stay in your browser.")}
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-2.5 h-0.5 w-4 shrink-0 bg-accent" />
              {t("Loan payments and depreciation kept apart, so nothing is counted twice.")}
            </li>
          </ul>
        </div>
        <CarEstimate />
      </section>

      <section aria-labelledby="calculators-heading" className="border-t border-line pt-12">
        <h2
          id="calculators-heading"
          className="font-display text-[clamp(2rem,4vw,2.75rem)] leading-tight font-semibold"
        >
          {t("Calculators")}
        </h2>
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {CALCULATORS.map((c) => (
            <li key={c.id}>
              <LocaleLink
                href={c.href}
                className="group grid gap-1 py-6 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] sm:items-center sm:gap-8"
              >
                <span className="font-display text-[1.65rem] leading-tight font-semibold text-ink group-hover:text-accent-text">
                  {t(c.title)}
                </span>
                <span className="text-[1rem] text-muted">{t(c.tagline)}</span>
                <span
                  aria-hidden="true"
                  className="hidden text-[1.25rem] text-accent-text sm:block"
                >
                  →
                </span>
              </LocaleLink>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="principles-heading"
        className="grid gap-10 pt-16 md:grid-cols-[minmax(0,260px)_minmax(0,1fr)] md:gap-12"
      >
        <h2
          id="principles-heading"
          className="font-display text-[1.9rem] leading-[1.1] font-semibold text-ink"
        >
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
  );
}
