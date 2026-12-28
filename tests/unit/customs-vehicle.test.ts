import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ageOfModelYear,
  calculateCustoms,
  clearanceFeeFor,
  type CustomsInput,
  exciseForEngine,
} from "@/lib/calculations/customs";
import { calculateVehicleTrip } from "@/lib/calculations/vehicle";
import {
  ALL_YEARS,
  engineCcOf,
  type MakeCatalog,
  MAKES,
  variantsOf,
  yearsOf,
} from "@/lib/vehicles/catalog";

const base: CustomsInput = {
  carPrice: 12000,
  shipping: 1500,
  priceCurrency: "USD",
  engineCc: 2000,
  fuel: "petrol",
  age: "from4To7",
  freeTradeOrigin: false,
};
function customs(change: Partial<CustomsInput> = {}) {
  const out = calculateCustoms({ ...base, ...change });
  if (!out.ok) throw new Error(JSON.stringify(out.errors));
  return out.result;
}

describe("customs", () => {
  it("adds up a five-year-old 2.0 petrol car", () => {
    const r = customs();
    expect(r.customsValue).toBeCloseTo(22950);
    expect(r.duty).toBeCloseTo(4080);
    expect(r.excise).toBeCloseTo(600);
    expect(r.vat).toBeCloseTo(5000.4);
    // 120 clearance + 30 certificate + 35.40 electronic service + 400 utilisation
    expect(r.totalCharges).toBeCloseTo(10265.8);
    expect(r.landedCost).toBeCloseTo(33215.8);
  });

  it("switches duty bands just above 1500 cm³ and by age", () => {
    expect(customs({ engineCc: 1500 }).dutyUsdPerCc).toBe(0.7);
    expect(customs({ engineCc: 1501 }).dutyUsdPerCc).toBe(1.2);
    expect(customs({ engineCc: 1500, age: "upTo1" }).dutyUsdPerCc).toBe(0.4);
    expect(customs({ engineCc: 1501, age: "upTo1" }).dutyUsdPerCc).toBe(0.7);
    expect(customs({ engineCc: 1501, age: "from1To3" }).dutyUsdPerCc).toBe(1.2);
  });

  it.each([
    [2000, false, 600],
    [2500, false, 3100],
    [3000, true, 5600],
    [3500, false, 12100],
    [3500, true, 13100],
    [4500, false, 36100],
    [4500, true, 40600],
    [5500, false, 88600],
    [5500, true, 100600],
  ])("excise for %i cm³ (over 3 years: %s) is %i AZN", (cc, used, expected) => {
    expect(exciseForEngine(cc, used)).toBeCloseTo(expected);
  });

  it("applies the over-7 coefficients and utilisation fee", () => {
    expect(customs({ age: "over7" }).excise).toBeCloseTo(900);
    expect(customs({ age: "over7", fuel: "diesel" }).excise).toBeCloseTo(1200);
    expect(customs({ fuel: "diesel" }).excise).toBeCloseTo(600);
    expect(customs({ age: "over7" }).utilisationFee).toBe(700);
    expect(customs({ age: "from3To4" }).utilisationFee).toBe(0);
  });

  it("treats electric cars separately and needs no engine size", () => {
    const fresh = customs({ fuel: "electric", engineCc: undefined, age: "from1To3" });
    expect([fresh.duty, fresh.excise]).toEqual([0, 0]);
    expect(fresh.vat).toBeCloseTo((22950 + 120 + 30) * 0.18);
    expect(customs({ fuel: "electric", engineCc: undefined }).duty).toBeCloseTo(3442.5);
  });

  it("honours the free-trade exemption and manat prices", () => {
    expect(customs({ freeTradeOrigin: true }).duty).toBe(0);
    expect(customs({ priceCurrency: "AZN" }).customsValue).toBe(13500);
  });

  it("uses inclusive clearance fee tiers", () => {
    expect([1000, 1001, 10000, 50000, 50001, 500001, 2e6].map(clearanceFeeFor)).toEqual([
      15, 60, 60, 120, 200, 600, 1000,
    ]);
  });

  it("rejects a missing engine size and litres, and warns about a tiny engine", () => {
    expect(calculateCustoms({ ...base, engineCc: undefined }).ok).toBe(false);
    expect(calculateCustoms({ ...base, engineCc: 2 }).ok).toBe(false);
    expect(calculateCustoms({ ...base, engineCc: 400 }).warnings).toHaveLength(1);
  });
});

describe("vehicle trip", () => {
  const petrol = {
    fuel: "petrol" as const,
    consumption: { combined: 8, city: 10, highway: 6 },
  };
  const input = {
    vehicle: petrol,
    mix: "combined" as const,
    distance: 250,
    distanceUnit: "km" as const,
    energyPrice: 1.15,
  };

  it("computes fuel, cost and CO₂", () => {
    const out = calculateVehicleTrip(input);
    if (!out.ok) throw new Error("expected a result");
    expect(out.result.energyUsed).toBeCloseTo(20);
    expect(out.result.cost).toBeCloseTo(23);
    expect(out.result.tailpipeCo2Kg).toBeCloseTo(46.95, 1);
  });

  it("works without a price and follows the driving mix", () => {
    const out = calculateVehicleTrip({ ...input, mix: "city", energyPrice: undefined });
    if (!out.ok) throw new Error("expected a result");
    expect(out.result.energyUsed).toBeCloseTo(25);
    expect(out.result.cost).toBeUndefined();
  });

  it("needs a car and a distance", () => {
    expect(calculateVehicleTrip({ ...input, vehicle: null }).ok).toBe(false);
    expect(calculateVehicleTrip({ ...input, distance: undefined }).ok).toBe(false);
  });
  it("falls back to the combined figure, and needs at least that one", () => {
    const car = { fuel: "petrol" as const, consumption: { combined: 8 } };
    const out = calculateVehicleTrip({ ...input, vehicle: car, mix: "city" });
    expect(out.ok && out.result.consumption).toBe(8);
    expect(calculateVehicleTrip({ ...input, vehicle: { ...car, consumption: {} } }).ok).toBe(false);
  });
});

describe("vehicle data files", () => {
  it("has one valid file per make, with plausible figures", () => {
    const files = readdirSync("public/data/vehicles");
    expect(files.sort()).toEqual(MAKES.map((m) => `${m.slug}.json`).sort());
    const bad: string[] = [];
    for (const file of files) {
      const data = JSON.parse(readFileSync(`public/data/vehicles/${file}`, "utf8")) as MakeCatalog;
      for (const model of Object.keys(data)) {
        for (const year of yearsOf(data, model)) {
          for (const v of variantsOf(data, model, year)) {
            const max = v.fuel === "electric" ? 70 : 40;
            const min = v.fuel === "electric" ? 10 : 3.5;
            for (const n of Object.values(v.consumption)) {
              if (!(n >= min && n <= max)) bad.push(`${file} ${model} ${year} ${v.label}: ${n}`);
            }
          }
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("lists each model once, whatever the spelling", () => {
    for (const { slug } of MAKES) {
      const names = Object.keys(
        JSON.parse(readFileSync(`public/data/vehicles/${slug}.json`, "utf8")) as MakeCatalog,
      ).map((name) =>
        name
          .toLowerCase()
          .replace(/\+/g, "plus")
          .replace(/[^a-z0-9]/g, ""),
      );
      expect(new Set(names).size, slug).toBe(names.length);
    }
  });

  it("warns about a consumption no car has", () => {
    const input = {
      mix: "combined" as const,
      distance: 100,
      distanceUnit: "km" as const,
      energyPrice: 1,
    };
    const car = { fuel: "petrol" as const, consumption: { combined: 500 } };
    expect(calculateVehicleTrip({ ...input, vehicle: car }).warnings).toHaveLength(1);
    const ev = { fuel: "electric" as const, consumption: { combined: 2 } };
    expect(calculateVehicleTrip({ ...input, vehicle: ev }).warnings).toHaveLength(1);
  });

  it("lists Chinese makes, with the source of each figure", () => {
    const read = (slug: string) =>
      JSON.parse(readFileSync(`public/data/vehicles/${slug}.json`, "utf8")) as MakeCatalog;
    expect(variantsOf(read("byd"), "Destroyer 05", ALL_YEARS)[0]).toMatchObject({
      consumption: { combined: 4.6 },
      plugIn: true,
      source: "declared",
    });
    expect(variantsOf(read("changan"), "UNI-S", ALL_YEARS)[0]).toMatchObject({
      consumption: {},
      source: undefined,
    });
    // No engines a car was never sold with.
    const engines = (slug: string, model: string, year: string) =>
      variantsOf(read(slug), model, year).map((v) => v.label);
    expect(engines("tesla", "Model Y RWD", "2024")).toEqual(["electric"]);
    expect(engines("toyota", "Camry", "2024")).toEqual(["petrol"]);
    expect(engines("toyota", "Sienna AWD", "2024")).toEqual(["hybrid"]);
    expect(engines("volvo", "XC90 T8 AWD Recharge", "2024")).toEqual(["plug-in hybrid"]);
    expect(yearsOf(read("suzuki"), "Swift").at(-1)).toBe(ALL_YEARS);
  });
});

describe("car list", () => {
  const dir = "public/data/vehicles";
  const lists = readdirSync(dir).map(
    (file) => JSON.parse(readFileSync(`${dir}/${file}`, "utf8")) as MakeCatalog,
  );

  it("does not repeat a car without figures for each wheel size", () => {
    const names = lists.flatMap((list) =>
      Object.keys(list).filter((model) =>
        Object.values(list[model]).every((variants) => variants.every((v) => !v[2])),
      ),
    );
    expect(names.length).toBeGreaterThan(1000);
    expect(names.filter((n) => /\d\d ?in(ch)?\b|\bwheels?\b|\btires?\b/i.test(n))).toEqual([]);
  });
});

describe("taking a car into the customs form", () => {
  it("reads the engine size from the label", () => {
    expect(engineCcOf("2.0 L, 4 cyl, turbo")).toBe(2000);
    expect(engineCcOf("1.5 L, 4 cyl, plug-in hybrid")).toBe(1500);
    expect(engineCcOf("petrol")).toBeUndefined();
  });
  it("puts a model year in its age group", () => {
    const today = new Date(2026, 11, 28);
    const groups = [2027, 2026, 2024, 2023, 2020, 2019].map((y) => ageOfModelYear(y, today));
    expect(groups).toEqual(["upTo1", "upTo1", "from1To3", "from3To4", "from4To7", "over7"]);
  });
});
