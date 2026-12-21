import { describe, expect, it } from "vitest";
import {
  CONSUMPTION_UNITS,
  convertConsumption,
  convertDistance,
  convertEvEfficiency,
  convertPricePerVolume,
  EV_EFFICIENCY_UNITS,
  fromKm,
  fromLitres,
  toKm,
  toKWhPer100Km,
  toLitres,
  toLPer100Km,
  toPricePerLitre,
  unitDefaultsFor,
} from "@/lib/conversions/units";

describe("distance", () => {
  it("converts miles to km with the exact international mile", () => {
    expect(toKm(1, "mi")).toBe(1.609344);
    expect(toKm(100, "km")).toBe(100);
    expect(fromKm(160.9344, "mi")).toBeCloseTo(100, 10);
  });
  it("is reversible", () => {
    for (const v of [0.1, 1, 123.456, 98765]) {
      expect(convertDistance(convertDistance(v, "km", "mi"), "mi", "km")).toBeCloseTo(v, 9);
    }
  });
});

describe("volume and price per volume", () => {
  it("uses 3.785411784 L per US gallon", () => {
    expect(toLitres(1, "gal")).toBe(3.785411784);
    expect(fromLitres(3.785411784, "gal")).toBeCloseTo(1, 12);
  });
  it("converts price per gallon to price per litre", () => {
    expect(toPricePerLitre(3.785411784, "gal")).toBeCloseTo(1, 12);
    expect(toPricePerLitre(1.5, "L")).toBe(1.5);
  });
  it("is reversible", () => {
    expect(convertPricePerVolume(convertPricePerVolume(4.2, "gal", "L"), "L", "gal")).toBeCloseTo(
      4.2,
      12,
    );
  });
});

describe("fuel consumption", () => {
  it("matches the spec formulas", () => {
    expect(toLPer100Km(30, "mpg")).toBeCloseTo(235.214583 / 30, 10);
    expect(toLPer100Km(20, "km/L")).toBe(5);
    expect(convertConsumption(10, "L/100km", "mpg")).toBeCloseTo(23.5214583, 6);
    expect(convertConsumption(5, "L/100km", "km/L")).toBe(20);
  });
  it("is reversible between every pair of units", () => {
    for (const from of CONSUMPTION_UNITS) {
      for (const to of CONSUMPTION_UNITS) {
        const there = convertConsumption(7.3, from, to);
        expect(convertConsumption(there, to, from)).toBeCloseTo(7.3, 9);
      }
    }
  });
});

describe("EV efficiency", () => {
  it("normalises to kWh/100 km", () => {
    expect(toKWhPer100Km(18, "kWh/100km")).toBe(18);
    expect(toKWhPer100Km(5, "km/kWh")).toBe(20);
    expect(toKWhPer100Km(4, "mi/kWh")).toBeCloseTo(100 / (4 * 1.609344), 10);
    expect(toKWhPer100Km(30, "kWh/100mi")).toBeCloseTo(30 / 1.609344, 10);
  });
  it("is reversible between every pair of units", () => {
    for (const from of EV_EFFICIENCY_UNITS) {
      for (const to of EV_EFFICIENCY_UNITS) {
        const there = convertEvEfficiency(3.7, from, to);
        expect(convertEvEfficiency(there, to, from)).toBeCloseTo(3.7, 9);
      }
    }
  });
});

describe("unit system defaults", () => {
  it("maps systems to units", () => {
    expect(unitDefaultsFor("metric").distance).toBe("km");
    expect(unitDefaultsFor("us")).toEqual({
      distance: "mi",
      volume: "gal",
      consumption: "mpg",
      evEfficiency: "mi/kWh",
    });
  });
});
