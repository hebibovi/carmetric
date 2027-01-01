"use client";

import { Fragment, type ReactNode, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { findCar } from "@/lib/share/car";
import { keysOf, readLink, type ShareScope } from "@/lib/share/link";
import { forget, remember } from "@/lib/storage/kept";
import { overridePreferences } from "@/lib/storage/preferences";

/** Starts the calculator inside with the car and figures of the link that was opened. */
export function FromLink({ scope, children }: { scope: ShareScope; children: ReactNode }) {
  const [opened, setOpened] = useState(0);
  useEffect(() => {
    let latest = 0;
    async function open() {
      const shared = readLink(scope, location.hash);
      if (!shared) return;
      const turn = ++latest;
      // The figures need not stay in the address, where the browser would put them in its history.
      window.history.replaceState(null, "", location.pathname + location.search);
      const cars = await Promise.all(
        shared.cars.map(async ({ slot, car }) => ({ slot, ...(await findCar(car, slot.kind)) })),
      );
      if (turn !== latest) return;
      // First, so that the forms now on the page have followed before their figures are replaced.
      flushSync(() => overridePreferences(shared.preferences));
      keysOf(scope).forEach(forget);
      shared.kept.forEach((value, key) => remember(key, value));
      for (const { slot, picked, vehicle } of cars) {
        remember(slot.key, picked);
        if (slot.vehicleKey) remember(slot.vehicleKey, vehicle);
      }
      flushSync(() => setOpened((n) => n + 1));
    }
    void open();
    window.addEventListener("hashchange", open);
    return () => {
      latest = -1;
      window.removeEventListener("hashchange", open);
    };
  }, [scope]);
  return <Fragment key={opened}>{children}</Fragment>;
}
