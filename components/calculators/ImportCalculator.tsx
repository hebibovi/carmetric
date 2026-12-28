"use client";

import { useMemo } from "react";
import { calculateCarImport, type CarImportField } from "@/lib/calculations/car-import";
import { APR_RANGE, DOWN_PAYMENT_RANGE, LOAN_START, TERM_RANGE } from "@/lib/constants/loan";
import { formatCurrency } from "@/lib/formatting/format";
import { CalculatorFormSection, CheckboxField, NumberField } from "@/components/forms/fields";
import { SliderField } from "@/components/forms/SliderField";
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
import { useLang, useT } from "@/lib/i18n/client";
import { monthCount } from "@/lib/i18n/duration";
import type { MsgKey } from "@/lib/i18n/translate";
import { useKeptState } from "@/lib/storage/kept";
import { CalculatorShell } from "./CalculatorShell";
import { CUSTOMS_LABELS, CustomsFields, MANAT, useCustomsForm } from "./customsForm";
import { hasNonRequiredErrors, lines, missingFields } from "./shared";
import { fieldMessages, useCalculatorForm } from "./useCalculatorForm";
import { useFormatters } from "./useFormatters";

const FIELDS = ["otherCosts", "downPercent", "apr", "termMonths"] as const;
type OwnField = (typeof FIELDS)[number];

const LABELS: Record<CarImportField, MsgKey> = {
  ...CUSTOMS_LABELS,
  otherCosts: "Other costs",
  downPercent: "Down payment",
  apr: "APR",
  termMonths: "Loan term",
};

const NO_UNITS = {};
const noUnits = () => NO_UNITS;
const INITIAL = { downPercent: "20", ...LOAN_START };
const EXAMPLE = { otherCosts: "500", ...INITIAL };
const EXAMPLES = { metric: EXAMPLE, us: EXAMPLE };

export function ImportCalculator() {
  const car = useCustomsForm();
  const form = useCalculatorForm({
    id: "import",
    fields: FIELDS,
    initialUnits: NO_UNITS,
    bindings: NO_UNITS,
    unitsForSystem: noUnits,
    initialValues: INITIAL,
  });
  const [withLoan, setWithLoan] = useKeptState("import.loan", true);
  const f = useFormatters();
  const t = useT();
  const lang = useLang();
  // Like the customs charges, always in manat.
  const azn = (n: number) => formatCurrency(n, "AZN", f.locale);
  const { numbers } = form;

  const outcome = useMemo(
    () =>
      calculateCarImport({
        customs: car.input,
        otherCosts: numbers.otherCosts,
        loan: withLoan ? numbers : undefined,
      }),
    [car.input, numbers, withLoan],
  );
  const { errors, warnings } = fieldMessages<CarImportField, unknown>(form, outcome, t);
  // A slider that is switched off cannot hold up the result.
  const parseErrors =
    Object.keys(car.form.parseErrors).length +
    FIELDS.filter((k) => form.parseErrors[k] && (withLoan || k === "otherCosts")).length;
  const r = outcome.ok && parseErrors === 0 ? outcome.result : null;
  const loan = r?.loan;

  const field = (name: OwnField) => ({
    value: form.values[name],
    onChange: (v: string) => form.setValue(name, v),
    onBlur: () => form.touch(name),
    error: errors[name],
    warning: warnings[name],
  });

  const parts: { label: MsgKey; amount: number }[] = r
    ? [
        { label: "Car price" as const, amount: r.customs.carPrice },
        { label: "Transport and insurance" as const, amount: r.customs.shipping },
        { label: "Customs charges" as const, amount: r.customs.totalCharges },
        { label: "Other costs" as const, amount: r.otherCosts },
        { label: "Loan interest" as const, amount: loan?.totalInterest ?? 0 },
      ].filter((p) => p.amount > 0)
    : [];
  const stats: { label: MsgKey; amount: number }[] = loan
    ? [
        { label: "Monthly payment", amount: loan.monthlyPayment },
        { label: "Down payment", amount: loan.downPayment },
        { label: "Without a loan", amount: r.cashCost },
      ]
    : [];
  const loanInputs = loan
    ? [
        { label: t("Down payment"), value: `${form.values.downPercent}%` },
        { label: t("APR"), value: `${form.values.apr}%` },
        { label: t("Loan term"), value: monthCount(loan.termMonths, lang) },
      ]
    : [];
  const estimateNote = t("Estimate only; customs and the bank set the final amounts.");

  const copyText = r
    ? lines(
        t("CarMetric — Cost of a car from abroad"),
        ...car.printItems.map((i) => `${i.label}: ${i.value}`),
        ...loanInputs.map((i) => `${i.label}: ${i.value}`),
        ...parts.slice(2).map((p) => `${t(p.label)}: ${azn(p.amount)}`),
        `${t("Full cost")}: ${azn(r.totalCost)}`,
        ...stats.map((s) => `${t(s.label)}: ${azn(s.amount)}`),
        estimateNote,
      )
    : null;

  const manat = (label: MsgKey, value: number) => ({
    label: t(label),
    value,
    unit: MANAT,
    money: true,
  });
  const sheet = () => ({
    title: t("CarMetric — Cost of a car from abroad"),
    sections: [
      {
        title: t("Inputs used"),
        rows: [
          ...car.rows,
          ...(numbers.otherCosts ? [manat("Other costs", numbers.otherCosts)] : []),
          ...(loan
            ? [
                { label: t("Down payment"), value: numbers.downPercent ?? 0, unit: "%" },
                { label: t("APR"), value: numbers.apr ?? 0, unit: "%" },
                { label: t("Loan term"), value: loan.termMonths, unit: t("months") },
              ]
            : []),
        ],
      },
      {
        title: t("What the total is made of"),
        rows: parts.map((p) => manat(p.label, p.amount)),
      },
      {
        title: t("Result"),
        rows: r
          ? [manat("Full cost", r.totalCost), ...stats.map((s) => manat(s.label, s.amount))]
          : [],
      },
    ],
    note: estimateNote,
  });

  const total = r ? azn(r.totalCost) : "";
  return (
    <CalculatorShell
      calculator="import"
      title={t("Car from abroad")}
      note={car.form.note && form.note}
      onReset={() => {
        car.reset();
        form.reset();
        setWithLoan(true);
      }}
      onLoadExample={() => {
        car.loadExample();
        form.load(EXAMPLES);
        setWithLoan(true);
      }}
      copyText={copyText}
      sheet={sheet}
      headline={r ? { label: t("Full cost"), value: total } : null}
      announcement={r ? `${t("Full cost")}: ${total}` : ""}
      form={
        <>
          <CustomsFields car={car} />
          <CalculatorFormSection title={t("After customs")}>
            <NumberField
              label={t("Other costs")}
              hint={t("Registration, insurance, repairs")}
              currency={MANAT}
              {...field("otherCosts")}
            />
            <div className="sm:col-span-2">
              <CheckboxField
                label={t("I am taking a loan")}
                checked={withLoan}
                onChange={setWithLoan}
              />
            </div>
            {withLoan && (
              <>
                <SliderField
                  label={t("Down payment")}
                  unit="%"
                  {...field("downPercent")}
                  number={numbers.downPercent}
                  onSlide={(share) => form.fill("downPercent", share, 0)}
                  {...DOWN_PAYMENT_RANGE}
                  format={(share) => `${f.num(share)} %`}
                  detail={loan && azn(loan.downPayment)}
                />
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
              </>
            )}
          </CalculatorFormSection>
        </>
      }
      result={
        r ? (
          <>
            <ResultSummaryCard label={t("Full cost")} value={total} />
            {stats.length > 0 && (
              <StatGrid items={stats.map((s) => ({ label: t(s.label), value: azn(s.amount) }))} />
            )}
            <WarningList warnings={outcome.warnings.map((w) => t(w.text))} />
            <BreakdownList
              title={t("What the total is made of")}
              items={parts.map((p) => ({
                label: t(p.label),
                value: azn(p.amount),
                share: p.amount / r.totalCost,
              }))}
              total={{ label: t("Total"), value: total }}
            />
            <FormulaDisclosure>
              <FormulaLine>{`${t("Without a loan")} = ${parts
                .filter((p) => p.label !== "Loan interest")
                .map((p) => azn(p.amount))
                .join(" + ")} = ${azn(r.cashCost)}`}</FormulaLine>
              {loan && (
                <>
                  <FormulaLine>{`${t("Amount financed")} = ${azn(r.cashCost)} − ${azn(loan.downPayment)} = ${azn(loan.amountFinanced)}`}</FormulaLine>
                  <FormulaLine>{`${t("Loan interest")} = ${azn(loan.monthlyPayment)} × ${loan.termMonths} − ${azn(loan.amountFinanced)} = ${azn(loan.totalInterest)}`}</FormulaLine>
                </>
              )}
            </FormulaDisclosure>
            <p className="text-sm text-muted">{estimateNote}</p>
            <PrintInputs items={[...car.printItems, ...loanInputs]} />
          </>
        ) : (
          <EmptyResultState
            missing={missingFields(outcome, LABELS, t)}
            hasErrors={hasNonRequiredErrors(outcome, parseErrors)}
          />
        )
      }
    />
  );
}
