"use client";

import { useSyncExternalStore } from "react";
import type { UnitSystem } from "@/lib/conversions/units";
import {
  DEFAULT_CURRENCY,
  isSupportedCurrency,
  regionOf,
  suggestCurrency,
} from "@/lib/constants/currencies";

export type Theme = "dark" | "light";

export interface Preferences {
  theme: Theme;
  unitSystem: UnitSystem;
  currency: string;
}

import { LANG_KEY, PREFS_KEY, PREFS_VERSION } from "./keys";

export { PREFS_KEY };

export const SERVER_PREFERENCES: Preferences = Object.freeze({
  theme: "light",
  unitSystem: "metric",
  currency: DEFAULT_CURRENCY,
});

/** Countries that use miles and US gallons by default. */
const US_CUSTOMARY_REGIONS = new Set(["US", "LR", "MM"]);

export function defaultsForLocale(locale: string): Preferences {
  const region = regionOf(locale);
  return {
    theme: "light",
    unitSystem: region && US_CUSTOMARY_REGIONS.has(region) ? "us" : "metric",
    currency: suggestCurrency(locale),
  };
}

function defaultsLocale(): string {
  // Many people in Azerbaijan use a phone set to English or Russian, so the Azerbaijani
  // pages suggest manat and metric units whatever the browser language is.
  if (document.documentElement.lang === "az") return "az-AZ";
  return navigator.language || "en-US";
}

function sanitize(raw: unknown, fallback: Preferences): Preferences {
  if (!raw || typeof raw !== "object") return fallback;
  const r = raw as Record<string, unknown>;
  return {
    theme: r.v === PREFS_VERSION && r.theme === "dark" ? "dark" : fallback.theme,
    unitSystem:
      r.unitSystem === "us" || r.unitSystem === "metric" ? r.unitSystem : fallback.unitSystem,
    currency:
      typeof r.currency === "string" && isSupportedCurrency(r.currency)
        ? r.currency
        : fallback.currency,
  };
}

let cached: Preferences | null = null;
const listeners = new Set<() => void>();

function load(): Preferences {
  const fallback = defaultsForLocale(defaultsLocale());
  try {
    const stored = window.localStorage.getItem(PREFS_KEY);
    return stored ? sanitize(JSON.parse(stored), fallback) : fallback;
  } catch {
    return fallback;
  }
}

function getSnapshot(): Preferences {
  if (!cached) cached = load();
  return cached;
}

function getServerSnapshot(): Preferences {
  return SERVER_PREFERENCES;
}

function emit(): void {
  for (const listener of listeners) listener();
}

function onStorage(event: StorageEvent): void {
  if (event.key === PREFS_KEY || event.key === null) {
    cached = load();
    applyTheme(cached.theme);
    emit();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute("data-theme", theme);
}

export function setPreferences(patch: Partial<Preferences>): void {
  const next = { ...getSnapshot(), ...patch };
  cached = next;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify({ ...next, v: PREFS_VERSION }));
  } catch {
    // Storage unavailable (private mode, quota): keep the in-memory value.
  }
  applyTheme(next.theme);
  emit();
}

/** Removes everything CarMetric stored in this browser and restores defaults. */
export function clearPreferences(): void {
  try {
    window.localStorage.removeItem(PREFS_KEY);
    window.localStorage.removeItem(LANG_KEY);
  } catch {
    // ignore
  }
  cached = defaultsForLocale(defaultsLocale());
  applyTheme(cached.theme);
  emit();
}

export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Test helper: forget the cached snapshot. */
export function __resetPreferencesCache(): void {
  cached = null;
}
