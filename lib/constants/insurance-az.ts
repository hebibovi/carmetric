import type { MsgKey } from "@/lib/i18n/translate";

/**
 * Compulsory third-party insurance of a passenger car in Azerbaijan, per year, in manat.
 * Central Bank rules no. 25/1 of 29 June 2022 (e-qanun.az/framework/50079, with the changes up
 * to 1 April 2026; checked on 1 January 2027): 50 manat × engine × region × the driver's
 * experience and age × the car's age × claims history.
 */
export const INSURANCE_AZ = {
  asOf: "2027",
  base: 50,
  /** Factor of cars registered in Baku. Elsewhere it is 0.95–1.05. */
  baku: 1.1,
  /** Engine size up to and including `maxCc`. */
  engines: [
    { maxCc: 1500, factor: 1, label: "≤1.5 L" },
    { maxCc: 2000, factor: 1.5, label: "≤2.0 L" },
    { maxCc: 2500, factor: 2, label: "≤2.5 L" },
    { maxCc: 3000, factor: 2.5, label: "≤3.0 L" },
    { maxCc: 3500, factor: 3, label: "≤3.5 L" },
    { maxCc: 4000, factor: 3.5, label: "≤4.0 L" },
    { maxCc: 4500, factor: 4, label: "≤4.5 L" },
    { maxCc: 5000, factor: 4.5, label: "≤5.0 L" },
    { maxCc: Infinity, factor: 5, label: ">5.0 L" },
  ],
} as const satisfies {
  asOf: string;
  base: number;
  baku: number;
  engines: readonly { maxCc: number; factor: number; label: MsgKey }[];
};

/**
 * Premium in Baku for a driver with more than ten years of experience, before any discount for
 * years without claims, in a car of up to ten years: every other factor is then 1.
 */
export function insurancePremium(engineCc: number): number {
  const engine = INSURANCE_AZ.engines.find((e) => engineCc <= e.maxCc)!;
  return Math.round(INSURANCE_AZ.base * engine.factor * INSURANCE_AZ.baku * 100) / 100;
}
