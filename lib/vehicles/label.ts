import type { MsgKey, Translate } from "@/lib/i18n/translate";

const VARIANT_WORDS = {
  turbo: "turbo",
  petrol: "petrol",
  diesel: "diesel",
  hybrid: "hybrid",
  "plug-in hybrid": "plug-in hybrid",
  electric: "electric",
  manual: "manual",
  automatic: "automatic",
  CVT: "CVT",
  AWD: "AWD",
} as const satisfies Record<string, MsgKey>;

/** Translates "2.0 L, 4 cyl, turbo, automatic" word by word; unknown parts are kept. */
export function variantLabel(label: string, t: Translate): string {
  if (!label) return t("Standard");
  return label
    .split(", ")
    .map((part) => {
      const cylinders = /^(\d+) cyl$/.exec(part);
      if (cylinders) return t("{n} cyl", { n: cylinders[1] });
      const litres = /^([\d.]+) L$/.exec(part);
      if (litres) return `${litres[1]} ${t("L")}`;
      const known = VARIANT_WORDS[part as keyof typeof VARIANT_WORDS];
      return known ? t(known) : part;
    })
    .join(", ");
}
