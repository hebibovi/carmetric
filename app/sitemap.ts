import type { MetadataRoute } from "next";
import { CALCULATORS, INFO_PAGES } from "@/lib/constants/calculators";
import { absoluteUrl } from "@/lib/constants/site";

// Generated once at build time (required for the static export).
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/"), changeFrequency: "monthly", priority: 1 },
    ...CALCULATORS.map((c) => ({
      url: absoluteUrl(c.href),
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    ...INFO_PAGES.map((p) => ({
      url: absoluteUrl(p.href),
      changeFrequency: "yearly" as const,
      priority: 0.4,
    })),
  ];
}
