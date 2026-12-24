"use client";

import type { CSSProperties } from "react";

/** Slider under a number field, for choosing a common value without typing. */
export function RangeSlider({
  label,
  value,
  valueText,
  marks,
  step,
  onChange,
}: {
  label: string;
  /** Undefined while the field is empty or not a number. */
  value: number | undefined;
  valueText: string;
  /** Labelled positions, evenly spaced; the first and last are the ends of the slider. */
  marks: readonly number[];
  step: number;
  onChange: (value: number) => void;
}) {
  const min = marks[0];
  const max = marks[marks.length - 1];
  const shown = Math.min(max, Math.max(min, value ?? min));
  return (
    <div>
      <input
        type="range"
        className="slider"
        aria-label={label}
        aria-valuetext={valueText}
        min={min}
        max={max}
        step={step}
        value={shown}
        data-empty={value === undefined || undefined}
        style={{ "--filled": (shown - min) / (max - min) } as CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
        // The handle already stands at the first value, so choosing that one is no change.
        onClick={(e) => value === undefined && onChange(Number(e.currentTarget.value))}
      />
      <div aria-hidden="true" className="tabular flex justify-between text-sm">
        {marks.map((mark) => (
          <span
            key={mark}
            onClick={() => onChange(mark)}
            className={`w-6 cursor-pointer pb-1 text-center select-none hover:text-ink ${
              mark === value ? "font-semibold text-ink" : "text-muted"
            }`}
          >
            {mark}
          </span>
        ))}
      </div>
    </div>
  );
}
