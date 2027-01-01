import { Fragment, type ReactNode } from "react";
import type { Metadata } from "next";
import { type CalculatorId, getCalculator } from "@/lib/constants/calculators";
import { absoluteUrl } from "@/lib/constants/site";
import { getContent } from "@/content";
import { type Locale, localePath } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/dictionaries";
import { pageMetadata } from "@/lib/seo";
import { CarScene } from "@/components/scene/CarScene";
import { FromLink } from "./FromLink";
import { JsonLd } from "./JsonLd";

export function calculatorMetadata(id: CalculatorId, locale: Locale): Metadata {
  const content = getContent(id, locale);
  return pageMetadata({
    locale,
    path: getCalculator(id).href,
    title: content.metaTitle,
    description: content.metaDescription,
    image: id,
  });
}

export function CalculatorPage({
  id,
  locale,
  children,
}: {
  id: CalculatorId;
  locale: Locale;
  children: ReactNode;
}) {
  const t = getT(locale);
  const content = getContent(id, locale);
  const meta = getCalculator(id);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: t("Home page"),
              item: absoluteUrl(localePath(locale, "/")),
            },
            {
              "@type": "ListItem",
              position: 2,
              name: t(meta.name),
              item: absoluteUrl(localePath(locale, meta.href)),
            },
          ],
        }}
      />
      <CarScene id={id} title={content.h1} />
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <FromLink scope={id}>{children}</FromLink>

        <details className="print-hide card mt-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-ink sm:px-7 [&::-webkit-details-marker]:hidden">
            <h2 className="font-semibold">{t("Method and questions")}</h2>
            <span aria-hidden="true" className="plus">
              +
            </span>
          </summary>
          <div className="prose-cm px-5 pb-6 sm:px-7">
            <h3>{t("How it’s calculated")}</h3>
            {content.formula}
            {content.assumptions}
            <h3>{t("Illustrative example")}</h3>
            {content.example.scenario}
            <dl className="not-prose mt-4">
              {content.example.steps.map((s) => (
                <div
                  key={s.label}
                  className="flex items-baseline justify-between gap-4 border-b border-line py-2"
                >
                  <dt className="text-ink">{s.label}</dt>
                  <dd className="tabular text-right font-semibold text-ink">{s.value}</dd>
                </div>
              ))}
            </dl>
            {content.example.conclusion}
            {content.faqs.map((faq) => (
              <Fragment key={faq.question}>
                <h3>{faq.question}</h3>
                {faq.answer}
              </Fragment>
            ))}
          </div>
        </details>
      </div>
    </>
  );
}
