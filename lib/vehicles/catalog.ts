import makesFile from "./makes.json";

/** `premium` is petrol for which the manufacturer specifies a higher octane. */
export type VehicleFuel = "petrol" | "premium" | "diesel" | "electric";
export type DrivingMix = "combined" | "city" | "highway";

export interface VehicleVariant {
  label: string;
  fuel: VehicleFuel;
  /**
   * L/100 km, or kWh/100 km (from the wall) for electric cars. Empty when no figure is
   * known; some cars only have a combined one.
   */
  consumption: Partial<Record<DrivingMix, number>>;
  /** Plug-in hybrid: figures describe driving on petrol after the battery is used up. */
  plugIn: boolean;
  /** US test, or declared by the manufacturer. Undefined without figures. */
  source: "us-test" | "declared" | undefined;
}

export interface Vehicle extends VehicleVariant {
  make: string;
  model: string;
  /** Empty for a car listed without model years. */
  year: string;
}

/** Label, fuel, combined, city, highway (0 = unknown), plug-in, not from the US dataset. */
type RawVariant = [string, VehicleFuel, number, number, number, (0 | 1)?, 1?];
/** Year key for models listed without years, or for years the US dataset does not have. */
export const ALL_YEARS = "all";
/** model → year → variants, as written by scripts/build-vehicles.mjs and add-vehicles.mjs. */
export type MakeCatalog = Record<string, Record<string, RawVariant[]>>;

export const MAKES: readonly { name: string; slug: string }[] = makesFile.makes;
export const CATALOG_YEARS = { from: makesFile.minYear, to: makesFile.maxYear };

export function variantsOf(catalog: MakeCatalog, model: string, year: string): VehicleVariant[] {
  return (catalog[model]?.[year] ?? []).map(
    ([label, fuel, combined, city, highway, plugIn, added]) => ({
      label,
      fuel,
      consumption: {
        ...(combined && { combined }),
        ...(city && { city }),
        ...(highway && { highway }),
      },
      plugIn: plugIn === 1,
      source: !combined ? undefined : added ? "declared" : "us-test",
    }),
  );
}

export function yearsOf(catalog: MakeCatalog, model: string): string[] {
  const order = (year: string) => (year === ALL_YEARS ? 0 : Number(year));
  return Object.keys(catalog[model] ?? {}).sort((a, b) => order(b) - order(a));
}

/** Keeps only models/years that have a variant of the requested kind. */
export function filterCatalog(
  catalog: MakeCatalog,
  kind: "any" | "fuel" | "electric",
): MakeCatalog {
  if (kind === "any") return catalog;
  const out: MakeCatalog = {};
  for (const [model, years] of Object.entries(catalog)) {
    for (const [year, variants] of Object.entries(years)) {
      const kept = variants.filter((v) => (v[1] === "electric") === (kind === "electric"));
      if (kept.length) (out[model] ??= {})[year] = kept;
    }
  }
  return out;
}

/** Engine size from a label such as "2.0 L, 4 cyl, turbo". Makers round it: 2.0 L is often 1998 cm³. */
export function engineCcOf(label: string): number | undefined {
  const litres = /^(\d+(?:\.\d+)?) L\b/.exec(label)?.[1];
  return litres === undefined ? undefined : Math.round(Number(litres) * 1000);
}

export function vehicleName(v: Vehicle): string {
  return `${v.make} ${v.model} ${v.year}`.trim();
}

const cache = new Map<string, Promise<MakeCatalog>>();

/** Downloads one make's static data file. Failed downloads are not cached. */
export function loadMake(slug: string): Promise<MakeCatalog> {
  const cached = cache.get(slug);
  if (cached) return cached;
  const base = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/$/, "") ?? "";
  const request = fetch(`${base}/data/vehicles/${slug}.json`).then((res) => {
    if (!res.ok) throw new Error(`Vehicle data request failed (${res.status})`);
    return res.json() as Promise<MakeCatalog>;
  });
  cache.set(slug, request);
  request.catch(() => cache.delete(slug));
  return request;
}
