import type { MsgKey } from "@/lib/i18n/translate";

/**
 * Approximate road distances from Baku. Published figures differ, by up to 60 km for Sheki
 * and Ganja, so the page says that they are approximate.
 */
export const ROADS_FROM_BAKU = [
  { town: "Shamakhi", km: 125 },
  { town: "Quba", km: 170 },
  { town: "Gabala", km: 220 },
  { town: "Lankaran", km: 250 },
  { town: "Sheki", km: 300 },
  { town: "Ganja", km: 360 },
] as const satisfies readonly { town: MsgKey; km: number }[];
