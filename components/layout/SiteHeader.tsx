"use client";

import type { CSSProperties } from "react";
import { getCalculator } from "@/lib/constants/calculators";
import { LocaleLink, useRoute, useT } from "@/lib/i18n/client";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";
import { CurrencySelector, UnitSystemSelect } from "./PreferenceControls";
import { MobileNavigation } from "./MobileNavigation";

export function SiteHeader() {
  const pathname = useRoute();
  const t = useT();
  // The electric car stands in the dark; the header lies over that picture.
  const dark = pathname === getCalculator("ev").href;
  return (
    <header
      className={`print-hide relative z-40 ${dark ? "band bg-transparent!" : ""}`}
      style={dark ? ({ "--band": "#0f1c27" } as CSSProperties) : undefined}
    >
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-accent px-3 py-2 font-semibold text-on-accent focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        {t("Skip to content")}
      </a>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-2 px-4 sm:gap-4 sm:px-6">
        <Logo />
        <nav aria-label={t("Main")} className="ml-4 hidden items-center gap-1 lg:flex">
          <LocaleLink
            href="/how-we-calculate"
            aria-current={pathname === "/how-we-calculate" ? "page" : undefined}
            className="inline-flex h-10 items-center rounded-[var(--radius-control)] px-3 font-medium text-ink hover:underline hover:underline-offset-[6px]"
          >
            {t("How we calculate")}
          </LocaleLink>
        </nav>
        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <LanguageSwitcher />
          <UnitSystemSelect compact />
          <CurrencySelector compact />
        </div>
        <div className="ml-auto flex items-center gap-1 sm:gap-2 lg:hidden">
          <LanguageSwitcher />
          <MobileNavigation />
        </div>
      </div>
    </header>
  );
}
