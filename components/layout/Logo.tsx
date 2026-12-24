"use client";

import { LocaleLink, useT } from "@/lib/i18n/client";

/** Car above a distance ruler + wordmark. The same drawing is in app/icon.svg. */
export function Logo() {
  const t = useT();
  return (
    <LocaleLink
      href="/"
      className="flex items-center gap-1.5 min-[360px]:gap-2.5 rounded-md text-ink"
      aria-label={t("CarMetric home")}
    >
      <svg width="36" height="36" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <g transform="translate(0 1.5)">
          <path
            fill="currentColor"
            fillRule="evenodd"
            d="M1.5 15v-3c0-1.3.8-2.3 2-2.6l5-1.2 4-3.7c1-.9 2.2-1.4 3.5-1.4h4.2c1.5 0 2.9.6 3.9 1.7l3.1 3.4 1.7.6c1 .4 1.6 1.3 1.6 2.4V15c0 .8-.6 1.4-1.4 1.4H27.6a4.1 4.1 0 0 0-8.2 0H12.6a4.1 4.1 0 0 0-8.2 0H2.9c-.8 0-1.4-.6-1.4-1.4ZM11.3 8.7h4.5V5.4h-.5c-.8 0-1.5.3-2 .8ZM17.5 8.7h7l-1.9-2.2c-.7-.7-1.5-1.1-2.5-1.1h-2.6Z"
          />
          <g fill="none" stroke="var(--accent)" strokeWidth="1.9">
            <circle cx="8.5" cy="16.2" r="2.05" />
            <circle cx="23.5" cy="16.2" r="2.05" />
          </g>
          <path
            d="M2.5 25.5V21h27v4.5M9.25 21v3M16 21v4.5M22.75 21v3"
            fill="none"
            stroke="var(--ruler)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
      <span className="text-[1.15rem] min-[360px]:text-[1.3rem] leading-none font-bold">
        CarMetric
      </span>
    </LocaleLink>
  );
}
