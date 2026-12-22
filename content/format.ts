import { formatNumber } from "@/lib/formatting/format";
import type { Locale } from "@/lib/i18n/config";
import { inline, md } from "@/lib/i18n/markdown";
import type { CalculatorId } from "@/lib/constants/calculators";
import type { CalculatorContent } from "./types";

/**
 * Worked examples are currency-neutral: amounts are shown as plain numbers with two
 * decimals, because the user's currency is chosen in the browser.
 */
export function numbersFor(locale: Locale) {
  const intl = locale === "en" ? "en-US" : locale;
  return {
    amt: (n: number) => formatNumber(n, 2, intl, 2),
    num: (n: number, digits = 2) => formatNumber(n, digits, intl),
  };
}

export const { amt, num } = numbersFor("en");

/** Unwraps a calculation outcome in content files; examples must always be valid. */
export function must<T>(outcome: { ok: true; result: T } | { ok: false }): T {
  if (!outcome.ok) throw new Error("Illustrative example failed validation");
  return outcome.result;
}

/** Calculator copy written in the small markdown dialect of lib/i18n/markdown.tsx. */
export interface PlainContent {
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  formula: string;
  assumptions: string;
  scenario: string;
  steps: [label: string, value: string][];
  conclusion: string;
  faqs: [question: string, answer: string][];
}

export function fromPlain(
  all: Record<CalculatorId, PlainContent>,
): Record<CalculatorId, CalculatorContent> {
  const entries = Object.entries(all).map(([id, c]) => [
    id,
    {
      id,
      metaTitle: `${c.metaTitle} | CarMetric`,
      metaDescription: c.metaDescription,
      h1: c.h1,
      intro: inline(c.intro),
      formula: md(c.formula),
      assumptions: md(c.assumptions),
      example: {
        scenario: md(c.scenario),
        steps: c.steps.map(([label, value]) => ({ label, value })),
        conclusion: md(c.conclusion),
      },
      faqs: c.faqs.map(([question, answer]) => ({ question, answer: md(answer) })),
    },
  ]);
  return Object.fromEntries(entries) as Record<CalculatorId, CalculatorContent>;
}
