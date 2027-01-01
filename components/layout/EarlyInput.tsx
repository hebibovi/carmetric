"use client";

import { useEffect } from "react";
import { replayEarlyInput } from "@/lib/earlyInput";

/** Keeps what visitors enter while the page is still starting. */
export function EarlyInput() {
  useEffect(() => {
    void replayEarlyInput();
  }, []);
  return null;
}
