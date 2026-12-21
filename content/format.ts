import { formatNumber } from "@/lib/formatting/format";

/**
 * Worked examples are currency-neutral: amounts are shown as plain numbers with two
 * decimals, because the user's currency is chosen in the browser.
 */
export const amt = (n: number) => formatNumber(n, 2, "en-US", 2);
export const num = (n: number, digits = 2) => formatNumber(n, digits, "en-US");

/** Unwraps a calculation outcome in content files; examples must always be valid. */
export function must<T>(outcome: { ok: true; result: T } | { ok: false }): T {
  if (!outcome.ok) throw new Error("Illustrative example failed validation");
  return outcome.result;
}
