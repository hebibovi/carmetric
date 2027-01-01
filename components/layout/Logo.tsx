"use client";

import { LocaleLink, useT } from "@/lib/i18n/client";

/** A sum sign laid out as a road, and the name. The same drawing is in app/icon.svg. */
export function Logo() {
  const t = useT();
  return (
    <LocaleLink
      href="/"
      className="flex items-center gap-1.5 min-[360px]:gap-2.5 rounded-md text-ink"
      aria-label={t("Roadsum home")}
    >
      <svg width="36" height="36" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <g fill="none" strokeLinejoin="round">
          <path
            d="M26 6.2H7L16.6 16 7 25.8H26"
            stroke="var(--road)"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M25.5 6.2H9.8M9 8.3 16.6 16 9 23.7M9.8 25.8H25.5"
            stroke="var(--lane)"
            strokeWidth="1.8"
            strokeDasharray="3.2 2.3"
          />
        </g>
      </svg>
      <span className="text-[1.15rem] min-[360px]:text-[1.3rem] leading-none font-bold">
        Roadsum
      </span>
    </LocaleLink>
  );
}
