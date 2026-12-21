"use client";

import { useMemo, useState } from "react";
import { calculateLoan, type LoanField, SUGGESTED_TERMS } from "@/lib/calculations/loan";
import {
  CalculatorFormSection,
  CheckboxField,
  NumberField,
  UnitText,
} from "@/components/forms/fields";
import {
  BreakdownList,
  EmptyResultState,
  FormulaDisclosure,
  FormulaLine,
  PrintInputs,
  ResultSummaryCard,
  StatGrid,
  WarningList,
} from "@/components/results/results";
import { CalculatorShell } from "./CalculatorShell";
import { fieldMessages, useCalculatorForm } from "./useCalculatorForm";
import { useFormatters } from "./useFormatters";
import { hasNonRequiredErrors, lines, missingFields } from "./shared";

const FIELDS = [
  "vehiclePrice",
  "downPayment",
  "tradeInValue",
  "fees",
  "apr",
  "termMonths",
  "extraMonthlyPayment",
] as const satisfies readonly LoanField[];

const LABELS: Record<LoanField, string> = {
  vehiclePrice: "Vehicle price",
  downPayment: "Down payment",
  tradeInValue: "Trade-in value",
  fees: "Fees",
  apr: "APR",
  termMonths: "Loan term",
  extraMonthlyPayment: "Extra monthly payment",
};

const NO_UNITS = {};
const noUnits = () => NO_UNITS;

const EXAMPLE = {
  vehiclePrice: "32000",
  downPayment: "5000",
  tradeInValue: "3000",
  fees: "800",
  apr: "6.9",
  termMonths: "60",
  extraMonthlyPayment: "",
};
const EXAMPLES = { metric: EXAMPLE, us: EXAMPLE };

function months(n: number): string {
  const y = Math.floor(n / 12);
  const m = n % 12;
  const parts = [];
  if (y) parts.push(`${y} year${y === 1 ? "" : "s"}`);
  if (m) parts.push(`${m} month${m === 1 ? "" : "s"}`);
  return parts.join(" ") || "0 months";
}

export function LoanCalculator() {
  const form = useCalculatorForm({
    fields: FIELDS,
    initialUnits: NO_UNITS,
    bindings: NO_UNITS,
    unitsForSystem: noUnits,
  });
  const [financeFees, setFinanceFees] = useState(false);
  const f = useFormatters();
  const { numbers } = form;

  const outcome = useMemo(
    () =>
      calculateLoan({
        vehiclePrice: numbers.vehiclePrice,
        downPayment: numbers.downPayment,
        tradeInValue: numbers.tradeInValue,
        fees: numbers.fees,
        financeFees,
        apr: numbers.apr,
        termMonths: numbers.termMonths,
        extraMonthlyPayment: numbers.extraMonthlyPayment,
      }),
    [numbers, financeFees],
  );
  const { errors, warnings } = fieldMessages(form, outcome);
  const ready = outcome.ok && !form.hasParseErrors;
  const r = outcome.ok ? outcome.result : null;

  const field = (name: LoanField) => ({
    value: form.values[name],
    onChange: (v: string) => form.setValue(name, v),
    onBlur: () => form.touch(name),
    error: errors[name],
    warning: warnings[name],
  });
  const money = { prefix: f.symbol };

  const copyText =
    ready && r
      ? lines(
          "CarMetric — Auto loan estimate",
          `Amount financed: ${f.money(r.amountFinanced)}`,
          `APR: ${form.values.apr}% over ${r.termMonths} months`,
          `Monthly payment: ${f.money(r.monthlyPayment)}`,
          `Total interest: ${f.money(r.totalInterest)}`,
          `Total of scheduled payments: ${f.money(r.totalScheduledPayments)}`,
          r.upfrontFees > 0 && `Fees paid upfront: ${f.money(r.upfrontFees)}`,
          r.extra &&
            `With ${f.money(r.extra.extraMonthlyPayment)} extra per month: paid off in ${r.extra.payoffMonths} months, interest ${f.money(r.extra.totalInterest)} (saves ${f.money(r.extra.interestSaved)})`,
          "Illustrative only; lender terms, taxes and fees may differ.",
        )
      : null;

  const reset = () => {
    form.reset();
    setFinanceFees(false);
  };
  const loadExample = () => {
    form.load(EXAMPLES);
    setFinanceFees(false);
  };

  return (
    <CalculatorShell
      calculator="loan"
      title="Auto loan"
      note={form.note}
      onReset={reset}
      onLoadExample={loadExample}
      copyText={copyText}
      announcement={ready && r ? `Monthly payment ${f.money(r.monthlyPayment)}` : ""}
      form={
        <>
          <CalculatorFormSection title="Price and what you put down">
            <NumberField label="Vehicle price" required {...money} {...field("vehiclePrice")} />
            <NumberField label="Down payment" {...money} {...field("downPayment")} />
            <NumberField
              label="Trade-in value"
              {...money}
              {...field("tradeInValue")}
              hint="Net of any amount still owed on the trade-in."
            />
            <NumberField
              label="Fees"
              {...money}
              {...field("fees")}
              hint="Documentation, origination or dealer fees."
            />
            <div className="sm:col-span-2">
              <CheckboxField
                label="Add fees to the loan"
                checked={financeFees}
                onChange={setFinanceFees}
                hint={
                  financeFees
                    ? "Fees are financed and accrue interest."
                    : "Fees are paid upfront and shown separately."
                }
              />
            </div>
          </CalculatorFormSection>
          <CalculatorFormSection
            title="Loan terms"
            description="Assumes a fixed APR with equal monthly payments."
          >
            <NumberField
              label="APR"
              required
              {...field("apr")}
              suffix={<UnitText>%</UnitText>}
              hint="Annual percentage rate. 0 is allowed."
            />
            <div className="flex flex-col gap-2">
              <NumberField
                label="Loan term"
                required
                integer
                {...field("termMonths")}
                suffix={<UnitText>months</UnitText>}
              />
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Common loan terms">
                {SUGGESTED_TERMS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={form.values.termMonths === String(t)}
                    onClick={() => form.setValue("termMonths", String(t))}
                    className="h-9 min-w-11 rounded-full border border-line-strong px-2.5 text-sm text-muted hover:text-ink aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:text-on-accent"
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <NumberField
              label="Extra monthly payment"
              {...money}
              {...field("extraMonthlyPayment")}
              hint="See how much sooner you’d finish and the interest you’d save."
            />
          </CalculatorFormSection>
        </>
      }
      result={
        ready && r ? (
          <>
            <ResultSummaryCard
              label="Estimated monthly payment"
              value={f.money(r.monthlyPayment)}
              sub={`for ${months(r.termMonths)} at ${form.values.apr}% APR`}
            />
            <StatGrid
              items={[
                { label: "Amount financed", value: f.money(r.amountFinanced) },
                { label: "Total interest", value: f.money(r.totalInterest) },
                { label: "Total of payments", value: f.money(r.totalScheduledPayments) },
                {
                  label: "Paid upfront",
                  value: f.money(r.upfrontCash),
                  hint:
                    r.upfrontFees > 0 ? `includes ${f.money(r.upfrontFees)} fees` : "down payment",
                },
              ]}
            />
            <WarningList warnings={outcome.warnings.map((w) => w.message)} />
            <BreakdownList
              title="Total cost of the vehicle"
              items={[
                {
                  label: "Principal repaid",
                  value: f.money(r.amountFinanced),
                  share: r.amountFinanced / r.totalCostOfVehicle,
                },
                {
                  label: "Interest",
                  value: f.money(r.totalInterest),
                  share: r.totalInterest / r.totalCostOfVehicle,
                },
                {
                  label: "Down payment and trade-in",
                  value: f.money(r.downPaymentAndTradeIn),
                  share: r.downPaymentAndTradeIn / r.totalCostOfVehicle,
                },
                ...(r.upfrontFees > 0
                  ? [
                      {
                        label: "Fees paid upfront",
                        value: f.money(r.upfrontFees),
                        share: r.upfrontFees / r.totalCostOfVehicle,
                      },
                    ]
                  : []),
              ]}
              total={{ label: "Total", value: f.money(r.totalCostOfVehicle) }}
            />
            {r.extra && (
              <div className="rounded-[var(--radius-control)] border border-line p-4">
                <h3 className="font-semibold text-ink">
                  With {f.money(r.extra.extraMonthlyPayment)} extra each month
                </h3>
                <p className="mt-1 text-sm text-muted">
                  A separate scenario — the scheduled payment above does not change.
                </p>
                <div className="mt-3">
                  <StatGrid
                    items={[
                      { label: "Paid off in", value: months(r.extra.payoffMonths) },
                      { label: "Time saved", value: months(r.extra.monthsSaved) },
                      { label: "Interest", value: f.money(r.extra.totalInterest) },
                      { label: "Interest saved", value: f.money(r.extra.interestSaved) },
                    ]}
                  />
                </div>
              </div>
            )}
            {r.schedule.length > 0 && (
              <details className="group rounded-[var(--radius-control)] border border-line">
                <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-medium text-ink [&::-webkit-details-marker]:hidden">
                  Amortization by year
                  <span aria-hidden="true" className="text-muted group-open:rotate-45">
                    +
                  </span>
                </summary>
                <div className="overflow-x-auto border-t border-line">
                  <table className="tabular w-full text-sm">
                    <caption className="sr-only">
                      Principal, interest and remaining balance for each year of the loan
                    </caption>
                    <thead>
                      <tr className="text-left text-muted">
                        <th scope="col" className="px-4 py-2 font-medium">
                          Year
                        </th>
                        <th scope="col" className="px-2 py-2 text-right font-medium">
                          Principal
                        </th>
                        <th scope="col" className="px-2 py-2 text-right font-medium">
                          Interest
                        </th>
                        <th scope="col" className="px-4 py-2 text-right font-medium">
                          Balance
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.schedule.map((y) => (
                        <tr key={y.year} className="border-t border-line">
                          <th scope="row" className="px-4 py-2 text-left font-medium">
                            {y.year}
                          </th>
                          <td className="px-2 py-2 text-right">{f.money(y.principal)}</td>
                          <td className="px-2 py-2 text-right">{f.money(y.interest)}</td>
                          <td className="px-4 py-2 text-right">{f.money(y.endingBalance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            )}
            <FormulaDisclosure>
              <FormulaLine>
                Amount financed = price{financeFees ? " + fees" : ""} − down payment − trade-in ={" "}
                {f.money(r.amountFinanced)}
              </FormulaLine>
              <FormulaLine>
                Monthly rate r = {form.values.apr}% ÷ 100 ÷ 12 = {f.num(r.monthlyRate, 6)}
              </FormulaLine>
              <FormulaLine>
                {r.monthlyRate > 0
                  ? `Payment = P × r × (1 + r)^n ÷ ((1 + r)^n − 1) with n = ${r.termMonths}`
                  : `At 0% APR, payment = P ÷ n = ${f.money(r.amountFinanced)} ÷ ${r.termMonths}`}{" "}
                = {f.money(r.monthlyPayment)}
              </FormulaLine>
              <FormulaLine>
                Total interest = {f.money(r.monthlyPayment)} × {r.termMonths} −{" "}
                {f.money(r.amountFinanced)} = {f.money(r.totalInterest)}
              </FormulaLine>
            </FormulaDisclosure>
            <p className="text-sm text-muted">
              Illustrative calculator only. Lender fees, taxes, compounding, payment timing and
              lender-specific terms may differ.
            </p>
            <PrintInputs
              items={FIELDS.filter((k) => form.values[k].trim() !== "").map((k) => ({
                label: LABELS[k],
                value:
                  k === "apr"
                    ? `${form.values[k]}%`
                    : k === "termMonths"
                      ? `${form.values[k]} months`
                      : f.money(numbers[k] ?? 0),
              }))}
            />
          </>
        ) : (
          <EmptyResultState
            missing={missingFields(outcome, LABELS)}
            hasErrors={hasNonRequiredErrors(outcome, Object.keys(form.parseErrors).length)}
            onLoadExample={loadExample}
          />
        )
      }
    />
  );
}
