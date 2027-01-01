import type { ReactNode } from "react";
import {
  answerNumbers,
  type AnswerText,
  carText,
  roadText,
  USUAL_LITRES,
  YEAR,
} from "@/content/answers";
import {
  answerHref,
  ANSWERS_HREF,
  CAR_ANSWERS,
  type CarAnswer,
  ROAD_ANSWERS,
  type RoadAnswer,
} from "@/lib/constants/answers";
import { AZN_FUEL_PRICES } from "@/lib/constants/fuel-prices";
import { absoluteUrl } from "@/lib/constants/site";
import { LocaleLink } from "@/lib/i18n/client";
import { type Locale, localePath } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/dictionaries";
import { inline } from "@/lib/i18n/markdown";
import { type CarFigures, carFigures, literPrice } from "@/lib/vehicles/answers";
import { variantLabel } from "@/lib/vehicles/label";
import { JsonLd } from "./JsonLd";
import { PageBand } from "./PageBand";

const link = "text-accent-text underline underline-offset-4";

function Table({ title, head, rows }: { title: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <section className="card p-5 sm:p-7">
      <h2 className="text-[1.25rem] leading-tight font-bold">{title}</h2>
      <div className="mt-3 overflow-x-auto" tabIndex={0} role="group" aria-label={title}>
        <table className="tabular w-full text-left">
          <thead>
            <tr className="text-sm text-muted">
              {head.map((h, i) => (
                <th
                  key={h}
                  scope="col"
                  className={`py-2 font-medium ${i ? "pl-4 text-right" : ""}`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r} className="border-t border-line">
                {row.map((cell, i) =>
                  i ? (
                    <td key={i} className="py-2.5 pl-4 text-right whitespace-nowrap">
                      {cell}
                    </td>
                  ) : (
                    <th key={i} scope="row" className="py-2.5 font-medium">
                      {cell}
                    </th>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** A link that opens the estimate on the home page with these figures; see lib/share/link.ts. */
function estimateHref(car: CarAnswer, figures: CarFigures, km?: number): string {
  const { year, index, variant } = figures;
  const values = new URLSearchParams({
    s: "home",
    currency: "AZN",
    system: "metric",
    "home.car": [car.make, car.model, year, index, variant.label].join("~"),
  });
  if (km) {
    values.set("home_", "1");
    values.set("home_distance", String(km));
    values.set("home_monthlyDistance", "1000");
  }
  return `/#${values}`;
}

export function AnswerPage({ page, locale }: { page: RoadAnswer | CarAnswer; locale: Locale }) {
  const t = getT(locale);
  const { azn, num } = answerNumbers(locale);
  let text: AnswerText;
  let href: string;
  let tables: ReactNode;

  if (page.kind === "road") {
    const { km } = page;
    text = roadText(page, locale);
    href = estimateHref(CAR_ANSWERS[0], carFigures(CAR_ANSWERS[0]), km);
    tables = (
      <>
        <Table
          title={t("By car")}
          head={[t("Car"), t("L/100 km"), t("One way"), t("Round trip")]}
          rows={CAR_ANSWERS.map((car) => {
            const { litres, variant, year } = carFigures(car);
            const cost = (km * litres * literPrice(variant)) / 100;
            return [
              <LocaleLink key="car" href={answerHref(car)} className={link}>
                {car.name} {year}
              </LocaleLink>,
              num(litres),
              azn(cost),
              azn(cost * 2),
            ];
          })}
        />
        <Table
          title={t("By consumption, one way")}
          head={[t("L/100 km"), ...AZN_FUEL_PRICES.items.map((p) => t(p.label))]}
          rows={[5, 6, 7, USUAL_LITRES, 10, 12, 15].map((litres) => [
            num(litres),
            ...AZN_FUEL_PRICES.items.map((p) => azn((km * litres * p.pricePerLitre) / 100)),
          ])}
        />
      </>
    );
  } else {
    const car = carFigures(page);
    text = carText(page, car, locale);
    href = estimateHref(page, car);
    const cost = (km: number) => azn((km * car.litres * literPrice(car.variant)) / 100);
    const figure = (n: number | undefined) => (n === undefined ? "—" : num(n));
    tables = (
      <>
        <Table
          title={t("What driving it costs")}
          head={[t("Distance"), t("km"), t("Cost")]}
          rows={[
            [t("Every month"), num(1000), cost(1000)],
            ...ROAD_ANSWERS.map((road) => [
              <LocaleLink key="road" href={answerHref(road)} className={link}>
                {t("Baku")} – {t(road.town)}
              </LocaleLink>,
              num(road.km),
              cost(road.km),
            ]),
          ]}
        />
        <Table
          title={t("By year and engine, L/100 km")}
          head={[t("Car"), t("Mixed"), t("City"), t("Highway")]}
          rows={car.rows.map(({ from, to, variant }) => [
            <span key="car">
              {from === to ? to : `${from}–${to}`}
              <span className="block text-sm font-normal text-muted">
                {variantLabel(variant.label, t)}
              </span>
            </span>,
            figure(variant.consumption.combined),
            figure(variant.consumption.city),
            figure(variant.consumption.highway),
          ])}
        />
      </>
    );
  }

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { name: t("Home page"), path: "/" },
            { name: t("Fuel use by car and road"), path: ANSWERS_HREF },
            { name: text.h1, path: answerHref(page) },
          ].map(({ name, path }, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name,
            item: absoluteUrl(localePath(locale, path)),
          })),
        }}
      />
      <PageBand title={text.h1} />
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="card mt-5 flex flex-wrap items-center justify-between gap-x-10 gap-y-5 p-5 sm:p-7">
          <p className="max-w-[62ch] text-[1.125rem] leading-relaxed text-ink">
            {inline(text.answer)}
          </p>
          <LocaleLink
            href={href}
            className="inline-flex min-h-12 items-center rounded-[var(--radius-control)] bg-accent px-5 font-semibold text-on-accent hover:opacity-90"
          >
            {t("Work it out for your car")}
          </LocaleLink>
        </div>
        <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">{tables}</div>
        <p className="mt-5 max-w-[75ch] text-[0.95rem] text-muted">{text.note}</p>
        <nav aria-label={t("More")} className="print-hide mt-8">
          <ul className="flex flex-wrap gap-2">
            {(page.kind === "road" ? ROAD_ANSWERS : CAR_ANSWERS)
              .filter((other) => other.slug !== page.slug)
              .map((other) => (
                <li key={other.slug}>
                  <LocaleLink
                    href={answerHref(other)}
                    className="chip inline-flex min-h-10 items-center px-4"
                  >
                    {other.kind === "road" ? `${t("Baku")} – ${t(other.town)}` : other.name}
                  </LocaleLink>
                </li>
              ))}
            <li>
              <LocaleLink
                href={ANSWERS_HREF}
                className={`${link} inline-flex min-h-10 items-center px-3`}
              >
                {t("All cars and roads")}
              </LocaleLink>
            </li>
          </ul>
        </nav>
      </div>
    </>
  );
}

/** Every road and car, with its main figure. */
export function AnswerList({ title, locale }: { title: string; locale: Locale }) {
  const t = getT(locale);
  const { azn, num } = answerNumbers(locale);
  const ai92 = AZN_FUEL_PRICES.items[0].pricePerLitre;
  const groups = [
    {
      heading: t("Fuel use by car, per 100 km"),
      note: undefined,
      items: CAR_ANSWERS.map((car) => ({
        href: answerHref(car),
        name: car.name,
        figure: `${num(carFigures(car).litres)} ${t("L")}`,
      })),
    },
    {
      heading: t("Cost of driving from Baku"),
      note: t("At {litres} L/100 km, AI-92, one way, {year}", { litres: USUAL_LITRES, year: YEAR }),
      items: ROAD_ANSWERS.map((road) => ({
        href: answerHref(road),
        name: `${t("Baku")} – ${t(road.town)}`,
        figure: azn((road.km * USUAL_LITRES * ai92) / 100),
      })),
    },
  ];
  return (
    <>
      <PageBand title={title} />
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        {groups.map(({ heading, note, items }) => (
          <section key={heading} className="mt-8">
            <h2 className="text-[1.375rem] leading-tight font-bold">{heading}</h2>
            {note && <p className="mt-1 text-muted">{note}</p>}
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <li key={item.href} className="card">
                  <LocaleLink
                    href={item.href}
                    className="flex min-h-14 items-baseline justify-between gap-3 rounded-[var(--radius-card)] px-5 py-4 hover:text-accent-text"
                  >
                    <span className="font-semibold">{item.name}</span>
                    <span className="tabular font-bold">{item.figure}</span>
                  </LocaleLink>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
