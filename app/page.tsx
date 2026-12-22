import Link from "next/link";
import type { Metadata } from "next";
import { CarEstimate } from "@/components/calculators/CarEstimate";
import { JsonLd } from "@/components/layout/JsonLd";
import { CALCULATORS } from "@/lib/constants/calculators";
import { SITE } from "@/lib/constants/site";

export const metadata: Metadata = {
  title: { absolute: "CarMetric – Know What Your Car Really Costs" },
  description: SITE.description,
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: SITE.name,
          url: SITE.url,
          description: SITE.description,
        }}
      />
      <section className="grid items-start gap-10 pt-12 pb-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,440px)] lg:gap-16 lg:pt-20">
        <div>
          <h1 className="font-display text-[clamp(3rem,8vw,6.25rem)] leading-[0.92] font-semibold tracking-[-0.02em] text-ink">
            Know what your car really costs.
          </h1>
          <p className="mt-6 max-w-[52ch] text-[1.2rem] leading-relaxed text-muted">
            Enter how far you drive and pick your car: we look up its consumption and work out the
            fuel and the cost. Seven free calculators cover the rest, including customs. No account.
          </p>
          <ul className="mt-8 flex flex-col gap-2 text-[1rem] text-ink">
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-2.5 h-0.5 w-4 shrink-0 bg-accent" />
              Kilometres or miles, L/100 km, km/L or US MPG, and your own currency.
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-2.5 h-0.5 w-4 shrink-0 bg-accent" />
              You enter the prices you actually pay, and your numbers stay in your browser.
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-2.5 h-0.5 w-4 shrink-0 bg-accent" />
              Loan payments and depreciation kept apart, so nothing is counted twice.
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
          Calculators
        </h2>
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {CALCULATORS.map((c) => (
            <li key={c.id}>
              <Link
                href={c.href}
                className="group grid gap-1 py-6 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] sm:items-center sm:gap-8"
              >
                <span className="font-display text-[1.65rem] leading-tight font-semibold text-ink group-hover:text-accent-text">
                  {c.title}
                </span>
                <span className="text-[1rem] text-muted">{c.tagline}</span>
                <span
                  aria-hidden="true"
                  className="hidden text-[1.25rem] text-accent-text sm:block"
                >
                  →
                </span>
              </Link>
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
          Estimates you can check
        </h2>
        <div className="grid gap-8 sm:grid-cols-3">
          <div>
            <h3 className="font-semibold text-ink">The formula is always visible</h3>
            <p className="mt-2 text-[0.95rem] text-muted">
              Every result opens up to show the calculation with your own numbers in it.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-ink">No live-price claims</h3>
            <p className="mt-2 text-[0.95rem] text-muted">
              Fuel and electricity prices change daily. You choose the price; we never claim it is
              live.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-ink">Private by design</h3>
            <p className="mt-2 text-[0.95rem] text-muted">
              Calculations run on your device. Only your theme, units and currency are remembered.
            </p>
          </div>
        </div>
      </section>
      <p className="mt-12 text-[0.95rem] text-muted">
        Curious about the details?{" "}
        <Link href="/how-we-calculate" className="text-accent-text underline underline-offset-4">
          Read how we calculate
        </Link>
        .
      </p>
    </div>
  );
}
