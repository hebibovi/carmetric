"use client";

import { useNumberLocale, useT } from "@/lib/i18n/client";
import { type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import { groupDigits } from "@/lib/formatting/format";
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
  /** Currency symbol, shown with the unit so that all numbers start on the same line. */
  currency?: ReactNode;
  hint?: ReactNode;
  /** Buttons that fill in common values. */
  shortcuts?: ReactNode;
  error?: string;
  warning?: string;
  required?: boolean;
  optionalLabel?: string;
  integer?: boolean;
  /** Shown without thousands separators, e.g. an engine size. */
  ungrouped?: boolean;
  placeholder?: string;
  name?: string;
  /** For a field in a table, whose column says what it is. */
  hideLabel?: boolean;
}

export function NumberField({
  label,
  value,
  onChange,
  onBlur,
  suffix,
  currency,
  hint,
  shortcuts,
  error,
  warning,
  required,
  optionalLabel,
  integer,
  ungrouped,
  placeholder,
  name,
  hideLabel,
}: NumberFieldProps) {
  const id = useId();
  const [editing, setEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // Focus takes the spaces out of "32.000", which undoes the browser's selection of the number
  // and would make typing add to it. A click places the caret, as usual.
  const clicked = useRef(false);
  useLayoutEffect(() => {
    if (editing && !clicked.current) inputRef.current?.select();
    clicked.current = false;
  }, [editing]);
  const t = useT();
  const locale = useNumberLocale();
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
    <div className="field flex min-w-0 flex-col gap-1.5">
      <div
        className={
          hideLabel ? "sr-only" : "flex items-baseline justify-between gap-3 text-[0.95rem]"
        }
      >
        <label htmlFor={id} className="font-medium text-ink">
          {label}
        </label>
        {!required && (
          <span id={optId} className="shrink-0 text-sm text-muted">
            {optionalLabel ?? t("optional")}
          </span>
        )}
      </div>
      <div
        className={`flex items-stretch overflow-hidden rounded-[var(--radius-control)] border bg-surface transition-colors has-[input:focus]:ring-1 ${
          error
            ? "border-danger has-[input:focus]:ring-danger"
            : "border-control has-[input:focus]:border-focus has-[input:focus]:ring-focus"
        }`}
      >
        <input
          ref={inputRef}
          id={id}
          name={name}
          type="text"
          inputMode={integer ? "numeric" : "decimal"}
          autoComplete="off"
          spellCheck={false}
          className={controlBase}
          value={editing || ungrouped ? value : groupDigits(value, locale)}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
          onPointerDown={() => {
            clicked.current = !editing;
          }}
          onFocus={() => setEditing(true)}
          onBlur={() => {
            setEditing(false);
            onBlur?.();
          }}
        />
        {(currency || suffix) && (
          <span className="unit-box relative flex shrink-0 items-stretch gap-1.5 border-l border-line bg-raised px-3 text-[0.95rem] text-muted">
            {currency && (
              <span
                className="flex cursor-text items-center select-none"
                aria-hidden="true"
                onPointerDown={(e) => {
                  e.preventDefault();
                  inputRef.current?.focus();
                }}
              >
                {currency}
              </span>
            )}
            {suffix}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1.5 empty:hidden">
        {shortcuts}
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
    </div>
  );
}

/** Static unit text for a NumberField suffix. */
export function UnitText({ children }: { children: ReactNode }) {
  return <span className="flex items-center whitespace-nowrap">{children}</span>;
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
  // Nothing to choose from.
  if (options.length === 1) return <UnitText>{options[0].label}</UnitText>;
  // The select lies invisibly over the whole unit box, currency included. That way the focus
  // ring and the list line up with the box, which stays as wide as the chosen unit.
  return (
    <>
      <span
        aria-hidden="true"
        className="select-arrow -mr-3 flex items-center pr-9 whitespace-nowrap text-ink"
      >
        {options.find((o) => o.value === value)?.label}
      </span>
      <select
        aria-label={label}
        className="absolute inset-0 size-full cursor-pointer appearance-none pl-3 text-base opacity-0"
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </>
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
  className = "",
}: {
  label: string;
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  hint?: string;
  /** Shown as an unselectable first entry while `value` is empty. */
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={`field flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-[0.95rem] font-medium text-ink">
        {label}
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(e) => onChange(e.target.value as T)}
        className="select-arrow h-12 w-full min-w-0 cursor-pointer truncate rounded-[var(--radius-control)] border border-control bg-surface pr-9 pl-3 text-ink outline-none focus:border-focus focus:ring-1 focus:ring-focus disabled:cursor-not-allowed disabled:border-line-strong disabled:text-muted"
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
      <div className="flex w-full flex-wrap rounded-[var(--radius-control)] border border-control bg-surface p-1 sm:w-fit">
        {options.map((o) => {
          const checked = o.value === value;
          return (
            <label
              key={o.value}
              className={`relative flex min-h-10 grow cursor-pointer items-center justify-center rounded-[4px] px-2.5 py-2 sm:px-3.5 text-center text-[0.95rem] transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-focus ${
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
        className="checkbox mt-0.5 size-6 shrink-0 cursor-pointer"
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
      <h2 id={id} className="text-[1.125rem] leading-tight font-bold text-ink">
        {title}
      </h2>
      {description && <p className="mt-1 max-w-[62ch] text-[0.95rem] text-muted">{description}</p>}
      <div className="field-grid mt-4 grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}
