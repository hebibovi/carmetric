import type { UnitSystem } from "@/lib/conversions/units";
import { isSupportedCurrency } from "@/lib/constants/currencies";
import type { Preferences } from "@/lib/storage/preferences";

/**
 * A calculation inside a link. It goes after the "#", which browsers keep to themselves, so the
 * figures never reach the hosting provider. Whatever is read back is checked first: anyone can
 * write a link.
 */

export type ShareScope = "home" | "fuel" | "loan" | "maintenance" | "ev" | "customs" | "yearly";

/** A form as the calculators keep it; the form itself checks its fields and units. */
export interface SharedForm {
  values: Record<string, string>;
  units: Record<string, string>;
  system: UnitSystem;
  decimalComma: boolean;
}

/** What the car picker keeps. */
export interface PickedCar {
  make: string;
  model: string;
  year: string;
  /** Index of the engine. */
  variant: string;
  /** Untranslated name of the engine, which finds it again when the list has changed. */
  engine: string;
}

export interface SharedCar {
  key: string;
  kind: "any" | "fuel" | "electric";
  /** Where the page keeps the chosen car itself. */
  vehicleKey?: string;
}

interface Scope {
  forms: readonly string[];
  cars: readonly SharedCar[];
  /** Kept choices and the values they can have. The first one is the usual one and left out. */
  choices: Readonly<Record<string, readonly (string | boolean)[]>>;
  /** Kept numbers, which can be missing. */
  numbers?: readonly string[];
}

const NO_YES = [false, true] as const;
const SOURCES = ["none", "suggested", "own"] as const;
const GRADES = ["ai92", "ai95", "diesel"] as const;

export const SCOPES: Record<ShareScope, Scope> = {
  home: {
    forms: ["home", "compare"],
    cars: [
      { key: "home.car", kind: "any", vehicleKey: "home.vehicle" },
      { key: "compare.car", kind: "any", vehicleKey: "compare.vehicle" },
    ],
    choices: {
      "home.mix": ["combined", "city", "highway"],
      "home.back": NO_YES,
      "home.period": ["trip", "month"],
      "home.priceSource": SOURCES,
      "home.grade": GRADES,
      "compare.open": NO_YES,
      "compare.priceSource": SOURCES,
      "compare.grade": GRADES,
    },
  },
  fuel: {
    forms: ["fuel"],
    cars: [{ key: "fuel.car", kind: "fuel" }],
    choices: {
      "fuel.way": ["one", "return"],
      "fuel.road": ["bmw", "eclass", "tesla"],
      "fuel.priceSource": SOURCES,
      "fuel.grade": GRADES,
      "fuel.car.unknown": NO_YES,
    },
  },
  loan: { forms: ["loan"], cars: [], choices: {}, numbers: ["loan.downShare"] },
  maintenance: { forms: ["maintenance"], cars: [], choices: {} },
  ev: {
    forms: ["ev"],
    cars: [{ key: "ev.car", kind: "electric" }],
    choices: {
      "ev.way": ["one", "return"],
      "ev.atWall": NO_YES,
      "ev.compare": NO_YES,
      "ev.mixed": NO_YES,
      "ev.tariff": NO_YES,
      "ev.stationTariff": NO_YES,
      "ev.priceSource": SOURCES,
      "ev.grade": GRADES,
      "ev.car.unknown": NO_YES,
    },
  },
  customs: {
    forms: ["customs", "import"],
    cars: [{ key: "customs.car", kind: "any" }],
    choices: {
      "import.loan": [true, false],
      "customs.currency": ["USD", "AZN"],
      "customs.fuel": ["petrol", "diesel", "electric"],
      "customs.age": ["from4To7", "upTo1", "from1To3", "from3To4", "over7"],
      "customs.freeTrade": NO_YES,
      "customs.fromCar": ["no", "filled", "unknown"],
    },
  },
  yearly: {
    forms: ["yearly"],
    cars: [{ key: "yearly.car", kind: "fuel" }],
    choices: {
      "yearly.priceSource": SOURCES,
      "yearly.grade": GRADES,
      "yearly.premium": NO_YES,
      "yearly.car.unknown": NO_YES,
    },
  },
};

/** Everything a scope keeps, to start from nothing before a link is opened. */
export function keysOf(scope: ShareScope): string[] {
  const { forms, cars, choices, numbers = [] } = SCOPES[scope];
  return [
    ...forms,
    ...cars.flatMap((c) => (c.vehicleKey ? [c.key, c.vehicleKey] : [c.key])),
    ...Object.keys(choices),
    ...numbers,
  ];
}

const CAR_PARTS = ["make", "model", "year", "variant", "engine"] as const;
const MAX_LINK = 4000;
const MAX_VALUE = 24;
const MAX_CAR = 200;

/** The part of the link after "#". */
export function writeLink(
  scope: ShareScope,
  preferences: Preferences,
  recall: (key: string) => unknown,
): string {
  const { forms, cars, choices, numbers = [] } = SCOPES[scope];
  const out = new URLSearchParams({
    s: scope,
    currency: preferences.currency,
    system: preferences.unitSystem,
  });
  let comma: boolean | undefined;
  for (const id of forms) {
    const form = recall(id) as SharedForm | undefined;
    if (!form || form.system !== preferences.unitSystem) continue;
    comma ??= form.decimalComma;
    if (form.decimalComma !== comma) continue;
    // Also without a single value, the form was there.
    out.set(`${id}_`, "1");
    for (const [field, value] of Object.entries(form.values)) {
      if (value.trim()) out.set(`${id}_${field}`, value.trim().slice(0, MAX_VALUE));
    }
    for (const [name, unit] of Object.entries(form.units)) out.set(`${id}-${name}`, unit);
  }
  if (comma) out.set("comma", "1");
  for (const { key } of cars) {
    const car = recall(key) as PickedCar | undefined;
    if (car?.make) out.set(key, CAR_PARTS.map((p) => car[p]).join("~"));
  }
  for (const [key, values] of Object.entries(choices)) {
    const value = recall(key) as string | boolean | undefined;
    if (value !== undefined && value !== values[0]) out.set(key, String(value));
  }
  for (const key of numbers) {
    const value = recall(key);
    if (typeof value === "number") out.set(key, String(value));
  }
  return out.toString();
}

export interface SharedCalculation {
  preferences: Preferences;
  /** Forms, choices and numbers under the names they are kept by. */
  kept: Map<string, unknown>;
  /** Still to be looked up in the list of cars. */
  cars: { slot: SharedCar; car: PickedCar }[];
}

/** Reads what `writeLink` wrote; null for anything else. */
export function readLink(scope: ShareScope, hash: string): SharedCalculation | null {
  if (hash.length > MAX_LINK) return null;
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const currency = params.get("currency") ?? "";
  const system = params.get("system");
  if (params.get("s") !== scope || !isSupportedCurrency(currency)) return null;
  if (system !== "metric" && system !== "us") return null;
  const { forms, cars, choices, numbers = [] } = SCOPES[scope];
  const kept = new Map<string, unknown>();

  for (const id of forms) {
    if (!params.has(`${id}_`)) continue;
    const part = (prefix: string) =>
      Object.fromEntries(
        [...params]
          .filter(([k, v]) => k.startsWith(prefix) && k !== prefix && v.length <= MAX_VALUE)
          .map(([k, v]) => [k.slice(prefix.length), v]),
      );
    kept.set(id, {
      values: part(`${id}_`),
      units: part(`${id}-`),
      system,
      decimalComma: params.has("comma"),
    } satisfies SharedForm);
  }
  for (const [key, values] of Object.entries(choices)) {
    const found = values.find((v) => String(v) === params.get(key));
    if (found !== undefined) kept.set(key, found);
  }
  for (const key of numbers) {
    const value = Number(params.get(key) || NaN);
    if (value >= 0 && value <= 100) kept.set(key, value);
  }
  return {
    preferences: { currency, unitSystem: system },
    kept,
    cars: cars.map((slot) => {
      const text = params.get(slot.key) ?? "";
      const parts = text.length <= MAX_CAR ? text.split("~") : [];
      return {
        slot,
        car: Object.fromEntries(
          CAR_PARTS.map((p, i) => [p, parts[i] ?? ""]),
        ) as unknown as PickedCar,
      };
    }),
  };
}
