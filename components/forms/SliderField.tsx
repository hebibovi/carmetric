"use client";

import { type CSSProperties, useId, useLayoutEffect, useRef, useState } from "react";
import { groupDigits } from "@/lib/formatting/format";
import { useNumberLocale, useT } from "@/lib/i18n/client";
import { InputError, InputWarning } from "./InputError";

/** A slider with its value above it on the right, where an exact number can be typed too. */
export function SliderField({
  label,
  unit,
  value,
  onChange,
  onBlur,
  error,
  warning,
  number,
  onSlide,
  min,
  max,
  step,
  format,
  integer,
  optional,
  detail,
}: {
  label: string;
  unit: string;
  value: string;
  onChange: (raw: string) => void;
  onBlur?: () => void;
  error?: string;
  warning?: string;
  /** Where the handle stands; undefined while the value is empty or cannot be read. */
  number: number | undefined;
  onSlide: (value: number) => void;
  /** The slider's ends. A typed number may lie outside them. */
  min: number;
  max: number;
  step: number;
  /** A number with its unit, for the ends and for screen readers. */
  format: (value: number) => string;
  integer?: boolean;
  optional?: boolean;
  /** Shown between the ends, e.g. the share that an amount makes. */
  detail?: string;
}) {
  const t = useT();
  const id = useId();
  const locale = useNumberLocale();
  const [editing, setEditing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  // Focus takes the separators out, which undoes the selection.
  useLayoutEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);
  const text = editing ? value : groupDigits(value, locale);
  const shown = Math.min(max, Math.max(min, number ?? min));
  const message = error ?? warning;
  return (
    <div className="mt-1 min-w-0 sm:col-span-2">
      <div className="flex items-center justify-between gap-4">
        <label htmlFor={id} className="text-[1.0625rem] text-muted">
          {label}
        </label>
        <span
          className={`flex h-9 items-center gap-1.5 border-b-2 text-[1.375rem] font-semibold text-ink ${
            error
              ? "border-danger"
              : "border-transparent hover:border-line-strong has-[input:focus]:border-focus"
          }`}
        >
          <input
            ref={input}
            id={id}
            type="text"
            inputMode={integer ? "numeric" : "decimal"}
            autoComplete="off"
            value={text}
            placeholder="—"
            aria-required={!optional || undefined}
            aria-invalid={error ? true : undefined}
            aria-describedby={message ? `${id}-message` : undefined}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => setEditing(true)}
            onClick={(e) => e.currentTarget.select()}
            onBlur={() => {
              setEditing(false);
              onBlur?.();
            }}
            style={{ width: `${Math.min(11, Math.max(1, text.length)) + 0.1}ch` }}
            className="tabular h-full bg-transparent text-right outline-none"
          />
          <span className="whitespace-nowrap">{unit}</span>
        </span>
      </div>
      <input
        type="range"
        className="slider"
        aria-label={t("{label}, slider", { label })}
        aria-valuetext={number === undefined ? "—" : format(number)}
        min={min}
        max={max}
        step={step}
        value={shown}
        style={{ "--filled": (shown - min) / (max - min) } as CSSProperties}
        onChange={(e) => onSlide(Number(e.target.value))}
      />
      <div aria-hidden="true" className="tabular flex justify-between text-muted">
        <span>{format(min)}</span>
        {detail && <span className="font-semibold text-ink">{detail}</span>}
        <span>{format(max)}</span>
      </div>
      {message && (
        <div className="mt-1.5">
          {error ? (
            <InputError id={`${id}-message`}>{error}</InputError>
          ) : (
            <InputWarning id={`${id}-message`}>{warning}</InputWarning>
          )}
        </div>
      )}
    </div>
  );
}
