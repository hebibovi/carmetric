import { describe, expect, it } from "vitest";
import { calculateFuel, type FuelInput } from "@/lib/calculations/fuel";
import { calculateTrip, type TripInput } from "@/lib/calculations/trip";
import { calculateOwnership, type OwnershipInput } from "@/lib/calculations/ownership";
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

// ------------------------------------------------------------------ trip
describe("calculateTrip", () => {
  const base: TripInput = {
    distance: 200,
    distanceUnit: "km",
    returnJourney: true,
    consumption: 5,
    consumptionUnit: "L/100km",
    fuelPrice: 2,
    priceVolumeUnit: "L",
    tolls: 10,
    parking: 15,
    otherCosts: 5,
    travellers: 2,
  };

  it("doubles the distance for a return journey and splits the cost", () => {
    const r = ok(calculateTrip(base));
    expect(r.tripDistance).toBe(400);
    expect(r.fuelLitres).toBeCloseTo(20, 10);
    expect(r.fuelCost).toBeCloseTo(40, 10);
    expect(r.additionalCosts).toBe(30);
    expect(r.totalTripCost).toBeCloseTo(70, 10);
    expect(r.costPerPerson).toBeCloseTo(35, 10);
    expect(r.costPerDistanceUnit).toBeCloseTo(0.175, 10);
  });

  it("uses the distance as entered when not a return journey", () => {
    const r = ok(calculateTrip({ ...base, returnJourney: false }));
    expect(r.tripDistance).toBe(200);
    expect(r.fuelCost).toBeCloseTo(20, 10);
  });

  it("treats empty extras as zero and travellers as one", () => {
    const r = ok(
      calculateTrip({
        ...base,
        tolls: undefined,
        parking: undefined,
        otherCosts: undefined,
        travellers: undefined,
      }),
    );
    expect(r.additionalCosts).toBe(0);
    expect(r.travellers).toBe(1);
    expect(r.costPerPerson).toBeCloseTo(r.totalTripCost, 10);
  });

  it("works in miles", () => {
    const r = ok(
      calculateTrip({
        ...base,
        distance: 100,
        distanceUnit: "mi",
        consumption: 25,
        consumptionUnit: "mpg",
        fuelPrice: 4,
        priceVolumeUnit: "gal",
        tolls: 0,
        parking: 0,
        otherCosts: 0,
        travellers: 1,
      }),
    );
    // 200 mi / 25 MPG = 8 gal × 4 = 32
    expect(r.fuelGallons).toBeCloseTo(8, 5);
    expect(r.totalTripCost).toBeCloseTo(32, 4);
    expect(r.costPerDistanceUnit).toBeCloseTo(0.16, 5);
  });

  it("rejects decimal or zero travellers and negative tolls", () => {
    expect(errorFields(calculateTrip({ ...base, travellers: 1.5 }))).toEqual(["travellers"]);
    expect(errorFields(calculateTrip({ ...base, travellers: 0 }))).toEqual(["travellers"]);
    expect(errorFields(calculateTrip({ ...base, tolls: -5 }))).toEqual(["tolls"]);
  });
});

// ------------------------------------------------------------- ownership
describe("calculateOwnership", () => {
  const base: OwnershipInput = {
    annualDistance: 15000,
    distanceUnit: "km",
    consumption: 7,
    consumptionUnit: "L/100km",
    fuelPrice: 1.5,
    priceVolumeUnit: "L",
    insurancePerYear: 900,
    taxPerYear: 300,
    maintenancePerYear: 600,
    parkingPerMonth: 50,
    financePerMonth: 400,
    otherPerYear: 200,
    purchasePrice: undefined,
    resaleValue: undefined,
    ownershipYears: undefined,
    oneTimeFees: undefined,
  };

  it("computes operating costs without depreciation", () => {
    const r = ok(calculateOwnership(base));
    expect(r.annualFuelCost).toBeCloseTo(1575, 8);
    expect(r.annualRunningCost).toBeCloseTo(4175, 8);
    expect(r.annualOperatingCost).toBeCloseTo(8975, 8);
    expect(r.monthlyOperatingCost).toBeCloseTo(747.9166667, 6);
    expect(r.depreciationIncluded).toBe(false);
    expect(r.monthlyDepreciation).toBeUndefined();
    expect(r.cashFlow.annual).toBeCloseTo(8975, 8);
    // Economic view excludes loan cash flow.
    expect(r.economic.annual).toBeCloseTo(4175, 8);
    expect(r.economic.lines.some((l) => l.category === "finance")).toBe(false);
    expect(r.fuelShareOfCashFlow).toBeCloseTo(1575 / 8975, 10);
    expect(r.cashFlow.costPerDistanceUnit).toBeCloseTo(8975 / 15000, 10);
  });

  it("adds depreciation and allocated fees to the right views", () => {
    const r = ok(
      calculateOwnership({
        ...base,
        purchasePrice: 30000,
        resaleValue: 15000,
        ownershipYears: 5,
        oneTimeFees: 1200,
      }),
    );
    expect(r.monthlyDepreciation).toBeCloseTo(250, 10);
    expect(r.monthlyOneTimeFees).toBeCloseTo(20, 10);
    expect(r.cashFlow.annual).toBeCloseTo(9215, 8);
    expect(r.cashFlow.lines.some((l) => l.category === "depreciation")).toBe(false);
    expect(r.economic.annual).toBeCloseTo(7415, 8);
    expect(r.economic.lines.some((l) => l.category === "finance")).toBe(false);
    const shares = r.economic.lines.reduce((acc, l) => acc + l.share, 0);
    expect(shares).toBeCloseTo(1, 10);
  });

  it("warns but allows resale above purchase price", () => {
    const out = calculateOwnership({
      ...base,
      purchasePrice: 20000,
      resaleValue: 25000,
      ownershipYears: 2,
    });
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.result.appreciation).toBe(true);
      expect(out.result.monthlyDepreciation).toBeCloseTo(-5000 / 24, 10);
    }
    expect(out.warnings.map((w) => w.field)).toContain("resaleValue");
  });

  it("requires an ownership period when purchase details are given", () => {
    expect(errorFields(calculateOwnership({ ...base, purchasePrice: 30000 }))).toEqual([
      "ownershipYears",
    ]);
    expect(
      errorFields(calculateOwnership({ ...base, oneTimeFees: 500, ownershipYears: 0 })),
    ).toEqual(["ownershipYears"]);
  });

  it("rejects negative costs", () => {
    expect(errorFields(calculateOwnership({ ...base, insurancePerYear: -1 }))).toEqual([
      "insurancePerYear",
    ]);
  });
});

// ------------------------------------------------------------------ loan
describe("calculateLoan", () => {
  const base: LoanInput = {
    vehiclePrice: 30000,
    downPayment: 5000,
    tradeInValue: 2000,
    fees: 500,
    financeFees: true,
    apr: 6,
    termMonths: 60,
    extraMonthlyPayment: undefined,
  };

  it("computes the standard annuity payment", () => {
    const r = ok(calculateLoan(base));
    expect(r.amountFinanced).toBe(23500);
    expect(r.monthlyPayment).toBeCloseTo(454.3208359, 6);
    expect(r.totalScheduledPayments).toBeCloseTo(454.3208359 * 60, 4);
    expect(r.totalInterest).toBeCloseTo(3759.2501565, 4);
    expect(r.upfrontFees).toBe(0);
    expect(r.schedule).toHaveLength(5);
    expect(r.schedule.at(-1)?.endingBalance).toBe(0);
    const principalSum = r.schedule.reduce((a, y) => a + y.principal, 0);
    expect(principalSum).toBeCloseTo(23500, 4);
  });

  it("matches a published reference: 20,000 at 4.9% for 72 months ≈ 321.17", () => {
    const r = ok(
      calculateLoan({
        ...base,
        vehiclePrice: 20000,
        downPayment: 0,
        tradeInValue: 0,
        fees: 0,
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
        tradeInValue: 0,
        fees: 0,
        apr: 0,
        termMonths: 48,
      }),
    );
    expect(r.monthlyPayment).toBe(250);
    expect(r.totalInterest).toBeCloseTo(0, 10);
  });

  it("separates upfront fees from the amount financed", () => {
    const r = ok(calculateLoan({ ...base, financeFees: false }));
    expect(r.amountFinanced).toBe(23000);
    expect(r.upfrontFees).toBe(500);
    expect(r.upfrontCash).toBe(5500);
  });

  it("estimates payoff with extra payments separately from the schedule", () => {
    const r = ok(calculateLoan({ ...base, extraMonthlyPayment: 100 }));
    expect(r.monthlyPayment).toBeCloseTo(454.3208359, 6);
    expect(r.extra?.payoffMonths).toBe(48);
    expect(r.extra?.totalInterest).toBeCloseTo(2976.3398326, 4);
    expect(r.extra?.monthsSaved).toBe(12);
    expect(r.extra?.interestSaved).toBeCloseTo(3759.2501565 - 2976.3398326, 4);
  });

  it("rejects a negative amount financed and excessive down payment", () => {
    expect(errorFields(calculateLoan({ ...base, downPayment: 31000 }))).toEqual(["downPayment"]);
    expect(
      errorFields(calculateLoan({ ...base, downPayment: 20000, tradeInValue: 15000 })),
    ).toEqual(["tradeInValue"]);
  });

  it("allows a down payment equal to price plus financed fees", () => {
    const out = calculateLoan({ ...base, downPayment: 30500, tradeInValue: 0 });
    expect(out.ok).toBe(true);
    if (out.ok) expect(out.result.monthlyPayment).toBe(0);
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
    pricingMode: "single",
    pricePerKWh: 0.25,
    homePrice: undefined,
    publicPrice: undefined,
    homeSharePercent: undefined,
    chargingLossPercent: 10,
    sessionEnergyKWh: undefined,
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

  it("treats empty charging loss as 0%", () => {
    const r = ok(calculateEv({ ...base, chargingLossPercent: undefined }));
    expect(r.energyFromGrid).toBeCloseTo(180, 10);
  });

  it("splits home and public charging", () => {
    const r = ok(
      calculateEv({
        ...base,
        pricingMode: "split",
        homePrice: 0.2,
        publicPrice: 0.5,
        homeSharePercent: 70,
      }),
    );
    expect(r.homeEnergy).toBeCloseTo(140, 10);
    expect(r.publicEnergy).toBeCloseTo(60, 10);
    expect(r.homeCost).toBeCloseTo(28, 10);
    expect(r.publicCost).toBeCloseTo(30, 10);
    expect(r.chargingCost).toBeCloseTo(58, 10);
    expect(r.effectivePricePerKWh).toBeCloseTo(0.29, 10);
  });

  it("handles 0% and 100% home share", () => {
    const split = { ...base, pricingMode: "split" as const, homePrice: 0.2, publicPrice: 0.5 };
    expect(ok(calculateEv({ ...split, homeSharePercent: 100 })).chargingCost).toBeCloseTo(40, 10);
    expect(ok(calculateEv({ ...split, homeSharePercent: 0 })).chargingCost).toBeCloseTo(100, 10);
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

  it("computes a single charging session", () => {
    const r = ok(calculateEv({ ...base, sessionEnergyKWh: 45 }));
    expect(r.session?.energyFromGrid).toBeCloseTo(50, 10);
    expect(r.session?.cost).toBeCloseTo(12.5, 10);
    expect(r.session?.rangeKm).toBeCloseTo(250, 10);
  });

  it("validates charging loss and share ranges", () => {
    expect(errorFields(calculateEv({ ...base, chargingLossPercent: 100 }))).toEqual([
      "chargingLossPercent",
    ]);
    expect(errorFields(calculateEv({ ...base, chargingLossPercent: -1 }))).toEqual([
      "chargingLossPercent",
    ]);
    expect(
      errorFields(
        calculateEv({
          ...base,
          pricingMode: "split",
          homePrice: 0.2,
          publicPrice: 0.5,
          homeSharePercent: 120,
        }),
      ),
    ).toEqual(["homeSharePercent"]);
    const warn = calculateEv({ ...base, chargingLossPercent: 40 });
    expect(warn.ok).toBe(true);
    expect(warn.warnings.map((w) => w.field)).toContain("chargingLossPercent");
  });

  it("requires comparison inputs only when comparing", () => {
    expect(errorFields(calculateEv({ ...base, compare: true }))).toEqual([
      "fuelConsumption",
      "fuelPrice",
    ]);
  });
});
