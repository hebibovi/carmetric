"use client";

import { useState } from "react";
import { AZN_FUEL_PRICES } from "@/lib/constants/fuel-prices";
import { fromPricePerLitre, type VolumeUnit } from "@/lib/conversions/units";
import type { FuelGrade } from "./FuelPriceButtons";

interface PriceForm {
  /** False while the form still has to take over the reader's unit system. */
  synced: boolean;
  prefill: (field: "fuelPrice", value: number) => void;
  fill: (field: "fuelPrice", value: number) => void;
  setValue: (field: "fuelPrice", raw: string) => void;
}

/**
 * In manat, the fuel price starts with the state-set AI-92 price. A suggested price is
 * removed when the currency changes; a typed one stays.
 */
export function useManatFuelPrice(form: PriceForm, currency: string, volume: VolumeUnit) {
  const [source, setSource] = useState<"none" | "suggested" | "own">("none");
  const inManat = currency === "AZN";
  const price = (id: FuelGrade["id"]) =>
    fromPricePerLitre(AZN_FUEL_PRICES.items.find((g) => g.id === id)!.pricePerLitre, volume);

  if (form.synced && inManat && source === "none") {
    setSource("suggested");
    form.prefill("fuelPrice", price("ai92"));
  } else if (!inManat && source === "suggested") {
    setSource("none");
    form.setValue("fuelPrice", "");
  }

  return {
    inManat,
    suggested: source === "suggested",
    pick: (id: FuelGrade["id"]) => {
      setSource("suggested");
      form.fill("fuelPrice", price(id));
    },
    type: (raw: string) => {
      setSource("own");
      form.setValue("fuelPrice", raw);
    },
    /** After a reset or an example: suggest again. */
    restart: () => setSource("none"),
  };
}
