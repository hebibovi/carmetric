"use client";

import { useLayoutEffect } from "react";
import { takeEarlyInput } from "@/lib/earlyInput";

/** Keeps what visitors enter while the page is still starting. */
export function EarlyInput() {
  useLayoutEffect(() => {
    const replay = takeEarlyInput();
    setTimeout(() => void replay());
  }, []);
  return null;
}
