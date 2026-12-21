"use client";

import { useState } from "react";
import { clearPreferences } from "@/lib/storage/preferences";

export function ClearSavedData() {
  const [cleared, setCleared] = useState(false);
  return (
    <div className="not-prose my-4 flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() => {
          clearPreferences();
          setCleared(true);
        }}
        className="h-10 rounded-[var(--radius-control)] border border-line-strong px-4 font-medium text-ink hover:border-danger"
      >
        Clear saved data
      </button>
      <span role="status" className="text-[0.95rem] text-muted">
        {cleared ? "Saved preferences removed from this browser." : ""}
      </span>
    </div>
  );
}
