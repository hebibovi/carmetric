import type { Locale } from "./config";

function russian(n: number, one: string, few: string, many: string): string {
  const rule = new Intl.PluralRules("ru").select(n);
  return `${n} ${rule === "one" ? one : rule === "few" ? few : many}`;
}

export function monthCount(n: number, locale: Locale): string {
  if (locale === "az") return `${n} ay`;
  if (locale === "ru") return russian(n, "месяц", "месяца", "месяцев");
  return `${n} month${n === 1 ? "" : "s"}`;
}

/** 63 → "5 years 3 months". */
export function duration(totalMonths: number, locale: Locale): string {
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const parts = [];
  if (years) {
    parts.push(
      locale === "az"
        ? `${years} il`
        : locale === "ru"
          ? russian(years, "год", "года", "лет")
          : `${years} year${years === 1 ? "" : "s"}`,
    );
  }
  if (months || !years) parts.push(monthCount(months, locale));
  return parts.join(" ");
}
