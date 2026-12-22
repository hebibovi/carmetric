"use client";

import { useT } from "@/lib/i18n/client";
import { useId } from "react";
import { CURRENCIES } from "@/lib/constants/currencies";
import { setPreferences, usePreferences } from "@/lib/storage/preferences";
import { track } from "@/lib/analytics";
import type { UnitSystem } from "@/lib/conversions/units";

const selectClass =
  "select-arrow h-11 min-w-0 cursor-pointer truncate rounded-[var(--radius-control)] border border-control bg-surface pr-8 pl-3 text-base text-ink outline-none hover:border-focus focus-visible:border-focus focus-visible:ring-1 focus-visible:ring-focus lg:h-10 lg:text-[0.95rem]";

export function UnitSystemSelect({ compact }: { compact?: boolean }) {
  const { unitSystem } = usePreferences();
  const id = useId();
  const t = useT();
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className={compact ? "sr-only" : "text-[0.95rem] text-muted"}>
        {t("Units")}
      </label>
      <select
        id={id}
        className={selectClass}
        value={unitSystem}
        onChange={(e) => {
          const next = e.target.value as UnitSystem;
          setPreferences({ unitSystem: next });
          track("unit_system_changed", { unitSystem: next });
        }}
      >
        <option value="metric">{t("Metric (km, L)")}</option>
        <option value="us">{t("US (mi, gal)")}</option>
      </select>
    </div>
  );
}

export function CurrencySelector({ compact }: { compact?: boolean }) {
  const { currency } = usePreferences();
  const id = useId();
  const t = useT();
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className={compact ? "sr-only" : "text-[0.95rem] text-muted"}>
        {t("Currency")}
      </label>
      <select
        id={id}
        className={selectClass}
        value={currency}
        onChange={(e) => setPreferences({ currency: e.target.value })}
      >
        {CURRENCIES.map((c) => (
          <option key={c.code} value={c.code}>
            {compact ? c.code : `${c.code} — ${t(c.name)}`}
          </option>
        ))}
      </select>
    </div>
  );
}

export function ThemeToggle() {
  const { theme } = usePreferences();
  const t = useT();
  const next = theme === "dark" ? "light" : "dark";
  const label = t(next === "light" ? "Switch to light theme" : "Switch to dark theme");
  return (
    <button
      type="button"
      onClick={() => {
        setPreferences({ theme: next });
        track("theme_changed", { theme: next });
      }}
      className="inline-flex size-10 items-center justify-center rounded-[var(--radius-control)] border border-line-strong text-ink hover:border-focus"
      aria-label={label}
      title={label}
      data-testid="theme-toggle"
    >
      {theme === "dark" ? (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none">
          <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="2" />
          <path
            d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none">
          <path
            d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  );
}
