/** Site languages. Each one lives under its own path prefix: /az/…, /en/…, /ru/…. */
export const LOCALES = ["az", "en", "ru"] as const;
export type Locale = (typeof LOCALES)[number];

export const LANGUAGE_NAMES: Record<Locale, string> = {
  az: "Azərbaycanca",
  en: "English",
  ru: "Русский",
};

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/** "/about" + "az" → "/az/about"; "/" → "/az". Anything not starting with "/" is unchanged. */
export function localePath(locale: Locale, path: string): string {
  if (!path.startsWith("/")) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** "/az/about/" → "/about"; "/az" → "/". */
export function stripLocale(pathname: string): string {
  const [, first, ...rest] = pathname.replace(/\/+$/, "").split("/");
  return first && isLocale(first) ? `/${rest.join("/")}` : pathname;
}
