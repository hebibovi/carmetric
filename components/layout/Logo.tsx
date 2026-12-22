"use client";

import { LocaleLink, useT } from "@/lib/i18n/client";

/** Gauge-arc mark + wordmark. */
export function Logo() {
  const t = useT();
  return (
    <LocaleLink
      href="/"
      className="flex items-center gap-2.5 rounded-md text-ink"
      aria-label={t("CarMetric home")}
    >
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <path
          d="M5 22a11 11 0 1 1 22 0"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M5 22a11 11 0 0 1 17.6-8.8"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M16 22l6.5-7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="16" cy="22" r="2.6" fill="currentColor" />
      </svg>
      <span className="font-display text-[1.45rem] leading-none font-semibold tracking-tight">
        CarMetric
      </span>
    </LocaleLink>
  );
}
