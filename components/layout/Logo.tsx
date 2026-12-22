"use client";

import { LocaleLink, useT } from "@/lib/i18n/client";

/** Car seen from the front + wordmark. The same drawing is in app/icon.svg. */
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
          fill="currentColor"
          fillRule="evenodd"
          d="M9.6 6h12.8c1.4 0 2.6.9 3 2.2l1.6 5c1.2.7 2 2 2 3.4V25c0 .8-.7 1.5-1.5 1.5h-2c-.8 0-1.5-.7-1.5-1.5v-1.5H8V25c0 .8-.7 1.5-1.5 1.5h-2C3.7 26.5 3 25.8 3 25v-8.4c0-1.4.8-2.7 2-3.4l1.6-5C7 6.9 8.2 6 9.6 6Zm.3 2.8c-.3 0-.5.2-.6.5L8.2 12.7h15.6l-1.1-3.4c-.1-.3-.3-.5-.6-.5ZM6.4 18a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0-3.8 0ZM21.8 18a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0-3.8 0Z"
        />
      </svg>
      <span className="text-[1.3rem] leading-none font-bold">CarMetric</span>
    </LocaleLink>
  );
}
