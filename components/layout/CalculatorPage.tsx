import Link from "next/link";
import type { ReactNode } from "react";
import type { Metadata } from "next";
import { CALCULATORS, getCalculator } from "@/lib/constants/calculators";
import { absoluteUrl, OG_IMAGE, pagePath, SITE } from "@/lib/constants/site";
import type { CalculatorContent } from "@/content/types";
import { JsonLd } from "./JsonLd";

export function calculatorMetadata(content: CalculatorContent): Metadata {
  const meta = getCalculator(content.id);
  return {
    // Absolute: the spec titles already end with "| CarMetric".
    title: { absolute: content.metaTitle },
    description: content.metaDescription,
    alternates: { canonical: pagePath(meta.href) },
    openGraph: {
      type: "website",
      siteName: SITE.name,
      title: content.metaTitle,
      description: content.metaDescription,
      url: pagePath(meta.href),
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: content.metaTitle,
      description: content.metaDescription,
      images: [OG_IMAGE.url],
    },
  };
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line pt-10">
      <div className="grid gap-6 md:grid-cols-[minmax(0,260px)_minmax(0,1fr)] md:gap-12">
        <h2 className="font-display text-[1.9rem] leading-[1.1] font-semibold text-ink">{title}</h2>
        <div className="prose-cm">{children}</div>
      </div>
    </section>
  );
}

export function CalculatorPage({
  content,
  children,
}: {
  content: CalculatorContent;
  children: ReactNode;
}) {
  const meta = getCalculator(content.id);
  const related = meta.related.map(getCalculator);

  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
            { "@type": "ListItem", position: 2, name: meta.name, item: absoluteUrl(meta.href) },
          ],
        }}
      />
      <nav aria-label="Breadcrumb" className="print-hide pt-6 text-sm text-muted">
        <ol className="flex gap-2">
          <li>
            <Link href="/" className="hover:text-ink">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            {meta.name}
          </li>
        </ol>
      </nav>

      <header className="pt-6 pb-8">
        <h1 className="font-display max-w-[20ch] text-[clamp(2.4rem,5vw,3.6rem)] leading-[1.02] font-semibold tracking-tight text-ink">
          {content.h1}
        </h1>
        <div className="mt-4 max-w-[64ch] text-[1.125rem] text-muted print-hide">
          {content.intro}
        </div>
      </header>

      {children}

      <div className="print-hide mt-16 flex flex-col gap-12">
        <Section title="How it’s calculated">
          {content.formula}
          <h3>Units and assumptions</h3>
          {content.assumptions}
        </Section>

        <Section title="Illustrative example">
          <p className="text-sm text-muted">
            Illustrative example — the numbers below are made up to show the method. They are not
            current prices or typical costs for your area.
          </p>
          {content.example.scenario}
          <dl className="not-prose mt-4 overflow-hidden rounded-[var(--radius-card)] border border-line">
            {content.example.steps.map((s) => (
              <div
                key={s.label}
                className="flex items-baseline justify-between gap-4 border-b border-line px-4 py-3 last:border-b-0 odd:bg-surface"
              >
                <dt className="text-ink">{s.label}</dt>
                <dd className="tabular text-right font-semibold text-ink">{s.value}</dd>
              </div>
            ))}
          </dl>
          {content.example.conclusion}
        </Section>

        <Section title="Questions">
          <div className="flex flex-col gap-2">
            {content.faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-[var(--radius-control)] border border-line bg-surface"
              >
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 px-4 py-3.5 font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  <h3 className="!m-0 text-[1.05rem] font-semibold">{faq.question}</h3>
                  <span aria-hidden="true" className="text-muted group-open:rotate-45">
                    +
                  </span>
                </summary>
                <div className="border-t border-line px-4 pb-1 text-[1rem]">{faq.answer}</div>
              </details>
            ))}
          </div>
        </Section>

        <section aria-labelledby="related-heading" className="border-t border-line pt-10">
          <h2
            id="related-heading"
            className="font-display text-[1.9rem] leading-[1.1] font-semibold text-ink"
          >
            Related calculators
          </h2>
          <ul className="mt-6 grid gap-x-8 gap-y-6 md:grid-cols-3">
            {related.map((c) => (
              <li key={c.id}>
                <RelatedCalculatorCard href={c.href} name={c.name} question={c.question} />
              </li>
            ))}
          </ul>
          <p className="mt-8 text-[0.95rem] text-muted">
            See all {CALCULATORS.length} calculators on the{" "}
            <Link href="/" className="text-accent-text underline underline-offset-4">
              CarMetric home page
            </Link>{" "}
            or read{" "}
            <Link
              href="/how-we-calculate"
              className="text-accent-text underline underline-offset-4"
            >
              how we calculate
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}

export function RelatedCalculatorCard({
  href,
  name,
  question,
}: {
  href: string;
  name: string;
  question: string;
}) {
  return (
    <Link
      href={href}
      className="group block border-l-2 border-line-strong py-1 pl-4 hover:border-accent"
    >
      <span className="block font-semibold text-ink group-hover:text-accent-text">{name}</span>
      <span className="mt-1 block text-[0.95rem] text-muted">{question}</span>
    </Link>
  );
}
