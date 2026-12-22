"use client";

import { useT } from "@/lib/i18n/client";
import { type ReactNode, useId } from "react";
import { InputError, InputWarning } from "./InputError";

const controlBase =
  "h-12 w-full min-w-0 bg-transparent px-3 text-[1.0625rem] text-ink tabular outline-none placeholder:text-muted/60";

export interface NumberFieldProps {
  label: string;
  value: string;
  onChange: (raw: string) => void;
  onBlur?: () => void;
  /** Static text or a control (e.g. a unit select) shown after the input. */
  suffix?: ReactNode;
  /** Usually the currency symbol. */
  prefix?: ReactNode;
  hint?: ReactNode;
  error?: string;
  warning?: string;
  required?: boolean;
  optionalLabel?: string;
  integer?: boolean;
  placeholder?: string;
  name?: string;
}

export function NumberField({
  label,
  value,
  onChange,
  onBlur,
  suffix,
  prefix,
  hint,
  error,
  warning,
  required,
  optionalLabel,
  integer,
  placeholder,
  name,
}: NumberFieldProps) {
  const id = useId();
  const t = useT();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const warnId = `${id}-warn`;
  const optId = `${id}-opt`;
  const describedBy =
    [
      !required ? optId : null,
      hint ? hintId : null,
      error ? errorId : null,
      !error && warning ? warnId : null,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-[0.95rem]">
        <label htmlFor={id} className="font-medium text-ink">
          {label}
        </label>
        {!required && (
          <span id={optId} className="text-sm text-muted">
            {optionalLabel ?? t("optional")}
          </span>
        )}
      </div>
      <div
        className={`flex items-stretch overflow-hidden rounded-[var(--radius-control)] border bg-surface transition-colors focus-within:border-accent ${
          error ? "border-danger" : "border-line-strong"
        }`}
      >
        {prefix && (
          <span className="flex items-center pl-3 text-muted select-none" aria-hidden="true">
            {prefix}
          </span>
        )}
        <input
          id={id}
          name={name}
          type="text"
          inputMode={integer ? "numeric" : "decimal"}
          autoComplete="off"
          spellCheck={false}
          className={controlBase}
          value={value}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
        />
        {suffix && (
          <span className="flex shrink-0 items-center border-l border-line bg-raised text-[0.95rem] text-muted">
            {suffix}
          </span>
        )}
      </div>
      {hint && (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {error ? (
        <InputError id={errorId}>{error}</InputError>
      ) : warning ? (
        <InputWarning id={warnId}>{warning}</InputWarning>
      ) : null}
    </div>
  );
}

/** Static unit text for a NumberField suffix. */
export function UnitText({ children }: { children: ReactNode }) {
  return <span className="px-3">{children}</span>;
}

export interface Option<T extends string> {
  value: T;
  label: string;
}

/** Compact select used inside a NumberField suffix to pick the unit. */
export function InlineUnitSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <select
      aria-label={label}
      className="h-full cursor-pointer appearance-none bg-raised py-0 pr-8 pl-3 text-[0.95rem] text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
      style={{
        backgroundImage:
          "linear-gradient(45deg, transparent 50%, currentColor 50%), linear-gradient(135deg, currentColor 50%, transparent 50%)",
        backgroundPosition: "right 14px center, right 9px center",
        backgroundSize: "5px 5px, 5px 5px",
        backgroundRepeat: "no-repeat",
      }}
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  hint,
  placeholder,
  disabled,
}: {
  label: string;
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  hint?: string;
  /** Shown as an unselectable first entry while `value` is empty. */
  placeholder?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-[0.95rem] font-medium text-ink">
        {label}
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-12 w-full min-w-0 disabled:cursor-not-allowed disabled:opacity-60 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-ink outline-none focus:border-accent"
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

/** Radio group rendered as a segmented control. Keyboard: arrow keys move between options. */
export function SegmentedUnitControl<T extends string>({
  legend,
  value,
  options,
  onChange,
  hideLegend,
}: {
  legend: string;
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  hideLegend?: boolean;
}) {
  const name = useId();
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className={hideLegend ? "sr-only" : "mb-1.5 text-[0.95rem] font-medium text-ink"}>
        {legend}
      </legend>
      <div className="inline-flex w-fit flex-wrap rounded-[var(--radius-control)] border border-line-strong bg-surface p-1">
        {options.map((o) => {
          const checked = o.value === value;
          return (
            <label
              key={o.value}
              className={`relative cursor-pointer rounded-[9px] px-3.5 py-2 text-[0.95rem] transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
                checked ? "bg-accent font-semibold text-on-accent" : "text-muted hover:text-ink"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={checked}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function CheckboxField({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-1 size-5 shrink-0 cursor-pointer accent-[var(--accent-strong)]"
      />
      <div>
        <label htmlFor={id} className="cursor-pointer font-medium text-ink">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="text-sm text-muted">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}

export function CalculatorFormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="border-t border-line pt-6 first:border-t-0 first:pt-0">
      <h2 id={id} className="font-display text-[1.4rem] leading-tight font-semibold text-ink">
        {title}
      </h2>
      {description && <p className="mt-1 max-w-[62ch] text-[0.95rem] text-muted">{description}</p>}
      <div className="mt-4 grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}
