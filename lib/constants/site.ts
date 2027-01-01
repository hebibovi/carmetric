import type { Locale } from "@/lib/i18n/config";
import type { MsgKey } from "@/lib/i18n/translate";
import type { CalculatorId } from "./calculators";

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) {
    const url = explicit.replace(/\/$/, "");
    // GitHub Pages reports its base URL as http:// even when HTTPS is enforced, so
    // canonical links, hreflang and the sitemap would point at the http address.
    return /^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(url)
      ? url
      : url.replace(/^http:\/\//, "https://");
  }
  // Provided automatically by Vercel at build time.
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const SITE = {
  name: "Roadsum",
  /** Message key; translate before use. */
  description:
    "Pick your car and distance to see fuel use and cost. Free loan, maintenance, EV and Azerbaijan customs calculators, no sign-up." satisfies MsgKey,
  url: resolveSiteUrl(),
  /** Public contact address shown on /contact. */
  contactEmail: "ismayil.hebibov00@gmail.com",
} as const;

/** Canonical form of a route: always ends with "/" (matches `trailingSlash: true`). */
export function pagePath(path: string): string {
  if (path === "/" || /\.[a-z0-9]+$/i.test(path)) return path;
  return path.endsWith("/") ? path : `${path}/`;
}

export function absoluteUrl(path: string): string {
  return `${SITE.url}${pagePath(path)}`;
}

/** Pages with a picture of their own for links in social networks. */
export type OgId = CalculatorId | "home" | "road" | "car";

/** That picture, 1200×630. The files in /public/og are made by scripts/share-pictures.mjs. */
export function ogImage(id: OgId, locale: Locale, alt: string) {
  return { url: `/og/${id}-${locale}.jpg`, width: 1200, height: 630, alt };
}
