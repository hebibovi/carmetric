import type { MetadataRoute } from "next";
import { answerHref, ANSWERS, ANSWERS_HREF } from "@/lib/constants/answers";
import { CALCULATORS, INFO_PAGES } from "@/lib/constants/calculators";
import { absoluteUrl } from "@/lib/constants/site";
import { LOCALES, localePath } from "@/lib/i18n/config";

// Generated once at build time (required for the static export).
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    { path: "/", changeFrequency: "monthly" as const, priority: 1 },
    ...CALCULATORS.map((c) => ({
      path: c.href,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    ...[ANSWERS_HREF, ...ANSWERS.map(answerHref)].map((path) => ({
      path,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...INFO_PAGES.map((p) => ({
      path: p.href,
      changeFrequency: "yearly" as const,
      priority: 0.4,
    })),
  ];
  return routes.flatMap(({ path, ...rest }) => {
    const languages = Object.fromEntries(LOCALES.map((l) => [l, absoluteUrl(localePath(l, path))]));
    return LOCALES.map((l) => ({ url: languages[l], ...rest, alternates: { languages } }));
  });
}
