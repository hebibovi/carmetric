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
import { useLang, useT } from "@/lib/i18n/client";
import { duration, monthCount } from "@/lib/i18n/duration";
import type { MsgKey } from "@/lib/i18n/translate";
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

const LABELS: Record<LoanField, MsgKey> = {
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

export function LoanCalculator() {
  const form = useCalculatorForm({
    fields: FIELDS,
    initialUnits: NO_UNITS,
    bindings: NO_UNITS,
    unitsForSystem: noUnits,
  });
  const [financeFees, setFinanceFees] = useState(false);
  const f = useFormatters();
  const t = useT();
  const lang = useLang();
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
  const { errors, warnings } = fieldMessages(form, outcome, t);
  const ready = outcome.ok && !form.hasParseErrors;
  const r = outcome.ok ? outcome.result : null;

  const field = (name: LoanField) => ({
    value: form.values[name],
    onChange: (v: string) => form.setValue(name, v),
    onBlur: () => form.touch(name),
    error: errors[name],
    warning: warnings[name],
  });
  const money = { currency: f.symbol };

  const copyText =
    ready && r
      ? lines(
          t("CarMetric — Auto loan estimate"),
          `${t("Amount financed")}: ${f.money(r.amountFinanced)}`,
          `${t("APR")}: ${form.values.apr}%`,
          `${t("Loan term")}: ${monthCount(r.termMonths, lang)}`,
          `${t("Monthly payment")}: ${f.money(r.monthlyPayment)}`,
          `${t("Total interest")}: ${f.money(r.totalInterest)}`,
          `${t("Total of payments")}: ${f.money(r.totalScheduledPayments)}`,
          r.upfrontFees > 0 && `${t("Fees paid upfront")}: ${f.money(r.upfrontFees)}`,
          r.extra &&
            t(
              "With {extra} extra per month: paid off in {time}, interest {interest} (saves {saved})",
              {
                extra: f.money(r.extra.extraMonthlyPayment),
                time: monthCount(r.extra.payoffMonths, lang),
                interest: f.money(r.extra.totalInterest),
                saved: f.money(r.extra.interestSaved),
              },
            ),
          t("Illustrative only; lender terms, taxes and fees may differ."),
        )
      : null;

  const sheet = () => ({
    title: t("CarMetric — Auto loan estimate"),
    sections: [
      {
        title: t("Inputs used"),
        rows: FIELDS.filter((k) => numbers[k] !== undefined).map((k) => {
          const value = numbers[k] ?? 0;
          if (k === "apr") return { label: t(LABELS[k]), value, unit: "%" };
          if (k === "termMonths") return { label: t(LABELS[k]), value, unit: t("months") };
          return f.moneyRow(t(LABELS[k]), value);
        }),
      },
      {
        title: t("Result"),
        rows: r
          ? [
              f.moneyRow(t("Monthly payment"), r.monthlyPayment),
              f.moneyRow(t("Amount financed"), r.amountFinanced),
              f.moneyRow(t("Total interest"), r.totalInterest),
              f.moneyRow(t("Total of payments"), r.totalScheduledPayments),
              f.moneyRow(t("Paid upfront"), r.upfrontCash),
              f.moneyRow(t("Total cost of the vehicle"), r.totalCostOfVehicle),
            ]
          : [],
      },
      {
        title: r?.extra
          ? t("With {extra} extra each month", { extra: f.money(r.extra.extraMonthlyPayment) })
          : "",
        rows: r?.extra
          ? [
              { label: t("Paid off in"), value: r.extra.payoffMonths, unit: t("months") },
              { label: t("Time saved"), value: r.extra.monthsSaved, unit: t("months") },
              f.moneyRow(t("Interest"), r.extra.totalInterest),
              f.moneyRow(t("Interest saved"), r.extra.interestSaved),
            ]
          : [],
      },
    ],
    table: r?.schedule.length
      ? {
          title: t("Amortization by year"),
          head: [t("Year"), t("Principal"), t("Interest"), t("Balance")],
          rows: r.schedule.map((y) => [y.year, y.principal, y.interest, y.endingBalance]),
        }
      : undefined,
    note: t("Illustrative only; lender terms, taxes and fees may differ."),
  });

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
      title={t("Auto loan")}
      note={form.note}
      onReset={reset}
      onLoadExample={loadExample}
      copyText={copyText}
      sheet={sheet}
      headline={
        ready && r
          ? { label: t("Estimated monthly payment"), value: f.money(r.monthlyPayment) }
          : null
      }
      announcement={ready && r ? `${t("Monthly payment")}: ${f.money(r.monthlyPayment)}` : ""}
      form={
        <>
          <CalculatorFormSection title={t("Price and what you put down")}>
            <NumberField
              label={t("Vehicle price")}
              required
              {...money}
              {...field("vehiclePrice")}
            />
            <NumberField label={t("Down payment")} {...money} {...field("downPayment")} />
            <NumberField label={t("Trade-in value")} {...money} {...field("tradeInValue")} />
            <NumberField label={t("Fees")} {...money} {...field("fees")} />
            <div className="sm:col-span-2">
              <CheckboxField
                label={t("Add fees to the loan")}
                checked={financeFees}
                onChange={setFinanceFees}
              />
            </div>
          </CalculatorFormSection>
          <CalculatorFormSection title={t("Loan terms")}>
            <NumberField
              label={t("APR")}
              required
              {...field("apr")}
              suffix={<UnitText>%</UnitText>}
            />
            <NumberField
              label={t("Loan term")}
              required
              integer
              {...field("termMonths")}
              suffix={<UnitText>{t("months")}</UnitText>}
              shortcuts={
                <div
                  className="grid grid-cols-7 gap-1"
                  role="group"
                  aria-label={t("Common loan terms")}
                >
                  {SUGGESTED_TERMS.map((months) => (
                    <button
                      key={months}
                      type="button"
                      aria-pressed={form.values.termMonths === String(months)}
                      onClick={() => form.setValue("termMonths", String(months))}
                      className="h-10 rounded-[var(--radius-control)] border border-control text-sm text-muted hover:text-ink aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:text-on-accent"
                    >
                      {months}
                    </button>
                  ))}
                </div>
              }
            />
            <NumberField
              label={t("Extra monthly payment")}
              {...money}
              {...field("extraMonthlyPayment")}
            />
          </CalculatorFormSection>
        </>
      }
      result={
        ready && r ? (
          <>
            <ResultSummaryCard
              label={t("Estimated monthly payment")}
              value={f.money(r.monthlyPayment)}
              sub={t("for {term} at {apr}% APR", {
                term: duration(r.termMonths, lang),
                apr: form.values.apr,
              })}
            />
            <StatGrid
              items={[
                { label: t("Amount financed"), value: f.money(r.amountFinanced) },
                { label: t("Total interest"), value: f.money(r.totalInterest) },
                { label: t("Total of payments"), value: f.money(r.totalScheduledPayments) },
                {
                  label: t("Paid upfront"),
                  value: f.money(r.upfrontCash),
                },
              ]}
            />
            <WarningList warnings={outcome.warnings.map((w) => t(w.text))} />
            <BreakdownList
              title={t("Total cost of the vehicle")}
              items={[
                {
                  label: t("Principal repaid"),
                  value: f.money(r.amountFinanced),
                  share: r.amountFinanced / r.totalCostOfVehicle,
                },
                {
                  label: t("Interest"),
                  value: f.money(r.totalInterest),
                  share: r.totalInterest / r.totalCostOfVehicle,
                },
                {
                  label: t("Down payment and trade-in"),
                  value: f.money(r.downPaymentAndTradeIn),
                  share: r.downPaymentAndTradeIn / r.totalCostOfVehicle,
                },
                ...(r.upfrontFees > 0
                  ? [
                      {
                        label: t("Fees paid upfront"),
                        value: f.money(r.upfrontFees),
                        share: r.upfrontFees / r.totalCostOfVehicle,
                      },
                    ]
                  : []),
              ]}
              total={{ label: t("Total"), value: f.money(r.totalCostOfVehicle) }}
            />
            {r.extra && (
              <div className="rounded-[var(--radius-control)] border border-line p-4">
                <h3 className="font-semibold text-ink">
                  {t("With {extra} extra each month", {
                    extra: f.money(r.extra.extraMonthlyPayment),
                  })}
                </h3>
                <div className="mt-3">
                  <StatGrid
                    items={[
                      { label: t("Paid off in"), value: duration(r.extra.payoffMonths, lang) },
                      { label: t("Time saved"), value: duration(r.extra.monthsSaved, lang) },
                      { label: t("Interest"), value: f.money(r.extra.totalInterest) },
                      { label: t("Interest saved"), value: f.money(r.extra.interestSaved) },
                    ]}
                  />
                </div>
              </div>
            )}
            {r.schedule.length > 0 && (
              <details className="group rounded-[var(--radius-control)] border border-line">
                <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-medium text-ink [&::-webkit-details-marker]:hidden">
                  {t("Amortization by year")}
                  <span aria-hidden="true" className="text-muted group-open:rotate-45">
                    +
                  </span>
                </summary>
                <div className="overflow-x-auto border-t border-line">
                  <table className="tabular w-full text-sm">
                    <caption className="sr-only">
                      {t("Principal, interest and remaining balance for each year of the loan")}
                    </caption>
                    <thead>
                      <tr className="text-left text-muted">
                        <th scope="col" className="px-4 py-2 font-medium">
                          {t("Year")}
                        </th>
                        <th scope="col" className="px-2 py-2 text-right font-medium">
                          {t("Principal")}
                        </th>
                        <th scope="col" className="px-2 py-2 text-right font-medium">
                          {t("Interest")}
                        </th>
                        <th scope="col" className="px-4 py-2 text-right font-medium">
                          {t("Balance")}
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
                {t(
                  financeFees
                    ? "Amount financed = price + fees − down payment − trade-in = {amount}"
                    : "Amount financed = price − down payment − trade-in = {amount}",
                  { amount: f.money(r.amountFinanced) },
                )}
              </FormulaLine>
              <FormulaLine>
                {t("Monthly rate r = {apr}% ÷ 100 ÷ 12 = {rate}", {
                  apr: form.values.apr,
                  rate: f.num(r.monthlyRate, 6),
                })}
              </FormulaLine>
              <FormulaLine>{`${r.monthlyRate > 0 ? t("Payment = P × r × (1 + r)^n ÷ ((1 + r)^n − 1) with n = {n}", { n: r.termMonths }) : t("At 0% APR, payment = P ÷ n = {amount} ÷ {n}", { amount: f.money(r.amountFinanced), n: r.termMonths })} = ${f.money(r.monthlyPayment)}`}</FormulaLine>
              <FormulaLine>
                {t("Total interest = {payment} × {n} − {amount} = {interest}", {
                  payment: f.money(r.monthlyPayment),
                  n: r.termMonths,
                  amount: f.money(r.amountFinanced),
                  interest: f.money(r.totalInterest),
                })}
              </FormulaLine>
            </FormulaDisclosure>
            <PrintInputs
              items={FIELDS.filter((k) => form.values[k].trim() !== "").map((k) => ({
                label: t(LABELS[k]),
                value:
                  k === "apr"
                    ? `${form.values[k]}%`
                    : k === "termMonths"
                      ? monthCount(r.termMonths, lang)
                      : f.money(numbers[k] ?? 0),
              }))}
            />
          </>
        ) : (
          <EmptyResultState
            missing={missingFields(outcome, LABELS, t)}
            hasErrors={hasNonRequiredErrors(outcome, Object.keys(form.parseErrors).length)}
          />
        )
      }
    />
  );
}
