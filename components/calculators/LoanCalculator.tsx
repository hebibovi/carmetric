"use client";

import { useMemo } from "react";
import { calculateLoan, type LoanField } from "@/lib/calculations/loan";
import { SliderField } from "@/components/forms/SliderField";
import { CalculatorFormSection, NumberField } from "@/components/forms/fields";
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
import { useKeptState } from "@/lib/storage/kept";
import { parseStrictNumber } from "@/lib/validation/parse";
import { duration, monthCount } from "@/lib/i18n/duration";
import type { MsgKey } from "@/lib/i18n/translate";
import { hasNonRequiredErrors, lines, missingFields } from "./shared";

const FIELDS = [
  "vehiclePrice",
  "downPayment",
  "apr",
  "termMonths",
] as const satisfies readonly LoanField[];

const LABELS: Record<LoanField, MsgKey> = {
  vehiclePrice: "Vehicle price",
  downPayment: "Down payment",
  apr: "APR",
  termMonths: "Loan term",
};

const NO_UNITS = {};
const noUnits = () => NO_UNITS;

/** What the sliders cover; other numbers can be typed. */
const DOWN_PAYMENT_RANGE = { min: 0, max: 50, step: 1 };
const TERM_RANGE = { min: 3, max: 59, step: 1 };
const APR_RANGE = { min: 10.9, max: 42.2, step: 0.1 };
/** Where the sliders start. */
const INITIAL = { apr: "12", termMonths: "40" };

const EXAMPLE = {
  vehiclePrice: "32000",
  downPayment: "5000",
  ...INITIAL,
};
const EXAMPLES = { metric: EXAMPLE, us: EXAMPLE };

export function LoanCalculator() {
  const form = useCalculatorForm({
    id: "loan",
    fields: FIELDS,
    initialUnits: NO_UNITS,
    bindings: NO_UNITS,
    unitsForSystem: noUnits,
    initialValues: INITIAL,
  });
  const f = useFormatters();
  const t = useT();
  const lang = useLang();
  const { numbers } = form;
  /** Per cent set with the slider. The amount then follows the price; a typed amount stays. */
  const [downShare, setDownShare] = useKeptState<number | null>("loan.downShare", null);
  const { vehiclePrice, downPayment } = numbers;
  const downPercent =
    downShare ??
    (vehiclePrice && downPayment !== undefined ? (downPayment / vehiclePrice) * 100 : undefined);
  const percent = (n: number) => `${f.num(n, 1)} %`;
  const putDown = (share: number, price: number | undefined) =>
    price === undefined
      ? form.setValue("downPayment", "")
      : form.fill("downPayment", (price * share) / 100, 0);

  const outcome = useMemo(
    () =>
      calculateLoan({
        vehiclePrice: numbers.vehiclePrice,
        downPayment: numbers.downPayment,
        apr: numbers.apr,
        termMonths: numbers.termMonths,
      }),
    [numbers],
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
              f.moneyRow(t("Total cost of the vehicle"), r.totalCostOfVehicle),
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

  return (
    <CalculatorShell
      calculator="loan"
      title={t("Auto loan")}
      note={form.note}
      onReset={() => {
        form.reset();
        setDownShare(null);
      }}
      onLoadExample={() => {
        form.load(EXAMPLES);
        setDownShare(null);
      }}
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
            <div className="sm:col-span-2">
              <NumberField
                label={t("Vehicle price")}
                required
                {...money}
                {...field("vehiclePrice")}
                onChange={(raw) => {
                  form.setValue("vehiclePrice", raw);
                  const price = parseStrictNumber(raw, lang !== "en");
                  if (downShare !== null)
                    putDown(downShare, price.kind === "number" ? price.value : undefined);
                }}
              />
            </div>
            <SliderField
              label={t("Down payment")}
              unit={f.symbol}
              optional
              {...field("downPayment")}
              onChange={(raw) => {
                setDownShare(null);
                form.setValue("downPayment", raw);
              }}
              number={downPercent}
              onSlide={(share) => {
                setDownShare(share);
                putDown(share, vehiclePrice);
              }}
              {...DOWN_PAYMENT_RANGE}
              format={percent}
              detail={downPercent === undefined ? undefined : percent(downPercent)}
            />
          </CalculatorFormSection>
          <CalculatorFormSection title={t("Loan terms")}>
            <SliderField
              label={t("Loan term")}
              unit={t("months")}
              integer
              {...field("termMonths")}
              number={numbers.termMonths}
              onSlide={(months) => form.fill("termMonths", months, 0)}
              {...TERM_RANGE}
              format={(months) => monthCount(months, lang)}
            />
            <SliderField
              label={t("APR")}
              unit="%"
              {...field("apr")}
              number={numbers.apr}
              onSlide={(rate) => form.fill("apr", rate, 1)}
              {...APR_RANGE}
              format={(rate) => `${f.num(rate)} %`}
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
                  label: t("Down payment"),
                  value: f.money(r.downPayment),
                  share: r.downPayment / r.totalCostOfVehicle,
                },
              ]}
              total={{ label: t("Total"), value: f.money(r.totalCostOfVehicle) }}
            />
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
                {t("Amount financed = price − down payment = {amount}", {
                  amount: f.money(r.amountFinanced),
                })}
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
