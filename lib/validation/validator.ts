/**
 * Shared, UI-independent validation layer used by every calculation module.
 *
 * Calculation inputs carry `number | undefined` for numeric fields: `undefined` means
 * "left empty". Each module builds a Validator, records field-specific issues, and
 * returns a typed CalcOutcome.
 */

export const EPSILON = 1e-9;

export type IssueCode =
  | "required"
  | "not_finite"
  | "must_be_positive"
  | "must_be_non_negative"
  | "must_be_integer"
  | "out_of_range"
  | "invalid_combination"
  | "unusual_value";

export interface FieldIssue<F extends string = string> {
  field: F;
  code: IssueCode;
  message: string;
}

export type CalcOutcome<R, F extends string = string> =
  | { ok: true; result: R; warnings: FieldIssue<F>[] }
  | { ok: false; errors: FieldIssue<F>[]; warnings: FieldIssue<F>[] };

interface RangeOptions {
  min?: number;
  max?: number;
  /** When true, min is exclusive (value must be > min). */
  minExclusive?: boolean;
  /** When true, max is exclusive (value must be < max). */
  maxExclusive?: boolean;
  integer?: boolean;
}

export class Validator<F extends string> {
  readonly errors: FieldIssue<F>[] = [];
  readonly warnings: FieldIssue<F>[] = [];

  hasError(field: F): boolean {
    return this.errors.some((e) => e.field === field);
  }

  get valid(): boolean {
    return this.errors.length === 0;
  }

  error(field: F, code: IssueCode, message: string): void {
    if (!this.hasError(field)) this.errors.push({ field, code, message });
  }

  warn(field: F, message: string): void {
    this.warnings.push({ field, code: "unusual_value", message });
  }

  /**
   * Validates a numeric field. Returns the value when it is present and valid,
   * otherwise undefined (and records an error when appropriate).
   */
  number(
    field: F,
    value: number | undefined,
    label: string,
    opts: RangeOptions & { required?: boolean } = {},
  ): number | undefined {
    if (value === undefined) {
      if (opts.required) this.error(field, "required", `${label} is required.`);
      return undefined;
    }
    if (!Number.isFinite(value)) {
      this.error(field, "not_finite", `${label} must be a finite number.`);
      return undefined;
    }
    if (opts.integer && !Number.isInteger(value)) {
      this.error(field, "must_be_integer", `${label} must be a whole number.`);
      return undefined;
    }
    const { min, max, minExclusive, maxExclusive } = opts;
    if (min !== undefined) {
      const tooLow = minExclusive ? value <= min : value < min;
      if (tooLow) {
        if (min === 0) {
          this.error(
            field,
            minExclusive ? "must_be_positive" : "must_be_non_negative",
            minExclusive ? `${label} must be greater than 0.` : `${label} cannot be negative.`,
          );
        } else {
          this.error(
            field,
            "out_of_range",
            `${label} must be ${minExclusive ? "greater than" : "at least"} ${min}.`,
          );
        }
        return undefined;
      }
    }
    if (max !== undefined) {
      const tooHigh = maxExclusive ? value >= max : value > max;
      if (tooHigh) {
        this.error(
          field,
          "out_of_range",
          `${label} must be ${maxExclusive ? "less than" : "at most"} ${max}.`,
        );
        return undefined;
      }
    }
    return value;
  }

  /** Required, finite, > 0. */
  positive(field: F, value: number | undefined, label: string): number | undefined {
    return this.number(field, value, label, { required: true, min: 0, minExclusive: true });
  }

  /** Required, finite, >= 0. */
  nonNegative(field: F, value: number | undefined, label: string): number | undefined {
    return this.number(field, value, label, { required: true, min: 0 });
  }

  /** Optional, finite, >= 0. Empty stays undefined. */
  optionalNonNegative(field: F, value: number | undefined, label: string): number | undefined {
    return this.number(field, value, label, { min: 0 });
  }

  /** Optional, finite, > 0. Empty stays undefined. */
  optionalPositive(field: F, value: number | undefined, label: string): number | undefined {
    return this.number(field, value, label, { min: 0, minExclusive: true });
  }

  warnAbove(field: F, value: number | undefined, threshold: number, message: string): void {
    if (value !== undefined && value > threshold) this.warn(field, message);
  }

  warnBelow(field: F, value: number | undefined, threshold: number, message: string): void {
    if (value !== undefined && value < threshold) this.warn(field, message);
  }

  fail<R>(): CalcOutcome<R, F> {
    return { ok: false, errors: this.errors, warnings: this.warnings };
  }

  succeed<R>(result: R): CalcOutcome<R, F> {
    return { ok: true, result, warnings: this.warnings };
  }
}

/** Sum that treats undefined as "not included" (0). */
export function sumDefined(...values: (number | undefined)[]): number {
  return values.reduce<number>((acc, v) => acc + (v ?? 0), 0);
}
