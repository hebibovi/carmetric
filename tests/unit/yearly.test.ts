import { describe, expect, it } from "vitest";
import { ANSWERS, CAR_ANSWERS } from "@/lib/constants/answers";
import { calculateYearly } from "@/lib/calculations/yearly";
import { insurancePremium } from "@/lib/constants/insurance-az";
import { carFigures } from "@/lib/vehicles/answers";

const input = {
  annualDistance: 15000,
  distanceUnit: "km",
  consumption: 8,
  consumptionUnit: "L/100km",
  fuelPrice: 1.35,
  priceVolumeUnit: "L",
  service: 900,
  insurance: 82.5,
  loanPayment: 100,
} as const;

describe("yearly cost", () => {
  it("adds fuel, service, insurance and twelve payments", () => {
    const r = calculateYearly(input);
    if (!r.ok) throw new Error("no result");
    expect(r.result.yearly).toBeCloseTo(1620 + 900 + 82.5 + 1200);
    expect(r.result.monthly).toBeCloseTo(3802.5 / 12);
    expect(r.result.fuelLitres).toBeCloseTo(1200);
    expect(r.result.parts.reduce((sum, p) => sum + p.share, 0)).toBeCloseTo(1);
  });

  it("needs only what the fuel costs", () => {
    const r = calculateYearly({
      ...input,
      service: undefined,
      insurance: undefined,
      loanPayment: undefined,
    });
    if (!r.ok) throw new Error("no result");
    expect(r.result.yearly).toBeCloseTo(1620);
  });

  it("takes the insurance from the engine size", () => {
    expect([1500, 1501, 2000, 2500, 5001].map(insurancePremium)).toEqual(
      [1, 1.5, 1.5, 2, 5].map((f) => expect.closeTo(50 * f * 1.1)),
    );
  });
});

describe("answer pages", () => {
  it("have different addresses and figures for every car", () => {
    expect(new Set(ANSWERS.map((a) => a.slug)).size).toBe(ANSWERS.length);
    for (const car of CAR_ANSWERS) {
      const { litres, index, rows } = carFigures(car);
      expect(litres, car.name).toBeGreaterThan(3);
      expect(litres, car.name).toBeLessThan(15);
      expect(index, car.name).toBeGreaterThanOrEqual(0);
      expect(rows.length, car.name).toBeGreaterThan(0);
    }
  });
});
