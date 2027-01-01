import { useEffect, useSyncExternalStore } from "react";

/** Cars that can drive in the fuel scene. */
export type RoadCar = "bmw" | "eclass" | "tesla";

/** What the calculator tells the picture above it. */
export interface SceneData {
  /** Main figure, already formatted; absent while there is no valid result. */
  label?: string;
  value?: string;
  /** Down payment as a share of the price, 0–1. */
  share?: number;
  car?: RoadCar;
}

const EMPTY: SceneData = {};
let data: SceneData = EMPTY;
const listeners = new Set<() => void>();

function update(next: SceneData): void {
  data = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useScene(): SceneData {
  return useSyncExternalStore(
    subscribe,
    () => data,
    () => EMPTY,
  );
}

/** Shows a value in the scene for as long as the calculator is on the page. */
export function useInScene<K extends keyof SceneData>(key: K, value: SceneData[K]): void {
  useEffect(() => {
    if (data[key] !== value) update({ ...data, [key]: value });
  }, [key, value]);
  useEffect(() => () => update({ ...data, [key]: undefined }), [key]);
}

/** The picture that suits the chosen car best. */
export function roadCar(vehicle: { make: string; fuel: string } | null): RoadCar {
  if (vehicle?.fuel === "electric") return "tesla";
  return vehicle?.make === "Mercedes-Benz" ? "eclass" : "bmw";
}
