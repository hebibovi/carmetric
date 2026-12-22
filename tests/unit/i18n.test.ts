import { describe, expect, it } from "vitest";
import { getContent } from "@/content";
import { getInfo } from "@/content/info";
import { calculateFuel } from "@/lib/calculations/fuel";
import { calculateMaintenance } from "@/lib/calculations/maintenance";
import { CALCULATORS, INFO_PAGES } from "@/lib/constants/calculators";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/formatting/format";
import { LOCALES, localePath, stripLocale } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/dictionaries";
import { duration } from "@/lib/i18n/duration";
import { az } from "@/lib/i18n/messages/az";
import { ru } from "@/lib/i18n/messages/ru";
import type { MsgKey } from "@/lib/i18n/translate";
import { parseStrictNumber } from "@/lib/validation/parse";

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

describe("dictionaries", () => {
  it("use the same placeholders as the English text", () => {
    for (const key of Object.keys(az) as MsgKey[]) {
      expect(placeholders(az[key]), key).toEqual(placeholders(key));
      expect(placeholders(ru[key]), key).toEqual(placeholders(key));
    }
  });
  it("write Russian in Cyrillic, except codes and formulas", () => {
    const latinOnly = Object.entries(ru).filter(([, v]) => !/[а-яё]/i.test(v) && /[a-z]/i.test(v));
    expect(latinOnly.map(([k]) => k).sort()).toEqual(["AZN", "CarMetric", "USD", "{from} to {to}"]);
  });
});

describe("translated engine messages", () => {
  const outcome = calculateFuel({
    distance: 0,
    distanceUnit: "km",
    consumption: undefined,
    consumptionUnit: "L/100km",
    fuelPrice: 1,
    priceVolumeUnit: "L",
  });
  it("keep English text and can be shown in every language", () => {
    if (outcome.ok) throw new Error("expected errors");
    const [distance, consumption] = outcome.errors;
    expect(distance.message).toBe("Distance must be greater than 0.");
    expect(getT("az")(distance.text)).toBe("“Məsafə” 0-dan böyük olmalıdır.");
    expect(getT("ru")(consumption.text)).toBe("Заполните поле «Расход топлива».");
  });
  it("translate nested labels", () => {
    const result = calculateMaintenance({
      annualDistance: undefined,
      distanceUnit: "km",
      items: [
        { id: "oil", basis: "months", cost: 10, frequencyMonths: 0, intervalDistance: undefined },
      ],
    });
    if (result.ok) throw new Error("expected errors");
    expect(result.errors[0].message).toBe("Oil & filter service frequency must be greater than 0.");
    expect(getT("ru")(result.errors[0].text)).toContain("Замена масла и фильтра: периодичность");
  });
});

describe("decimal comma", () => {
  it("is accepted only when asked for", () => {
    expect(parseStrictNumber("1,5").kind).toBe("invalid");
    expect(parseStrictNumber("1,5", true)).toEqual({ kind: "number", value: 1.5 });
    expect(parseStrictNumber("1.5", true)).toEqual({ kind: "number", value: 1.5 });
  });
  it("still rejects thousands separators", () => {
    for (const raw of ["1,234,5", "1.234,5", "1,234.5", "1 234"]) {
      expect(parseStrictNumber(raw, true).kind, raw).toBe("invalid");
    }
  });
});

describe("Azerbaijani number format", () => {
  it("does not depend on the browser having Azerbaijani data", () => {
    expect(formatCurrency(12345.5, "AZN", "az")).toBe("12.345,50\u00a0AZN");
    expect(formatNumber(1234.5, 2, "az")).toBe("1.234,5");
    expect(formatPercent(0.18, 1, "az")).toBe("18%");
  });
});

describe("durations", () => {
  it("use the right plural form", () => {
    expect(duration(60, "en")).toBe("5 years");
    expect(duration(13, "en")).toBe("1 year 1 month");
    expect(duration(63, "az")).toBe("5 il 3 ay");
    expect(duration(12, "ru")).toBe("1 год");
    expect(duration(26, "ru")).toBe("2 года 2 месяца");
    expect(duration(71, "ru")).toBe("5 лет 11 месяцев");
    expect(duration(0, "ru")).toBe("0 месяцев");
  });
});

describe("paths", () => {
  it("round-trip", () => {
    for (const locale of LOCALES) {
      expect(stripLocale(`${localePath(locale, "/")}/`)).toBe("/");
      expect(stripLocale(`${localePath(locale, "/about")}/`)).toBe("/about");
    }
  });
});

describe("page copy", () => {
  it("is complete and structured alike in every language", () => {
    for (const locale of LOCALES) {
      for (const { id } of CALCULATORS) {
        const c = getContent(id, locale);
        const en = getContent(id, "en");
        expect(c.faqs.length, `${locale} ${id}`).toBe(en.faqs.length);
        expect(c.example.steps.length, `${locale} ${id}`).toBe(en.example.steps.length);
        expect(c.metaDescription.length, `${locale} ${id}`).toBeLessThanOrEqual(175);
      }
      for (const { href } of INFO_PAGES) {
        const id = href.slice(1) as Parameters<typeof getInfo>[0];
        const headings = (l: typeof locale) => getInfo(id, l).body.match(/^## /gm)?.length ?? 0;
        expect(headings(locale), `${locale} ${id}`).toBe(headings("en"));
      }
    }
  });
});
