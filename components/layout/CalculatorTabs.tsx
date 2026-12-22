"use client";

import { useEffect, useRef } from "react";
import { type CalculatorId, CALCULATORS } from "@/lib/constants/calculators";
import { LocaleLink, useRoute, useT } from "@/lib/i18n/client";

export function CalculatorTabs({ active }: { active?: CalculatorId }) {
  const t = useT();
  const route = useRoute();
  const list = useRef<HTMLUListElement>(null);

  // On a phone the row scrolls sideways: start with the current tab in view.
  useEffect(() => {
    const row = list.current;
    const tab = row?.querySelector<HTMLElement>("[data-active]");
    if (row && tab) row.scrollLeft = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
  }, [active]);

  return (
    <nav aria-label={t("Calculators")} className="print-hide mt-5 max-sm:-mr-4">
      <ul
        ref={list}
        className="relative flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {CALCULATORS.map((c) => (
          <li key={c.id} className="shrink-0">
            <LocaleLink
              href={c.href}
              data-active={c.id === active ? "" : undefined}
              aria-current={c.href === route ? "page" : undefined}
              className={`flex h-12 items-center rounded-t-[6px] px-4 -outline-offset-4 ${
                c.id === active ? "tab-active font-bold" : "text-ink hover:bg-raised"
              }`}
            >
              {t(c.tab)}
            </LocaleLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
