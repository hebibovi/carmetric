"use client";

import { type CSSProperties, useId } from "react";
import { useT } from "@/lib/i18n/client";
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
}: {
  label: string;
  unit: string;
  value: string;
  onChange: (raw: string) => void;
  onBlur?: () => void;
  error?: string;
  warning?: string;
  /** The value as a number; undefined while it is empty or cannot be read. */
  number: number | undefined;
  onSlide: (value: number) => void;
  /** The slider's ends. A typed number may lie outside them. */
  min: number;
  max: number;
  step: number;
  /** A number with its unit, for the ends and for screen readers. */
  format: (value: number) => string;
  integer?: boolean;
}) {
  const t = useT();
  const id = useId();
  const shown = Math.min(max, Math.max(min, number ?? min));
  const message = error ?? warning;
  return (
    <div className="min-w-0 sm:col-span-2">
      <div className="flex items-center justify-between gap-4">
        <label htmlFor={id} className="text-[0.95rem] font-medium text-ink">
          {label}
        </label>
        <span
          className={`flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] border px-2.5 text-[1.2rem] font-bold text-ink has-[input:focus]:ring-1 ${
            error
              ? "border-danger has-[input:focus]:ring-danger"
              : "border-line hover:border-control has-[input:focus]:border-focus has-[input:focus]:ring-focus"
          }`}
        >
          <input
            id={id}
            type="text"
            inputMode={integer ? "numeric" : "decimal"}
            autoComplete="off"
            value={value}
            placeholder="—"
            aria-required
            aria-invalid={error ? true : undefined}
            aria-describedby={message ? `${id}-message` : undefined}
            onChange={(e) => onChange(e.target.value)}
            onFocus={(e) => e.target.select()}
            onClick={(e) => e.currentTarget.select()}
            onBlur={onBlur}
            style={{ width: `${Math.min(8, Math.max(2, value.length)) + 0.5}ch` }}
            className="tabular h-full bg-transparent text-right outline-none"
          />
          <span className="whitespace-nowrap">{unit}</span>
        </span>
      </div>
      <input
        type="range"
        className="slider mt-1"
        aria-label={t("{label}, slider", { label })}
        aria-valuetext={number === undefined ? "—" : format(number)}
        min={min}
        max={max}
        step={step}
        value={shown}
        style={{ "--filled": (shown - min) / (max - min) } as CSSProperties}
        onChange={(e) => onSlide(Number(e.target.value))}
      />
      <div aria-hidden="true" className="tabular flex justify-between text-sm text-muted">
        <span>{format(min)}</span>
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
