import type { Metadata } from "next";
import { OG_IMAGE, pagePath, SITE } from "@/lib/constants/site";
import { type Locale, LOCALES, localePath } from "@/lib/i18n/config";

/** hreflang links for one route; "x-default" is the root, which picks a language. */
export function languageAlternates(path: string): Record<string, string> {
  const links: Record<string, string> = {};
  for (const l of LOCALES) links[l] = pagePath(localePath(l, path));
  links["x-default"] = path === "/" ? "/" : links.en;
  return links;
}

export function pageMetadata({
  locale,
  path,
  title,
  description,
}: {
  locale: Locale;
  path: string;
  title: string;
  description: string;
}): Metadata {
  const url = pagePath(localePath(locale, path));
  return {
    metadataBase: new URL(SITE.url),
    applicationName: SITE.name,
    title: { absolute: title },
    description,
    alternates: { canonical: url, languages: languageAlternates(path) },
    openGraph: {
      type: "website",
      siteName: SITE.name,
      title,
      description,
      url,
      locale,
      alternateLocale: LOCALES.filter((l) => l !== locale),
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
    formatDetection: { telephone: false },
  };
}
