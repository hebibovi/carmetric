import makesFile from "./makes.json";

/** `premium` is petrol for which the manufacturer specifies a higher octane. */
export type VehicleFuel = "petrol" | "premium" | "diesel" | "electric";
export type DrivingMix = "combined" | "city" | "highway";

export interface VehicleVariant {
  label: string;
  fuel: VehicleFuel;
  /** L/100 km, or kWh/100 km (from the wall) for electric cars. */
  consumption: Record<DrivingMix, number>;
  /** Plug-in hybrid: figures describe driving on petrol after the battery is used up. */
  plugIn: boolean;
}

export interface Vehicle extends VehicleVariant {
  make: string;
  model: string;
  year: string;
}

type RawVariant = [string, VehicleFuel, number, number, number, 1?];
/** model → year → variants, as written by scripts/build-vehicles.mjs. */
export type MakeCatalog = Record<string, Record<string, RawVariant[]>>;

export const MAKES: readonly { name: string; slug: string }[] = makesFile.makes;
export const CATALOG_YEARS = { from: makesFile.minYear, to: makesFile.maxYear };

export function variantsOf(catalog: MakeCatalog, model: string, year: string): VehicleVariant[] {
  return (catalog[model]?.[year] ?? []).map(([label, fuel, combined, city, highway, plugIn]) => ({
    label,
    fuel,
    consumption: { combined, city, highway },
    plugIn: plugIn === 1,
  }));
}

export function yearsOf(catalog: MakeCatalog, model: string): string[] {
  return Object.keys(catalog[model] ?? {}).sort((a, b) => Number(b) - Number(a));
}

export function vehicleName(v: Vehicle): string {
  return `${v.make} ${v.model} ${v.year}`;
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
