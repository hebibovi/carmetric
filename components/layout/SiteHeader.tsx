"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { CALCULATORS } from "@/lib/constants/calculators";
import { Logo } from "./Logo";
import { CurrencySelector, ThemeToggle, UnitSystemSelect } from "./PreferenceControls";
import { MobileNavigation } from "./MobileNavigation";

function CalculatorsMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const menuId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const active = CALCULATORS.some((c) => c.href === pathname);

  useEffect(() => {
    if (!open) return;
    function onPointer(e: PointerEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector<HTMLButtonElement>("button")?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] px-3 font-medium hover:text-ink ${
          active ? "text-ink" : "text-muted"
        }`}
      >
        Calculators
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          aria-hidden="true"
          className={`transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.8" fill="none" />
        </svg>
      </button>
      {open && (
        <div
          id={menuId}
          className="absolute top-12 left-0 z-50 w-[22rem] rounded-[var(--radius-card)] border border-line-strong bg-surface p-2 shadow-2xl shadow-black/40"
        >
          <ul>
            {CALCULATORS.map((c) => (
              <li key={c.id}>
                <Link
                  href={c.href}
                  onClick={() => setOpen(false)}
                  aria-current={pathname === c.href ? "page" : undefined}
                  className="block rounded-[var(--radius-control)] px-3 py-2.5 hover:bg-raised aria-[current=page]:bg-raised"
                >
                  <span className="block font-semibold text-ink">{c.title}</span>
                  <span className="block text-sm text-muted">{c.tagline}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="print-hide sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur supports-[backdrop-filter]:bg-bg/75">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-accent px-3 py-2 font-semibold text-on-accent focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-4 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Main" className="ml-4 hidden items-center gap-1 lg:flex">
          <CalculatorsMenu />
          <Link
            href="/how-we-calculate"
            aria-current={pathname === "/how-we-calculate" ? "page" : undefined}
            className="inline-flex h-10 items-center rounded-[var(--radius-control)] px-3 font-medium text-muted hover:text-ink aria-[current=page]:text-ink"
          >
            How we calculate
          </Link>
        </nav>
        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <UnitSystemSelect compact />
          <CurrencySelector compact />
          <ThemeToggle />
        </div>
        <div className="ml-auto flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <MobileNavigation />
        </div>
      </div>
    </header>
  );
}
