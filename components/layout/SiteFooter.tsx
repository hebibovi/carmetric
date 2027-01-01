"use client";

import { LocaleLink, useT } from "@/lib/i18n/client";
import { ANSWERS_HREF } from "@/lib/constants/answers";
import { INFO_PAGES } from "@/lib/constants/calculators";
import { Logo } from "./Logo";

export function SiteFooter() {
  const t = useT();
  return (
    <footer className="print-hide mt-12 border-t border-line">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-10 gap-y-4 px-4 py-8 sm:px-6">
        <Logo />
        <nav aria-label={t("About Roadsum")}>
          <ul className="flex flex-wrap gap-x-6">
            {[
              { href: ANSWERS_HREF, label: "Fuel use by car and road" } as const,
              ...INFO_PAGES,
            ].map((p) => (
              <li key={p.href}>
                <LocaleLink
                  href={p.href}
                  className="inline-flex min-h-11 items-center text-[0.95rem] text-muted hover:text-ink"
                >
                  {t(p.label)}
                </LocaleLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
