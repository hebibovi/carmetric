import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { CarAnswer } from "@/lib/constants/answers";
import { AZN_FUEL_PRICES } from "@/lib/constants/fuel-prices";
import { ALL_YEARS, type MakeCatalog, type VehicleVariant, variantsOf, yearsOf } from "./catalog";

/** Model years shown on a car's page, counted back from the last one with figures. */
const YEARS_SHOWN = 12;

interface EngineYears {
  from: number;
  to: number;
  variant: VehicleVariant;
}

export interface CarFigures {
  year: string;
  /** Its place in the list of that year, for a link to the calculator. */
  index: number;
  variant: VehicleVariant;
  litres: number;
  /** Engines with an automatic gearbox, the newest first; equal years are taken together. */
  rows: EngineYears[];
}

const price = (id: "ai92" | "ai95" | "diesel") =>
  AZN_FUEL_PRICES.items.find((p) => p.id === id)!.pricePerLitre;

/** Price per litre of what the engine runs on. */
export function literPrice(variant: VehicleVariant): number {
  return price(variant.fuel === "diesel" ? "diesel" : variant.fuel === "premium" ? "ai95" : "ai92");
}

/** The plain engine comes first: no turbo, then the smallest. */
const size = (v: VehicleVariant) =>
  (parseFloat(v.label) || 100) + (/\bturbo\b/.test(v.label) ? 1000 : 0);
const same = (a: VehicleVariant, b: VehicleVariant) =>
  a.label === b.label &&
  a.fuel === b.fuel &&
  a.consumption.combined === b.consumption.combined &&
  a.consumption.city === b.consumption.city &&
  a.consumption.highway === b.consumption.highway;

/** Only for pages that are made when the site is built: reads the data files themselves. */
export function carFigures({ make, model, name }: CarAnswer): CarFigures {
  const file = join(process.cwd(), "public/data/vehicles", `${make}.json`);
  const catalog = JSON.parse(readFileSync(file, "utf8")) as MakeCatalog;
  const usual = (year: string) =>
    variantsOf(catalog, model, year).filter(
      (v) => v.source === "us-test" && !/\bmanual\b/.test(v.label),
    );
  const years = yearsOf(catalog, model)
    .filter((y) => y !== ALL_YEARS && usual(y).length > 0)
    .slice(0, YEARS_SHOWN);
  if (!years.length) throw new Error(`No figures for ${name}`);

  const rows: EngineYears[] = [];
  for (const year of years.map(Number)) {
    for (const variant of usual(String(year))) {
      const newer = rows.find((r) => r.from === year + 1 && same(r.variant, variant));
      if (newer) newer.from = year;
      else rows.push({ from: year, to: year, variant });
    }
  }
  const [year] = years;
  const variant = usual(year).reduce((a, b) => (size(b) < size(a) ? b : a));
  return {
    year,
    variant,
    index: variantsOf(catalog, model, year).findIndex((v) => same(v, variant)),
    litres: variant.consumption.combined!,
    rows,
  };
}
