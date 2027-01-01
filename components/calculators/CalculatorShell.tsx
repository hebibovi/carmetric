"use client";

import { useT } from "@/lib/i18n/client";
import { type ReactNode, useRef } from "react";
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
  return (
    <div
      className="mt-6 grid rounded-[var(--radius-card)] bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(340px,400px)]"
      data-calculator={calculator}
    >
      <form
        className="print-hide flex flex-col gap-7 p-5 sm:p-8"
        onSubmit={(e) => e.preventDefault()}
        noValidate
        aria-label={t("{title} inputs", { title })}
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onLoadExample}
              className="h-10 rounded-[var(--radius-control)] border border-line-strong px-4 text-[0.95rem] font-medium text-ink hover:border-focus"
            >
              {t("Load example")}
            </button>
            <button
              type="button"
              onClick={onReset}
              className="h-10 rounded-[var(--radius-control)] border border-line-strong px-4 text-[0.95rem] font-medium text-ink hover:border-danger"
            >
              {t("Reset")}
            </button>
          </div>
        </div>
        <p
          role="status"
          aria-live="polite"
          className="min-h-0 text-sm text-accent-text empty:hidden"
        >
          {note}
        </p>
        {form}
      </form>

      <div className="border-line max-lg:border-t lg:border-l">
        <aside
          ref={resultRef}
          aria-label={t("{title} result", { title })}
          className="print-static flex scroll-mt-2 flex-col lg:sticky lg:top-0 lg:max-h-dvh"
        >
          {/* Only the figures scroll on a low screen, so the buttons below stay in view. */}
          <div className="print-static flex min-h-0 flex-col gap-6 p-5 sm:p-8 lg:overflow-y-auto lg:overscroll-contain">
            {result}
          </div>
          <div className="mx-5 grid grid-cols-2 gap-2 border-t border-line py-5 sm:mx-8 sm:max-lg:flex print:hidden">
            <CopyResultButton text={copyText} calculator={calculator} />
            <ShareButton text={copyText} />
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
