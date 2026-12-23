"use client";

import { useLang, useT } from "@/lib/i18n/client";
import { useId } from "react";
import { CURRENCIES } from "@/lib/constants/currencies";
import { setPreferences, usePreferences } from "@/lib/storage/preferences";
import { track } from "@/lib/analytics";
import type { UnitSystem } from "@/lib/conversions/units";

const selectClass =
  "select-arrow h-11 min-w-0 cursor-pointer truncate rounded-[var(--radius-control)] border border-control bg-surface pr-8 pl-3 text-base text-ink outline-none hover:border-focus focus-visible:border-focus focus-visible:ring-1 focus-visible:ring-focus lg:h-10 lg:text-[0.95rem]";

/** Only on the English pages: the others always use kilometres and litres. */
export function UnitSystemSelect({ compact }: { compact?: boolean }) {
  const { unitSystem } = usePreferences();
  const id = useId();
  const t = useT();
  if (useLang() !== "en") return null;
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
