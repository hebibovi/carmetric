import { describe, expect, it } from "vitest";
import { calculateCarImport, type CarImportInput } from "@/lib/calculations/car-import";

const customs: CarImportInput["customs"] = {
  carPrice: 12000,
  shipping: 1500,
  priceCurrency: "USD",
  engineCc: 2000,
  fuel: "petrol",
  age: "from4To7",
  freeTradeOrigin: false,
};
const loan = { downPercent: 20, apr: 12, termMonths: 40 };

function result(input: CarImportInput) {
  const o = calculateCarImport(input);
  if (!o.ok) throw new Error(JSON.stringify(o.errors));
  return o.result;
}

describe("a car from abroad", () => {
  // By hand: value 22,950; duty 4,080; excise 600; fees 120 + 30; VAT 18% of 27,780 = 5,000.40;
  // electronic service 35.40; utilisation 400. Charges 10,265.80, landed 33,215.80.
  it("adds up without a loan", () => {
    const r = result({ customs, otherCosts: 500 });
    expect(r.customs.totalCharges).toBeCloseTo(10265.8, 2);
    expect(r.cashCost).toBeCloseTo(33715.8, 2);
    expect(r.totalCost).toBe(r.cashCost);
    expect(r.loan).toBeUndefined();
  });

  it("adds the interest of a loan for the rest", () => {
    const r = result({ customs, otherCosts: 500, loan });
    expect(r.loan!.downPayment).toBeCloseTo(6743.16, 2);
    // 26,972.64 at 1% a month: × 0.01 ÷ (1 − 1.01^−40).
    const payment = (26972.64 * 0.01) / (1 - 1.01 ** -40);
    expect(r.loan!.monthlyPayment).toBeCloseTo(payment, 2);
    expect(r.totalCost).toBeCloseTo(6743.16 + payment * 40, 1);
  });

  it("asks for the car and checks the loan at the same time", () => {
    const o = calculateCarImport({
      customs: { ...customs, carPrice: undefined },
      otherCosts: undefined,
      loan: { ...loan, downPercent: 120, termMonths: undefined },
    });
    expect(o.ok ? [] : o.errors.map((e) => [e.field, e.code])).toEqual([
      ["carPrice", "required"],
      ["downPercent", "out_of_range"],
      ["termMonths", "required"],
    ]);
  });
});
