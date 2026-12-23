"use client";

import type { UnitSystem } from "@/lib/conversions/units";
import { useLang } from "@/lib/i18n/client";
import { usePreferences } from "./preferences";

/**
 * Kilometres and litres everywhere. Miles and US gallons are an opt-in on the English pages;
 * the choice does not follow the reader to the other languages.
 */
export function useUnitSystem(): UnitSystem {
  const { unitSystem } = usePreferences();
  return useLang() === "en" ? unitSystem : "metric";
}
