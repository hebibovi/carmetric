"use client";

import { useNumberLocale, useT } from "@/lib/i18n/client";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { formatPercent } from "@/lib/formatting/format";
import { downloadXlsx, type Sheet } from "@/lib/export/xlsx";
import { track } from "@/lib/analytics";
import type { CalculatorId } from "@/lib/constants/calculators";
import { type ShareScope, writeLink } from "@/lib/share/link";
import { recall } from "@/lib/storage/kept";
import { usePreferences } from "@/lib/storage/preferences";

export interface ReadoutProps {
  label: string;
  value: string;
  sub?: ReactNode;
}

/** The headline figure of a result: large condensed numerals. */
export function ResultSummaryCard({ label, value, sub }: ReadoutProps) {
  return (
    <div className="rounded-[var(--radius-control)] bg-tint px-5 py-4 print:p-0">
      <p className="text-[0.95rem] text-muted">{label}</p>
      <p
        className="tabular mt-1 text-[clamp(2.1rem,5vw,2.625rem)] leading-tight font-bold text-accent-text"
        data-testid="result-headline"
      >
        {value}
      </p>
      {sub && <div className="mt-2 text-[0.95rem] text-muted">{sub}</div>}
    </div>
  );
}

/** Secondary figures shown in a two-column grid under the headline. */
export function StatGrid({ items }: { items: { label: string; value: string; hint?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-sm text-muted">{item.label}</dt>
          <dd className="tabular mt-0.5 text-[1.2rem] font-semibold break-words text-ink">
            {item.value}
          </dd>
          {item.hint && <dd className="text-xs text-muted">{item.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}

export interface BreakdownItem {
  label: string;
  value: string;
  /** 0–1. Draws a gauge bar and a percentage in text (never colour alone). */
  share?: number;
  emphasis?: boolean;
}

export function BreakdownList({
  title,
  items,
  total,
}: {
  title: string;
  items: BreakdownItem[];
  total?: { label: string; value: string };
}) {
  const locale = useNumberLocale();
  return (
    <div>
      <h3 className="text-[0.95rem] font-semibold text-ink">{title}</h3>
      <ul className="mt-3 flex flex-col gap-3">
        {items.map((item) => (
          <li key={item.label}>
            <div className="flex items-baseline justify-between gap-3">
              <span className={item.emphasis ? "font-semibold text-ink" : "text-ink"}>
                {item.label}
                {item.share !== undefined && (
                  <span className="tabular ml-2 text-sm text-muted">
                    {formatPercent(item.share, 0, locale)}
                  </span>
                )}
              </span>
              <span className="tabular shrink-0 font-semibold text-ink">{item.value}</span>
            </div>
            {item.share !== undefined && (
              <div
                className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-track"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-accent-strong"
                  style={{ width: `${Math.max(0, Math.min(1, item.share)) * 100}%` }}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
      {total && (
        <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-line pt-3">
          <span className="font-semibold text-ink">{total.label}</span>
          <span className="tabular font-semibold text-ink">{total.value}</span>
        </div>
      )}
    </div>
  );
}

export function FormulaDisclosure({ children }: { children: ReactNode }) {
  const t = useT();
  return (
    <details className="rounded-[var(--radius-control)] bg-raised print:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 font-medium text-ink [&::-webkit-details-marker]:hidden">
        {t("How this was calculated")}
        <span aria-hidden="true" className="plus">
          +
        </span>
      </summary>
      <div className="flex flex-col gap-2 border-t border-line px-4 py-3 text-[0.95rem] text-muted">
        {children}
      </div>
    </details>
  );
}

/** One formula line: readable maths with the user's actual numbers. */
export function FormulaLine({ children }: { children: ReactNode }) {
  return <p className="tabular leading-relaxed break-words">{children}</p>;
}

export function EmptyResultState({
  missing,
  hasErrors,
}: {
  missing: string[];
  hasErrors: boolean;
}) {
  const t = useT();
  return (
    <div className="flex flex-col gap-4" data-testid="empty-result">
      <p className="text-[1.2rem] leading-tight font-bold text-ink">
        {t(hasErrors ? "Fix the highlighted fields" : "Your result appears here")}
      </p>
      {missing.length > 0 && (
        <div>
          <p className="text-[0.95rem] text-muted">{t("Still needed:")}</p>
          <ul className="mt-1.5 flex flex-wrap gap-2">
            {missing.map((m) => (
              <li
                key={m}
                className="rounded-full border border-line-strong px-3 py-1 text-sm text-ink"
              >
                {m}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function WarningList({ warnings }: { warnings: string[] }) {
  const t = useT();
  if (warnings.length === 0) return null;
  return (
    <ul className="flex flex-col gap-2 rounded-[var(--radius-control)] border border-warning/40 bg-warning/10 p-3 text-sm text-ink">
      {warnings.map((w) => (
        <li key={w} className="flex gap-2">
          <span aria-hidden="true" className="font-bold text-warning">
            ?
          </span>
          <span>
            <span className="sr-only">{t("Check:")} </span>
            {w}
          </span>
        </li>
      ))}
    </ul>
  );
}

const buttonClass =
  "inline-flex h-10 items-center justify-center gap-2 rounded-[var(--radius-control)] border border-line-strong bg-surface px-4 text-[0.95rem] font-medium text-ink transition-colors hover:border-focus disabled:cursor-not-allowed disabled:opacity-50";

export function CopyResultButton({
  text,
  calculator,
}: {
  text: string | null;
  calculator: CalculatorId;
}) {
  const t = useT();
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
      track("result_copied", { calculator });
    } catch {
      setStatus("failed");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus("idle"), 2500);
  }

  return (
    <>
      <button type="button" className={buttonClass} disabled={!text} onClick={copy}>
        {t(status === "copied" ? "Copied" : "Copy result")}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {status === "copied"
          ? t("Result copied to clipboard.")
          : status === "failed"
            ? t("Copy failed. Select the result text and copy it manually.")
            : ""}
      </span>
      {status === "failed" && (
        <span className="col-span-full text-sm text-danger" aria-hidden="true">
          {t("Copy failed — select and copy manually.")}
        </span>
      )}
    </>
  );
}

/**
 * Opens the phone's own share menu, or WhatsApp where there is none. The link in the message
 * opens the same calculation.
 */
export function ShareButton({ text, scope }: { text: string | null; scope: ShareScope }) {
  const t = useT();
  const preferences = usePreferences();
  async function share() {
    if (!text) return;
    const figures = writeLink(scope, preferences, recall);
    const message = `${text}\n${location.origin}${location.pathname}#${figures}`;
    if (navigator.share) {
      try {
        await navigator.share({ text: message });
        return;
      } catch (e) {
        // Closing the menu is not a failure.
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener");
  }
  return (
    <button type="button" className={buttonClass} disabled={!text} onClick={share}>
      {t("Share")}
    </button>
  );
}

export function PrintResultButton({ disabled }: { disabled?: boolean }) {
  const t = useT();
  return (
    <button
      type="button"
      className={buttonClass}
      disabled={disabled}
      onClick={() => window.print()}
    >
      {t("Print")}
    </button>
  );
}

export function ExcelButton({
  sheet,
  calculator,
}: {
  /** Built on click; null when there is no valid result. */
  sheet: (() => Sheet) | null;
  calculator: CalculatorId | "car";
}) {
  const t = useT();
  return (
    <button
      type="button"
      className={buttonClass}
      disabled={!sheet}
      aria-label={t("Download as Excel")}
      title={t("Download as Excel")}
      onClick={() => {
        if (!sheet) return;
        downloadXlsx(sheet(), `roadsum-${calculator}.xlsx`);
        if (calculator !== "car") track("result_exported", { calculator });
      }}
    >
      Excel
    </button>
  );
}

/** Inputs summary, shown only when printing so the printout is self-explanatory. */
export function PrintInputs({ items }: { items: { label: string; value: string }[] }) {
  const t = useT();
  if (items.length === 0) return null;
  return (
    <div className="hidden print:block">
      <h3 className="font-semibold">{t("Inputs used")}</h3>
      <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
        {items.map((i) => (
          <div key={i.label} className="contents">
            <dt>{i.label}</dt>
            <dd className="tabular text-right">{i.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
