import type { Metadata } from "next";
import { LanguageChooser } from "@/components/layout/LanguageChooser";
import { CALCULATORS, INFO_PAGES } from "@/lib/constants/calculators";
import "./globals.css";

export const metadata: Metadata = {
  title: "404 | CarMetric",
  description: "Page not found",
  robots: { index: false },
};

/** Addresses from before the site had languages, e.g. /about, are forwarded from here. */
const OLD_ROUTES = [...CALCULATORS.map((c) => c.href), ...INFO_PAGES.map((p) => p.href)];

export default function GlobalNotFound() {
  return (
    <LanguageChooser forward={OLD_ROUTES} heading="404">
      <div className="mt-4 flex flex-col gap-1 text-[1.1rem] text-muted">
        <p lang="az">Belə bir səhifə yoxdur.</p>
        <p lang="en">That page doesn’t exist.</p>
        <p lang="ru">Такой страницы нет.</p>
      </div>
    </LanguageChooser>
  );
}
