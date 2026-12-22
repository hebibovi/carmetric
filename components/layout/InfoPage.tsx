import type { Metadata } from "next";
import { getInfo, type InfoId } from "@/content/info";
import { CALCULATORS } from "@/lib/constants/calculators";
import { LocaleLink } from "@/lib/i18n/client";
import type { Locale } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/dictionaries";
import { inline, md } from "@/lib/i18n/markdown";
import { pageMetadata } from "@/lib/seo";
import { ClearSavedData } from "./ClearSavedData";
import { PageBand } from "./PageBand";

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
    <>
      <PageBand title={title} />
      <div className="mx-auto max-w-[1200px] px-4 pt-8 sm:px-6">
        <p className="max-w-[62ch] text-[1.125rem] text-ink">{inline(lead)}</p>
        <div className="prose-cm mt-6">{md(body, slots)}</div>
      </div>
    </>
  );
}
