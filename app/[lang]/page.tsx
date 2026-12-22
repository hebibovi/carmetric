import type { Metadata } from "next";
import { CarEstimate } from "@/components/calculators/CarEstimate";
import { JsonLd } from "@/components/layout/JsonLd";
import { PageBand } from "@/components/layout/PageBand";
import { absoluteUrl, SITE } from "@/lib/constants/site";
import { localePath } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/dictionaries";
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
      </div>
    </>
  );
}
