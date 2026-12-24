"use client";

import { type Dispatch, type SetStateAction, useEffect, useState } from "react";

/**
 * What the visitor entered, kept while moving between pages. It lives in this tab's memory
 * only: a reload forgets it, and nothing is written to the device.
 */
const kept = new Map<string, unknown>();

export function recall<T>(key: string): T | undefined {
  return kept.get(key) as T | undefined;
}

export function remember(key: string, value: unknown): void {
  kept.set(key, value);
}

export function forget(key: string): void {
  kept.delete(key);
}

/** Tests only. */
export function __forgetAll(): void {
  kept.clear();
}

/** Like useState, but the value is still there after a visit to another page. */
export function useKeptState<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => recall<T>(key) ?? initial);
  useEffect(() => remember(key, value), [key, value]);
  return [value, setValue];
}
