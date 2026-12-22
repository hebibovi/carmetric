import type { Metadata } from "next";
import { getInfo, type InfoId } from "@/content/info";
import { CALCULATORS } from "@/lib/constants/calculators";
import { LocaleLink } from "@/lib/i18n/client";
import type { Locale } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/dictionaries";
import { inline, md } from "@/lib/i18n/markdown";
import { pageMetadata } from "@/lib/seo";
import { ClearSavedData } from "./ClearSavedData";

export function infoMetadata(id: InfoId, locale: Locale): Metadata {
  const { metaTitle, metaDescription } = getInfo(id, locale);
  return pageMetadata({
    locale,
    path: `/${id}`,
    title: `${metaTitle} | CarMetric`,
    description: metaDescription,
  });
}

export function InfoPage({ id, locale }: { id: InfoId; locale: Locale }) {
  const { title, lead, body } = getInfo(id, locale);
  const t = getT(locale);
  const slots = {
    clearData: <ClearSavedData />,
    calculators: (
      <ul>
        {CALCULATORS.map((c) => (
          <li key={c.id}>
            <LocaleLink href={c.href}>{t(c.name)}</LocaleLink> — {t(c.summary)}
          </li>
        ))}
      </ul>
    ),
  };
  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-12 sm:px-6">
      <h1 className="font-display max-w-[22ch] text-[clamp(2.4rem,5vw,3.6rem)] leading-[1.02] font-semibold tracking-tight text-ink">
        {title}
      </h1>
      <p className="mt-4 max-w-[62ch] text-[1.15rem] text-muted">{inline(lead)}</p>
      <div className="prose-cm mt-8">{md(body, slots)}</div>
    </div>
  );
}
