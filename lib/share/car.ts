import {
  ALL_YEARS,
  filterCatalog,
  loadMake,
  MAKES,
  type Vehicle,
  variantsOf,
} from "@/lib/vehicles/catalog";
import type { PickedCar, SharedCar } from "./link";

const NO_CAR: PickedCar = { make: "", model: "", year: "", variant: "", engine: "" };

/** Finds the car of a link in the list, as far as it is there. */
export async function findCar(
  car: PickedCar,
  kind: SharedCar["kind"],
): Promise<{ picked: PickedCar; vehicle: Vehicle | null }> {
  const make = MAKES.find((m) => m.slug === car.make);
  if (!make) return { picked: NO_CAR, vehicle: null };
  const onlyMake = { picked: { ...NO_CAR, make: make.slug }, vehicle: null };
  let catalog;
  try {
    catalog = filterCatalog(await loadMake(make.slug), kind);
  } catch {
    return onlyMake;
  }
  const { model, year, engine } = car;
  if (!Object.hasOwn(catalog, model)) return onlyMake;
  if (!Object.hasOwn(catalog[model], year)) {
    return { picked: { ...onlyMake.picked, model }, vehicle: null };
  }
  const variants = variantsOf(catalog, model, year);
  const at = car.variant === "" ? -1 : Number(car.variant);
  const index =
    at < 0 || variants[at]?.label === engine ? at : variants.findIndex((v) => v.label === engine);
  const picked = { make: make.slug, model, year, variant: "", engine: "" };
  const found = variants[index];
  if (!found) return { picked, vehicle: null };
  return {
    picked: { ...picked, variant: String(index), engine },
    vehicle: { ...found, make: make.name, model, year: year === ALL_YEARS ? "" : year },
  };
}
