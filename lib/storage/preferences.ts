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

import { PREFS_KEY } from "./keys";

export { PREFS_KEY };

export const SERVER_PREFERENCES: Preferences = Object.freeze({
  theme: "dark",
  unitSystem: "metric",
  currency: DEFAULT_CURRENCY,
});

/** Countries that use miles and US gallons by default. */
const US_CUSTOMARY_REGIONS = new Set(["US", "LR", "MM"]);

export function defaultsForLocale(locale: string): Preferences {
  const region = regionOf(locale);
  return {
    theme: "dark",
    unitSystem: region && US_CUSTOMARY_REGIONS.has(region) ? "us" : "metric",
    currency: suggestCurrency(locale),
  };
}

function browserLocale(): string {
  return typeof navigator !== "undefined" && navigator.language ? navigator.language : "en-US";
}

function sanitize(raw: unknown, fallback: Preferences): Preferences {
  if (!raw || typeof raw !== "object") return fallback;
  const r = raw as Record<string, unknown>;
  return {
    theme: r.theme === "light" || r.theme === "dark" ? r.theme : fallback.theme,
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
  const fallback = defaultsForLocale(browserLocale());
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
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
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
  } catch {
    // ignore
  }
  cached = defaultsForLocale(browserLocale());
  applyTheme(cached.theme);
  emit();
}

export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

const noopSubscribe = () => () => {};

/** Browser locale for number formatting; "en-US" during server rendering. */
export function useLocale(): string {
  return useSyncExternalStore(noopSubscribe, browserLocale, () => "en-US");
}

/** Test helper: forget the cached snapshot. */
export function __resetPreferencesCache(): void {
  cached = null;
}
