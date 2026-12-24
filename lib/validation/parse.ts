import type { MsgKey } from "@/lib/i18n/translate";

/**
 * Strict numeric parsing for user input.
 *
 * Accepts plain decimal numbers using "." as the decimal separator, e.g. "12", "12.5",
 * ".5", "-3". Rejects anything else — decimal commas ("1,5"), trailing text ("12km"),
 * exponents and Infinity — rather than guessing what the user meant. Thousands may be
 * separated the way the page itself writes them: "32 000" and "32,000".
 *
 * With `decimalComma` (Azerbaijani and Russian pages, where "1,5" is the normal way to
 * write one and a half) a single comma is also a decimal separator, and "15.000" is fifteen
 * thousand. In a `small` field (prices per litre, consumption, percentages) nobody means
 * thousands, so there "1.150" stays a decimal.
 */

export type ParseResult =
  { kind: "empty" } | { kind: "number"; value: number } | { kind: "invalid"; message: MsgKey };

const STRICT_DECIMAL = /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/;

const GROUPED_WITH_DOTS = /^[-+]?[1-9]\d{0,2}(?:\.\d{3})+(?:,\d*)?$/;
const GROUPED_WITH_COMMAS = /^[-+]?[1-9]\d{0,2}(?:,\d{3})+(?:\.\d*)?$/;

export function parseStrictNumber(raw: string, decimalComma = false, small = false): ParseResult {
  // Spaces between groups of three can only be thousands: "32 000".
  let trimmed = raw
    .trim()
    .replace(/^([-+]?\d{1,3})((?:\s\d{3})+)(?=$|[.,])/, (m) => m.replace(/\s/g, ""));
  const grouped = decimalComma ? GROUPED_WITH_DOTS : GROUPED_WITH_COMMAS;
  if (!small && grouped.test(trimmed)) trimmed = trimmed.replace(decimalComma ? /\./g : /,/g, "");
  const text = decimalComma && !trimmed.includes(".") ? trimmed.replace(",", ".") : trimmed;
  if (text === "") return { kind: "empty" };

  if (!STRICT_DECIMAL.test(text)) {
    if (/^[-+]?[\d.,\s]+$/.test(text) && text.includes(",")) {
      return {
        kind: "invalid",
        message: "Use digits with a dot for decimals (e.g. 1234.5) — no commas.",
      };
    }
    return { kind: "invalid", message: "Enter a number, e.g. 42 or 42.5." };
  }

  const value = Number(text);
  if (!Number.isFinite(value)) {
    return { kind: "invalid", message: "Enter a finite number." };
  }
  return { kind: "number", value };
}

/** Convenience: number for valid input, undefined for empty or invalid input. */
export function parseOrUndefined(raw: string): number | undefined {
  const result = parseStrictNumber(raw);
  return result.kind === "number" ? result.value : undefined;
}
