"use client";

import { useSyncExternalStore } from "react";
import type { UnitSystem } from "@/lib/conversions/units";
import { DEFAULT_CURRENCY, isSupportedCurrency, suggestCurrency } from "@/lib/constants/currencies";

export interface Preferences {
  unitSystem: UnitSystem;
  currency: string;
}

import { LANG_KEY, PREFS_KEY } from "./keys";

export { PREFS_KEY };

export const SERVER_PREFERENCES: Preferences = Object.freeze({
  unitSystem: "metric",
  currency: DEFAULT_CURRENCY,
});

export function defaultsForLocale(locale: string): Preferences {
  return { unitSystem: "metric", currency: suggestCurrency(locale) };
}

function defaultsLocale(): string {
  // Many people in Azerbaijan use a phone set to English or Russian, so the Azerbaijani
  // pages suggest manat whatever the browser language is.
  if (document.documentElement.lang === "az") return "az-AZ";
  return navigator.language || "en-US";
}

function sanitize(raw: unknown, fallback: Preferences): Preferences {
  if (!raw || typeof raw !== "object") return fallback;
  const r = raw as Record<string, unknown>;
  return {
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

export function setPreferences(patch: Partial<Preferences>): void {
  // Saved without what a link has set for this visit.
  const saved = { ...load(), ...patch };
  cached = { ...getSnapshot(), ...patch };
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(saved));
  } catch {
    // Storage unavailable (private mode, quota): keep the in-memory value.
  }
  emit();
}

/** For a shared calculation: its currency and units, until the page is left. Nothing is saved. */
export function overridePreferences(preferences: Preferences): void {
  cached = preferences;
  emit();
}

/** Removes everything Roadsum stored in this browser and restores defaults. */
export function clearPreferences(): void {
  try {
    window.localStorage.removeItem(PREFS_KEY);
    window.localStorage.removeItem(LANG_KEY);
  } catch {
    // ignore
  }
  cached = defaultsForLocale(defaultsLocale());
  emit();
}

export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Test helper: forget the cached snapshot. */
export function __resetPreferencesCache(): void {
  cached = null;
}
