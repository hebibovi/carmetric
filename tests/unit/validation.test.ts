import { searchOptions } from "@/lib/search";
import { describe, expect, it } from "vitest";
import { parseStrictNumber } from "@/lib/validation/parse";
import { Validator } from "@/lib/validation/validator";
import {
  currencySymbol,
  formatCurrency,
  formatNumber,
  formatPercent,
  groupDigits,
  toInputString,
} from "@/lib/formatting/format";

describe("parseStrictNumber", () => {
  it("accepts plain decimals", () => {
    expect(parseStrictNumber("42")).toEqual({ kind: "number", value: 42 });
    expect(parseStrictNumber(" 12.5 ")).toEqual({ kind: "number", value: 12.5 });
    expect(parseStrictNumber(".5")).toEqual({ kind: "number", value: 0.5 });
    expect(parseStrictNumber("-3")).toEqual({ kind: "number", value: -3 });
    expect(parseStrictNumber("0")).toEqual({ kind: "number", value: 0 });
  });
  it("treats blank as empty, not zero", () => {
    expect(parseStrictNumber("")).toEqual({ kind: "empty" });
    expect(parseStrictNumber("   ")).toEqual({ kind: "empty" });
  });
  it.each([
    "12km",
    "1,23",
    "1,5",
    "1,2345",
    "0,234",
    "12,34,567",
    "abc",
    "1.2.3",
    "Infinity",
    "NaN",
    "1e5",
    "--1",
    ".",
  ])("rejects %s", (raw) => {
    expect(parseStrictNumber(raw).kind).toBe("invalid");
  });
  it("reads spaces between thousands", () => {
    expect(parseStrictNumber("32 000")).toEqual({ kind: "number", value: 32000 });
    expect(parseStrictNumber("1\u00a0234\u00a0567.5")).toEqual({
      kind: "number",
      value: 1234567.5,
    });
    for (const raw of ["32 00", "3 2000", "1 234 5", "1234 567"])
      expect(parseStrictNumber(raw).kind, raw).toBe("invalid");
  });
  it("reads thousands the way the page writes them", () => {
    expect(parseStrictNumber("15,000")).toEqual({ kind: "number", value: 15000 });
    expect(parseStrictNumber("1,234.5")).toEqual({ kind: "number", value: 1234.5 });
    expect(parseStrictNumber("15.000", true)).toEqual({ kind: "number", value: 15000 });
    expect(parseStrictNumber("1.234,5", true)).toEqual({ kind: "number", value: 1234.5 });
    expect(parseStrictNumber("0.125", true)).toEqual({ kind: "number", value: 0.125 });
    expect(parseStrictNumber("1.150", true, true)).toEqual({ kind: "number", value: 1.15 });
    expect(parseStrictNumber("15.000")).toEqual({ kind: "number", value: 15 });
  });
  it("explains comma usage", () => {
    const res = parseStrictNumber("1,5");
    expect(res.kind === "invalid" && res.message).toMatch(/dot/);
  });
});

describe("Validator", () => {
  it("records required, positive, non-negative and integer errors", () => {
    const v = new Validator<"a" | "b" | "c" | "d">();
    expect(v.positive("a", undefined, "Distance")).toBeUndefined();
    expect(v.positive("b", 0, "Vehicle price")).toBeUndefined();
    expect(v.nonNegative("c", -1, "Down payment")).toBeUndefined();
    expect(v.number("d", 1.5, "Vehicle price", { integer: true })).toBeUndefined();
    expect(v.errors.map((e) => e.code)).toEqual([
      "required",
      "must_be_positive",
      "must_be_non_negative",
      "must_be_integer",
    ]);
  });
  it("rejects non-finite values", () => {
    const v = new Validator<"a">();
    v.positive("a", Number.POSITIVE_INFINITY, "Distance");
    expect(v.errors[0]?.code).toBe("not_finite");
    const w = new Validator<"a">();
    w.positive("a", Number.NaN, "Distance");
    expect(w.errors[0]?.code).toBe("not_finite");
  });
  it("enforces ranges", () => {
    const v = new Validator<"p">();
    expect(v.number("p", 100, "Price", { min: 0, max: 100, maxExclusive: true })).toBeUndefined();
    expect(v.errors[0]?.code).toBe("out_of_range");
  });
  it("keeps optional empty values undefined", () => {
    const v = new Validator<"x">();
    expect(v.optionalNonNegative("x", undefined, "Year")).toBeUndefined();
    expect(v.valid).toBe(true);
  });
});

describe("formatting", () => {
  it("formats currency without hardcoding $", () => {
    expect(formatCurrency(1234.5, "EUR", "en-US")).toBe("€1,234.50");
    expect(formatCurrency(1234.5, "JPY", "en-US")).toBe("¥1,235");
    expect(formatCurrency(10, "AZN", "en-US")).toContain("10.00");
    expect(formatCurrency(-0, "USD", "en-US")).toBe("$0.00");
  });
  it("formats numbers and handles non-finite values", () => {
    expect(formatNumber(1234.567, 1, "en-US")).toBe("1,234.6");
    expect(formatNumber(Number.NaN)).toBe("—");
  });
  it("groups long typed numbers for reading", () => {
    expect(groupDigits("32000")).toBe("32,000");
    expect(groupDigits("1500", "az")).toBe("1.500");
    expect(groupDigits("1234567,5", "az")).toBe("1.234.567,5");
    expect(groupDigits("1234567,5", "ru")).toBe("1\u00a0234\u00a0567,5");
    // The decimal mark of another language must not end up among the separators.
    expect(groupDigits("32000.5", "az")).toBe("32000.5");
    for (const raw of ["150", "0.12345", "62.137123", "12a45", "-32000", ""])
      expect(groupDigits(raw)).toBe(raw);
  });
  it("does not call a small share nothing", () => {
    expect(formatPercent(0.003, 0)).toBe("<1%");
    expect(formatPercent(0.003, 0, "az")).toBe("<1%");
    expect(formatPercent(0, 0)).toBe("0%");
    expect(formatPercent(0.006, 0)).toBe("1%");
  });
  it("returns currency symbols", () => {
    expect(currencySymbol("GBP")).toBe("£");
  });
  it("produces re-parseable input strings", () => {
    expect(toInputString(62.13711922373339)).toBe("62.1371");
    expect(parseStrictNumber(toInputString(1234567.891)).kind).toBe("number");
  });
});

describe("searchOptions", () => {
  const options = ["Camry", "Camry Hybrid", "UNI-K", "GLC63 AMG", "Citroën"].map((label) => ({
    label,
  }));
  const search = (query: string) => searchOptions(options, query).map((o) => o.label);
  it("finds names whatever the spelling, best match first", () => {
    expect(search("uni k")).toEqual(["UNI-K"]);
    expect(search("unık")).toEqual(["UNI-K"]);
    expect(search("hybrid cam")).toEqual(["Camry Hybrid"]);
    expect(search("camry")).toEqual(["Camry", "Camry Hybrid"]);
    expect(search("citroen")).toEqual(["Citroën"]);
    expect(search("  ")).toHaveLength(5);
    expect(search("volvo")).toEqual([]);
  });
});
