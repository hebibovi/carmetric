import { describe, expect, it } from "vitest";
import { calculateFuel, type FuelInput } from "@/lib/calculations/fuel";
import { calculateLoan, type LoanInput } from "@/lib/calculations/loan";
import {
  calculateMaintenance,
  type MaintenanceInput,
  type MaintenanceItemInput,
} from "@/lib/calculations/maintenance";
import { calculateEv, type EvInput } from "@/lib/calculations/ev";
import type { CalcOutcome } from "@/lib/validation/validator";

function ok<R, F extends string>(outcome: CalcOutcome<R, F>): R {
  if (!outcome.ok) throw new Error(`Expected ok, got ${JSON.stringify(outcome.errors)}`);
  return outcome.result;
}
function errorFields<R, F extends string>(outcome: CalcOutcome<R, F>): F[] {
  if (outcome.ok) throw new Error("Expected errors");
  return outcome.errors.map((e) => e.field);
}

// ------------------------------------------------------------------ fuel
describe("calculateFuel", () => {
  const base: FuelInput = {
    distance: 250,
    distanceUnit: "km",
    consumption: 6.5,
    consumptionUnit: "L/100km",
    fuelPrice: 1.8,
    priceVolumeUnit: "L",
  };

  it("computes metric fuel and cost", () => {
    const r = ok(calculateFuel(base));
    expect(r.fuelLitres).toBeCloseTo(16.25, 10);
    expect(r.fuelCost).toBeCloseTo(29.25, 10);
    expect(r.costPer100Km).toBeCloseTo(11.7, 10);
    expect(r.costPerDistanceUnit).toBeCloseTo(0.117, 10);
  });

  it("computes US units: 300 mi at 30 MPG and 3.50/gal = 10 gal, 35.00", () => {
    const r = ok(
      calculateFuel({
        distance: 300,
        distanceUnit: "mi",
        consumption: 30,
        consumptionUnit: "mpg",
        fuelPrice: 3.5,
        priceVolumeUnit: "gal",
      }),
    );
    expect(r.fuelGallons).toBeCloseTo(10, 5);
    expect(r.fuelCost).toBeCloseTo(35, 4);
    expect(r.costPer100DistanceUnit).toBeCloseTo(11.6667, 3);
    expect(r.costPer100Mi).toBeCloseTo(11.6667, 3);
  });

  it("gives identical cost when the same trip is described in different units", () => {
    const metric = ok(calculateFuel(base));
    const us = ok(
      calculateFuel({
        distance: 250 / 1.609344,
        distanceUnit: "mi",
        consumption: 235.214583 / 6.5,
        consumptionUnit: "mpg",
        fuelPrice: 1.8 * 3.785411784,
        priceVolumeUnit: "gal",
      }),
    );
    expect(us.fuelCost).toBeCloseTo(metric.fuelCost, 8);
  });

  it("accepts km/L", () => {
    const r = ok(calculateFuel({ ...base, consumption: 20, consumptionUnit: "km/L" }));
    expect(r.consumptionLPer100Km).toBe(5);
    expect(r.fuelLitres).toBeCloseTo(12.5, 10);
  });

  it("allows a zero fuel price", () => {
    const r = ok(calculateFuel({ ...base, fuelPrice: 0 }));
    expect(r.fuelCost).toBe(0);
  });

  it("rejects empty, zero, negative and non-finite inputs", () => {
    expect(errorFields(calculateFuel({ ...base, distance: undefined }))).toEqual(["distance"]);
    expect(errorFields(calculateFuel({ ...base, distance: 0 }))).toEqual(["distance"]);
    expect(errorFields(calculateFuel({ ...base, consumption: 0 }))).toEqual(["consumption"]);
    expect(errorFields(calculateFuel({ ...base, fuelPrice: -1 }))).toEqual(["fuelPrice"]);
    expect(errorFields(calculateFuel({ ...base, distance: Number.NaN }))).toEqual(["distance"]);
    expect(errorFields(calculateFuel({ ...base, consumption: Infinity }))).toEqual(["consumption"]);
  });

  it("warns (but still calculates) for unusually high consumption", () => {
    const out = calculateFuel({ ...base, consumption: 45 });
    expect(out.ok).toBe(true);
    expect(out.warnings.map((w) => w.field)).toContain("consumption");
  });
});

// ------------------------------------------------------------------ loan
describe("calculateLoan", () => {
  const base: LoanInput = {
    vehiclePrice: 30000,
    downPayment: 5000,
    apr: 6,
    termMonths: 60,
  };

  it("computes the standard annuity payment", () => {
    const r = ok(calculateLoan(base));
    expect(r.amountFinanced).toBe(25000);
    expect(r.monthlyPayment).toBeCloseTo(483.3200382, 6);
    expect(r.totalInterest).toBeCloseTo(483.3200382 * 60 - 25000, 4);
    expect(r.totalCostOfVehicle).toBeCloseTo(483.3200382 * 60 + 5000, 4);
    expect(r.schedule).toHaveLength(5);
    expect(r.schedule.at(-1)?.endingBalance).toBe(0);
    const principalSum = r.schedule.reduce((a, y) => a + y.principal, 0);
    expect(principalSum).toBeCloseTo(25000, 4);
  });

  it("matches a published reference: 20,000 at 4.9% for 72 months ≈ 321.17", () => {
    const r = ok(
      calculateLoan({
        ...base,
        vehiclePrice: 20000,
        downPayment: 0,
        apr: 4.9,
        termMonths: 72,
      }),
    );
    expect(r.monthlyPayment).toBeCloseTo(321.17, 2);
  });

  it("handles 0% APR", () => {
    const r = ok(
      calculateLoan({
        ...base,
        vehiclePrice: 12000,
        downPayment: 0,
        apr: 0,
        termMonths: 48,
      }),
    );
    expect(r.monthlyPayment).toBe(250);
    expect(r.totalInterest).toBeCloseTo(0, 10);
  });

  it("rejects a down payment above the price, but allows one equal to it", () => {
    expect(errorFields(calculateLoan({ ...base, downPayment: 31000 }))).toEqual(["downPayment"]);
    expect(ok(calculateLoan({ ...base, downPayment: 30000 })).monthlyPayment).toBe(0);
  });

  it("rejects decimal, zero or missing terms and negative APR", () => {
    expect(errorFields(calculateLoan({ ...base, termMonths: 36.5 }))).toEqual(["termMonths"]);
    expect(errorFields(calculateLoan({ ...base, termMonths: 0 }))).toEqual(["termMonths"]);
    expect(errorFields(calculateLoan({ ...base, apr: -1 }))).toEqual(["apr"]);
    expect(errorFields(calculateLoan({ ...base, apr: undefined }))).toEqual(["apr"]);
  });
});

// ------------------------------------------------------------ maintenance
describe("calculateMaintenance", () => {
  const item = (
    id: MaintenanceItemInput["id"],
    patch: Partial<MaintenanceItemInput>,
  ): MaintenanceItemInput => ({
    id,
    cost: undefined,
    basis: "months",
    frequencyMonths: undefined,
    intervalDistance: undefined,
    ...patch,
  });
  const base: MaintenanceInput = {
    annualDistance: 15000,
    distanceUnit: "km",
    items: [
      item("oil", { cost: 80, basis: "months", frequencyMonths: 6 }),
      item("tyres", { cost: 800, basis: "distance", intervalDistance: 40000 }),
      item("repairs", { cost: 500, basis: "annual" }),
      item("battery", {}),
    ],
  };

  it("annualises month-based, distance-based and annual items", () => {
    const r = ok(calculateMaintenance(base));
    const byId = Object.fromEntries(r.lines.map((l) => [l.id, l.annual]));
    expect(byId.oil).toBeCloseTo(160, 10);
    expect(byId.tyres).toBeCloseTo(300, 10);
    expect(byId.repairs).toBe(500);
    expect(r.annualBudget).toBeCloseTo(960, 10);
    expect(r.monthlyBudget).toBeCloseTo(80, 10);
    expect(r.emptyItems).toEqual(["battery"]);
    expect(r.notIncluded).toEqual([]);
  });

  it("excludes distance-based items when annual distance is missing", () => {
    const r = ok(calculateMaintenance({ ...base, annualDistance: undefined }));
    expect(r.notIncluded).toEqual([{ id: "tyres", reason: "missing_annual_distance" }]);
    expect(r.annualBudget).toBeCloseTo(660, 10);
  });

  it("works with miles consistently", () => {
    const r = ok(
      calculateMaintenance({
        annualDistance: 12000,
        distanceUnit: "mi",
        items: [item("tyres", { cost: 900, basis: "distance", intervalDistance: 36000 })],
      }),
    );
    expect(r.annualBudget).toBeCloseTo(300, 8);
  });

  it("requires a frequency for an item with a cost", () => {
    expect(
      errorFields(
        calculateMaintenance({
          ...base,
          items: [item("brakes", { cost: 300, basis: "months", frequencyMonths: undefined })],
        }),
      ),
    ).toEqual(["brakes.frequencyMonths"]);
    expect(
      errorFields(
        calculateMaintenance({
          ...base,
          items: [item("brakes", { cost: 300, basis: "distance", intervalDistance: 0 })],
        }),
      ),
    ).toEqual(["brakes.intervalDistance"]);
  });

  it("returns a zero budget when nothing is entered", () => {
    const r = ok(
      calculateMaintenance({ annualDistance: undefined, distanceUnit: "km", items: [] }),
    );
    expect(r.annualBudget).toBe(0);
  });
});

// -------------------------------------------------------------------- EV
describe("calculateEv", () => {
  const base: EvInput = {
    distance: 1000,
    distanceUnit: "km",
    efficiency: 18,
    efficiencyUnit: "kWh/100km",
    pricePerKWh: 0.25,
    chargingLossPercent: 10,
    compare: false,
    fuelConsumption: undefined,
    fuelConsumptionUnit: "L/100km",
    fuelPrice: undefined,
    fuelPriceVolumeUnit: "L",
  };

  it("applies charging losses to grid energy", () => {
    const r = ok(calculateEv(base));
    expect(r.energyAtBattery).toBeCloseTo(180, 10);
    expect(r.energyFromGrid).toBeCloseTo(200, 10);
    expect(r.chargingLossEnergy).toBeCloseTo(20, 10);
    expect(r.chargingCost).toBeCloseTo(50, 10);
    expect(r.costPer100Km).toBeCloseTo(5, 10);
  });

  it("adds nothing to a figure measured at the wall", () => {
    const r = ok(calculateEv({ ...base, chargingLossPercent: 0 }));
    expect(r.energyFromGrid).toBeCloseTo(180, 10);
  });

  it("converts mi/kWh efficiency", () => {
    const r = ok(
      calculateEv({
        ...base,
        distance: 400,
        distanceUnit: "mi",
        efficiency: 4,
        efficiencyUnit: "mi/kWh",
        chargingLossPercent: 0,
        pricePerKWh: 0.15,
      }),
    );
    // 400 mi / 4 mi/kWh = 100 kWh × 0.15 = 15
    expect(r.energyAtBattery).toBeCloseTo(100, 8);
    expect(r.chargingCost).toBeCloseTo(15, 8);
  });

  it("compares with a petrol vehicle using user-entered data", () => {
    const r = ok(
      calculateEv({
        ...base,
        compare: true,
        fuelConsumption: 7,
        fuelPrice: 1.8,
      }),
    );
    expect(r.comparison?.fuelLitres).toBeCloseTo(70, 10);
    expect(r.comparison?.fuelCost).toBeCloseTo(126, 10);
    expect(r.comparison?.savings).toBeCloseTo(76, 10);
  });

  it("averages the price of charging at home and at stations", () => {
    const station = { price: 0.3, homeShare: 80 };
    const r = ok(calculateEv({ ...base, pricePerKWh: 0.1, station }));
    // 0.1 × 80% + 0.3 × 20%
    expect(r.pricePerKWh).toBeCloseTo(0.14, 10);
    expect(r.chargingCost).toBeCloseTo(28, 10);
    expect(
      errorFields(calculateEv({ ...base, station: { price: undefined, homeShare: 101 } })),
    ).toEqual(["stationPrice", "homeShare"]);
  });

  it("says when the dearer EV has earned back its price", () => {
    const input = { ...base, compare: true, fuelConsumption: 7, fuelPrice: 1.8 };
    const payback = (more: Partial<EvInput>) =>
      ok(calculateEv({ ...input, ...more })).comparison?.payback;
    // 12.60 − 5.00 per 100 km, so 76 a month over 1000 km.
    const month = { monthlyDistance: 1000 };
    expect(payback({ ...month, priceDifference: 3040 })?.months).toBe(40);
    expect(payback({ ...month, priceDifference: 3041 })?.months).toBe(41);
    expect(payback({ ...month, priceDifference: 3040 })?.monthlySavings).toBeCloseTo(76, 10);
    expect(payback({ ...month, priceDifference: 3040, pricePerKWh: 2 })?.months).toBeUndefined();
    expect(payback({ ...month, priceDifference: 0 })).toBeUndefined();
    expect(payback(month)).toBeUndefined();
    expect(errorFields(calculateEv({ ...input, priceDifference: 3040 }))).toEqual([
      "monthlyDistance",
    ]);
  });

  it("requires comparison inputs only when comparing", () => {
    expect(errorFields(calculateEv({ ...base, compare: true }))).toEqual([
      "fuelConsumption",
      "fuelPrice",
    ]);
  });
});
