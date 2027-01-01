import type { Metadata } from "next";
import { CarEstimate } from "@/components/calculators/CarEstimate";
import { FromLink } from "@/components/layout/FromLink";
import { JsonLd } from "@/components/layout/JsonLd";
import { CarScene } from "@/components/scene/CarScene";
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
    image: "home",
    title: t("Car Cost Calculator – Fuel, Loan, Customs and More | Roadsum"),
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
      <CarScene id="fuel" title={t("Know what your car really costs.")} />
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <FromLink scope="home">
          <CarEstimate />
        </FromLink>
      </div>
    </>
  );
}
