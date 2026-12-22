"use client";

import { LocaleLink, useRoute, useT } from "@/lib/i18n/client";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";
import { CurrencySelector, ThemeToggle, UnitSystemSelect } from "./PreferenceControls";
import { MobileNavigation } from "./MobileNavigation";

export function SiteHeader() {
  const pathname = useRoute();
  const t = useT();
  return (
    <header className="band print-hide relative z-40">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-accent px-3 py-2 font-semibold text-on-accent focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        {t("Skip to content")}
      </a>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-4 px-4 sm:px-6">
        <Logo />
        <nav aria-label={t("Main")} className="ml-4 hidden items-center gap-1 lg:flex">
          <LocaleLink
            href="/how-we-calculate"
            aria-current={pathname === "/how-we-calculate" ? "page" : undefined}
            className="inline-flex h-10 items-center rounded-[var(--radius-control)] px-3 font-medium text-muted hover:text-ink aria-[current=page]:text-ink"
          >
            {t("How we calculate")}
          </LocaleLink>
        </nav>
        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <LanguageSwitcher />
          <UnitSystemSelect compact />
          <CurrencySelector compact />
          <ThemeToggle />
        </div>
        <div className="ml-auto flex items-center gap-2 lg:hidden">
          <LanguageSwitcher />
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
          <MobileNavigation />
        </div>
      </div>
    </header>
  );
}
