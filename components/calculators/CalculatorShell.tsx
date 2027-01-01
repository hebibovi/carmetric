"use client";

import { useT } from "@/lib/i18n/client";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { ResultBar } from "@/components/results/ResultBar";
import {
  CopyResultButton,
  ExcelButton,
  PrintResultButton,
  ShareButton,
} from "@/components/results/results";
import type { CalculatorId } from "@/lib/constants/calculators";
import { useInScene } from "@/lib/scene";
import type { Sheet } from "@/lib/export/xlsx";
import { readLink, SCOPES } from "@/lib/share/link";
import { recall } from "@/lib/storage/kept";

export function CalculatorShell({
  calculator,
  title,
  note,
  onReset,
  onLoadExample,
  form,
  result,
  copyText,
  sheet,
  headline,
  announcement,
}: {
  calculator: CalculatorId;
  /** Accessible name for the result panel. */
  title: string;
  note: string;
  onReset: () => void;
  onLoadExample: () => void;
  form: ReactNode;
  result: ReactNode;
  /** Plain-text result for copying; null when there is no valid result. */
  copyText: string | null;
  /** The result for Excel; only used when there is a valid result. */
  sheet: () => Sheet;
  /** Main figure, kept in sight on phones; null when there is no valid result. */
  headline: { label: string; value: string } | null;
  /** Short text announced to screen readers when the headline result changes. */
  announcement: string;
}) {
  const t = useT();
  useInScene("label", headline?.label);
  useInScene("value", headline?.value);
  const resultRef = useRef<HTMLElement>(null);

  // A first visit opens with the example. Whether it is one is seen here, before the form has
  // kept anything. Visitors who were quicker and have already turned to the form keep it empty.
  const shellRef = useRef<HTMLDivElement>(null);
  const loadExample = useRef(onLoadExample);
  useLayoutEffect(() => {
    loadExample.current = onLoadExample;
  });
  useLayoutEffect(() => {
    const kept = SCOPES[calculator].forms.some((id) => recall(id) !== undefined);
    if (kept || readLink(calculator, location.hash)) return;
    const shell = shellRef.current!;
    let touched = false;
    const touch = () => (touched = true);
    const signs = ["input", "change", "click"];
    signs.forEach((sign) => shell.addEventListener(sign, touch, true));
    const timer = setTimeout(() => {
      signs.forEach((sign) => shell.removeEventListener(sign, touch, true));
      if (touched || shell.contains(document.activeElement)) return;
      // The form first takes over the visitor's units and currency.
      flushSync(() => {});
      loadExample.current();
    });
    return () => {
      clearTimeout(timer);
      signs.forEach((sign) => shell.removeEventListener(sign, touch, true));
    };
  }, [calculator]);
  return (
    <div
      ref={shellRef}
      className="mt-3 grid gap-x-5 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(340px,400px)]"
      data-calculator={calculator}
    >
      <div className="print-hide -mb-2 flex flex-wrap items-center justify-between gap-x-4 lg:col-span-2">
        <div className="-ml-3 flex">
          <button
            type="button"
            onClick={onLoadExample}
            className="h-10 rounded-[var(--radius-control)] px-3 text-[0.95rem] font-medium text-accent-text hover:bg-surface"
          >
            {t("Load example")}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="h-10 rounded-[var(--radius-control)] px-3 text-[0.95rem] font-medium text-accent-text hover:bg-surface"
          >
            {t("Reset")}
          </button>
        </div>
        <p role="status" aria-live="polite" className="text-sm text-muted empty:hidden">
          {note}
        </p>
      </div>
      <form
        className="print-hide flex min-w-0 flex-col gap-5"
        onSubmit={(e) => e.preventDefault()}
        noValidate
        aria-label={t("{title} inputs", { title })}
      >
        {form}
      </form>

      <div>
        <aside
          ref={resultRef}
          aria-label={t("{title} result", { title })}
          className="card print-static flex scroll-mt-2 flex-col lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)]"
        >
          {/* Only the figures scroll on a low screen, so the buttons below stay in view. */}
          <div className="print-static flex min-h-0 flex-col gap-6 p-5 sm:p-7 lg:overflow-y-auto lg:overscroll-contain">
            {result}
          </div>
          <div className="mx-5 grid grid-cols-2 gap-2 border-t border-line py-5 sm:mx-7 sm:max-lg:flex print:hidden">
            <CopyResultButton text={copyText} calculator={calculator} />
            <ShareButton text={copyText} scope={calculator} />
            <ExcelButton sheet={copyText ? sheet : null} calculator={calculator} />
            <PrintResultButton disabled={!copyText} />
          </div>
          <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {announcement}
          </p>
        </aside>
      </div>
      {headline && <ResultBar {...headline} target={resultRef} />}
    </div>
  );
}
