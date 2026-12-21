/**
 * Centralised unit conversions.
 *
 * Base units used by every calculation module:
 *   distance → kilometres, fuel volume → litres, fuel consumption → L/100 km,
 *   energy → kWh, EV efficiency → kWh/100 km.
 *
 * MPG always means US MPG. Imperial MPG is intentionally not supported in the MVP.
 */

export const LITRES_PER_US_GALLON = 3.785411784;
export const KM_PER_MILE = 1.609344;
/** L/100 km ⇄ US MPG factor (100 × 3.785411784 / 1.609344). */
export const MPG_US_FACTOR = 235.214583;

export type DistanceUnit = "km" | "mi";
export type VolumeUnit = "L" | "gal";
export type ConsumptionUnit = "L/100km" | "km/L" | "mpg";
export type EvEfficiencyUnit = "kWh/100km" | "km/kWh" | "mi/kWh" | "kWh/100mi";
export type UnitSystem = "metric" | "us";

export const DISTANCE_UNITS: readonly DistanceUnit[] = ["km", "mi"];
export const VOLUME_UNITS: readonly VolumeUnit[] = ["L", "gal"];
export const CONSUMPTION_UNITS: readonly ConsumptionUnit[] = ["L/100km", "km/L", "mpg"];
export const EV_EFFICIENCY_UNITS: readonly EvEfficiencyUnit[] = [
  "kWh/100km",
  "km/kWh",
  "mi/kWh",
  "kWh/100mi",
];

export const UNIT_LABELS = {
  km: "km",
  mi: "mi",
  L: "litres",
  gal: "US gallons",
  "L/100km": "L/100 km",
  "km/L": "km/L",
  mpg: "MPG (US)",
  "kWh/100km": "kWh/100 km",
  "km/kWh": "km/kWh",
  "mi/kWh": "mi/kWh",
  "kWh/100mi": "kWh/100 mi",
} as const satisfies Record<DistanceUnit | VolumeUnit | ConsumptionUnit | EvEfficiencyUnit, string>;

export const UNIT_SHORT = {
  km: "km",
  mi: "mi",
  L: "L",
  gal: "gal",
} as const satisfies Record<DistanceUnit | VolumeUnit, string>;

// ---------------------------------------------------------------- distance

export function toKm(value: number, unit: DistanceUnit): number {
  return unit === "mi" ? value * KM_PER_MILE : value;
}

export function fromKm(km: number, unit: DistanceUnit): number {
  return unit === "mi" ? km / KM_PER_MILE : km;
}

export function convertDistance(value: number, from: DistanceUnit, to: DistanceUnit): number {
  return from === to ? value : fromKm(toKm(value, from), to);
}

// ------------------------------------------------------------------ volume

export function toLitres(value: number, unit: VolumeUnit): number {
  return unit === "gal" ? value * LITRES_PER_US_GALLON : value;
}

export function fromLitres(litres: number, unit: VolumeUnit): number {
  return unit === "gal" ? litres / LITRES_PER_US_GALLON : litres;
}

/** Price per volume unit → price per litre. */
export function toPricePerLitre(price: number, unit: VolumeUnit): number {
  return unit === "gal" ? price / LITRES_PER_US_GALLON : price;
}

/** Price per litre → price per volume unit. */
export function fromPricePerLitre(pricePerLitre: number, unit: VolumeUnit): number {
  return unit === "gal" ? pricePerLitre * LITRES_PER_US_GALLON : pricePerLitre;
}

export function convertPricePerVolume(price: number, from: VolumeUnit, to: VolumeUnit): number {
  return from === to ? price : fromPricePerLitre(toPricePerLitre(price, from), to);
}

// -------------------------------------------------------- fuel consumption

/** Any consumption unit → L/100 km. Value must be > 0. */
export function toLPer100Km(value: number, unit: ConsumptionUnit): number {
  switch (unit) {
    case "L/100km":
      return value;
    case "km/L":
      return 100 / value;
    case "mpg":
      return MPG_US_FACTOR / value;
  }
}

/** L/100 km → any consumption unit. Value must be > 0. */
export function fromLPer100Km(lPer100Km: number, unit: ConsumptionUnit): number {
  switch (unit) {
    case "L/100km":
      return lPer100Km;
    case "km/L":
      return 100 / lPer100Km;
    case "mpg":
      return MPG_US_FACTOR / lPer100Km;
  }
}

export function convertConsumption(
  value: number,
  from: ConsumptionUnit,
  to: ConsumptionUnit,
): number {
  return from === to ? value : fromLPer100Km(toLPer100Km(value, from), to);
}

// ---------------------------------------------------------- EV efficiency

/** Any EV efficiency unit → kWh/100 km. Value must be > 0. */
export function toKWhPer100Km(value: number, unit: EvEfficiencyUnit): number {
  switch (unit) {
    case "kWh/100km":
      return value;
    case "km/kWh":
      return 100 / value;
    case "mi/kWh":
      return 100 / (value * KM_PER_MILE);
    case "kWh/100mi":
      return value / KM_PER_MILE;
  }
}

/** kWh/100 km → any EV efficiency unit. Value must be > 0. */
export function fromKWhPer100Km(kWhPer100Km: number, unit: EvEfficiencyUnit): number {
  switch (unit) {
    case "kWh/100km":
      return kWhPer100Km;
    case "km/kWh":
      return 100 / kWhPer100Km;
    case "mi/kWh":
      return 100 / kWhPer100Km / KM_PER_MILE;
    case "kWh/100mi":
      return kWhPer100Km * KM_PER_MILE;
  }
}

export function convertEvEfficiency(
  value: number,
  from: EvEfficiencyUnit,
  to: EvEfficiencyUnit,
): number {
  return from === to ? value : fromKWhPer100Km(toKWhPer100Km(value, from), to);
}

// ------------------------------------------------------------- unit system

export interface UnitDefaults {
  distance: DistanceUnit;
  volume: VolumeUnit;
  consumption: ConsumptionUnit;
  evEfficiency: EvEfficiencyUnit;
}

export function unitDefaultsFor(system: UnitSystem): UnitDefaults {
  return system === "us"
    ? { distance: "mi", volume: "gal", consumption: "mpg", evEfficiency: "mi/kWh" }
    : { distance: "km", volume: "L", consumption: "L/100km", evEfficiency: "kWh/100km" };
}
