"use client";

import { useT } from "@/lib/i18n/client";
import type { ReactNode } from "react";
import { CopyResultButton, PrintResultButton } from "@/components/results/results";
import type { CalculatorId } from "@/lib/constants/calculators";

export function CalculatorShell({
  calculator,
  title,
  note,
  onReset,
  onLoadExample,
  form,
  result,
  copyText,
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
  /** Short text announced to screen readers when the headline result changes. */
  announcement: string;
}) {
  const t = useT();
  return (
    <div
      className="grid rounded-b-[var(--radius-card)] bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(340px,400px)]"
      data-calculator={calculator}
    >
      <form
        className="print-hide flex flex-col gap-7 p-5 sm:p-8"
        onSubmit={(e) => e.preventDefault()}
        noValidate
        aria-label={t("{title} inputs", { title })}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[0.95rem] text-muted">
            {t("Results update as you type. Fields marked optional can be left empty.")}
          </p>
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
          aria-label={t("{title} result", { title })}
          className="print-static flex flex-col gap-6 p-5 sm:p-8 lg:sticky lg:top-0 lg:max-h-dvh lg:overflow-y-auto lg:overscroll-contain"
        >
          {result}
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-5 print:hidden">
            <CopyResultButton text={copyText} calculator={calculator} />
            <PrintResultButton disabled={!copyText} />
          </div>
          <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {announcement}
          </p>
        </aside>
      </div>
    </div>
  );
}
