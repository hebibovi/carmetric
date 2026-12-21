function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  // Provided automatically by Vercel at build time.
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const SITE = {
  name: "CarMetric",
  tagline: "Know what your car really costs.",
  description:
    "Free fuel, trip, ownership, auto loan, maintenance and EV charging calculators. No sign-up — every calculation runs in your browser.",
  url: resolveSiteUrl(),
  /** Change before launch: public contact address shown on /contact. */
  contactEmail: "hello@carmetric.app",
} as const;

export function absoluteUrl(path: string): string {
  return `${SITE.url}${path === "/" ? "" : path}`;
}
