"use client";

import { LocaleLink, useRoute, useT } from "@/lib/i18n/client";
import { useEffect, useId, useRef, useState } from "react";
import { CALCULATORS, INFO_PAGES } from "@/lib/constants/calculators";
import { CurrencySelector, ThemeToggle, UnitSystemSelect } from "./PreferenceControls";

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const pathname = useRoute();
  const t = useT();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>("a, select, button")?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-control)] border border-line-strong px-3 font-medium text-ink"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          {open ? (
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" />
          ) : (
            <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" />
          )}
        </svg>
        <span className="max-sm:sr-only">{t("Menu")}</span>
      </button>
      {open && (
        <div
          ref={panelRef}
          id={panelId}
          // Not position: fixed. The header’s backdrop-filter would confine it to the header.
          className="absolute inset-x-0 top-full z-40 h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-bg px-4 pt-4 pb-10"
        >
          <nav aria-label={t("Mobile")}>
            <p className="text-sm text-muted">{t("Calculators")}</p>
            <ul className="mt-2 flex flex-col">
              {CALCULATORS.map((c) => (
                <li key={c.id}>
                  <LocaleLink
                    href={c.href}
                    onClick={() => setOpen(false)}
                    aria-current={pathname === c.href ? "page" : undefined}
                    className="flex min-h-12 items-center border-b border-line py-2 text-[1.1rem] font-medium text-ink aria-[current=page]:text-accent-text"
                  >
                    {t(c.title)}
                  </LocaleLink>
                </li>
              ))}
            </ul>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
              {INFO_PAGES.map((p) => (
                <li key={p.href}>
                  <LocaleLink
                    href={p.href}
                    onClick={() => setOpen(false)}
                    className="inline-flex min-h-11 items-center text-muted hover:text-ink"
                  >
                    {t(p.label)}
                  </LocaleLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-6 flex flex-col gap-3 border-t border-line pt-5">
            <p className="text-sm text-muted">{t("Preferences")}</p>
            <UnitSystemSelect />
            <CurrencySelector />
            <div className="flex items-center gap-2 sm:hidden">
              <span className="text-[0.95rem] text-muted">{t("Theme")}</span>
              <ThemeToggle />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
