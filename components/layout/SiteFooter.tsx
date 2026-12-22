"use client";

import { LocaleLink, useT } from "@/lib/i18n/client";
import { CALCULATORS, INFO_PAGES } from "@/lib/constants/calculators";

import { Logo } from "./Logo";

export function SiteFooter() {
  const t = useT();
  return (
    <footer className="print-hide mt-24 border-t border-line">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.2fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-3 text-[0.95rem] text-muted">
            {t("Know what your car really costs.")}{" "}
            {t(
              "Free calculators that run entirely in your browser. Estimates only — not financial, lending, insurance or mechanical advice.",
            )}
          </p>
        </div>
        <nav aria-label={t("Calculators")}>
          <h2 className="font-semibold text-ink">{t("Calculators")}</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {CALCULATORS.map((c) => (
              <li key={c.id}>
                <LocaleLink href={c.href} className="text-muted hover:text-ink">
                  {t(c.title)}
                </LocaleLink>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t("About CarMetric")}>
          <h2 className="font-semibold text-ink">CarMetric</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {INFO_PAGES.map((p) => (
              <li key={p.href}>
                <LocaleLink href={p.href} className="text-muted hover:text-ink">
                  {t(p.label)}
                </LocaleLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-[1200px] px-4 py-5 text-sm text-muted sm:px-6">
          {t(
            "No account, no tracking of the numbers you enter. Prices you type are never sent anywhere.",
          )}
        </p>
      </div>
    </footer>
  );
}
