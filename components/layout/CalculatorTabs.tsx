"use client";

import { useEffect, useRef, useState } from "react";
import { type CalculatorId, CALCULATORS } from "@/lib/constants/calculators";
import { LocaleLink, useRoute, useT } from "@/lib/i18n/client";

export function CalculatorTabs({ active }: { active?: CalculatorId }) {
  const t = useT();
  const route = useRoute();
  const list = useRef<HTMLUListElement>(null);

  /** Whether tabs are hidden to the left or right; that edge fades out. */
  const [hidden, setHidden] = useState({ left: false, right: false });
  const look = () => {
    const row = list.current;
    if (!row) return;
    const left = row.scrollLeft > 8;
    const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 8;
    setHidden((h) => (h.left === left && h.right === right ? h : { left, right }));
  };

  // On a phone the row scrolls sideways: start with the current tab in view.
  useEffect(() => {
    const row = list.current;
    const tab = row?.querySelector<HTMLElement>("[data-active]");
    if (row && tab) row.scrollLeft = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
    look();
    window.addEventListener("resize", look);
    return () => window.removeEventListener("resize", look);
  }, [active]);

  return (
    <nav aria-label={t("Calculators")} className="print-hide relative max-sm:-mr-4 sm:-ml-4">
      <ul
        ref={list}
        onScroll={look}
        data-fade={
          `${hidden.left ? "left " : ""}${hidden.right ? "right" : ""}`.trim() || undefined
        }
        className="tab-row relative flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {CALCULATORS.map((c) => (
          <li key={c.id} className="shrink-0">
            <LocaleLink
              href={c.href}
              data-active={c.id === active ? "" : undefined}
              aria-current={c.href === route ? "page" : undefined}
              className={`flex h-12 items-center border-b-2 px-3.5 -outline-offset-4 sm:px-4 ${
                c.id === active
                  ? "border-current font-bold"
                  : "border-transparent hover:border-control"
              }`}
            >
              {t(c.tab)}
            </LocaleLink>
          </li>
        ))}
      </ul>
      {hidden.right && (
        <svg
          aria-hidden="true"
          viewBox="0 0 8 12"
          className="pointer-events-none absolute top-[1.125rem] right-1.5 h-3 w-2"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m1.5 1.5 4.5 4.5-4.5 4.5" />
        </svg>
      )}
    </nav>
  );
}
