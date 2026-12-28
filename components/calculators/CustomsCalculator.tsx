"use client";

import { useMemo } from "react";
import { calculateCustoms } from "@/lib/calculations/customs";
import { CUSTOMS_AZ } from "@/lib/constants/customs-az";
import { formatCurrency } from "@/lib/formatting/format";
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
import { useT } from "@/lib/i18n/client";
import { inline } from "@/lib/i18n/markdown";
import { CalculatorShell } from "./CalculatorShell";
import {
  CUSTOMS_LABELS,
  customsCharges,
  CustomsFields,
  MANAT,
  useCustomsForm,
} from "./customsForm";
import { hasNonRequiredErrors, lines, missingFields } from "./shared";
import { useFormatters } from "./useFormatters";

export function CustomsCalculator() {
  const f = useFormatters();
  const t = useT();
  const car = useCustomsForm();
  const { form, input, electric, age, freeTradeOrigin, ageLabel, fuelLabel } = car;
  const { numbers } = form;
  // Customs charges are always in manat, whatever display currency is selected.
  const azn = (n: number) => formatCurrency(n, "AZN", f.locale);

  const outcome = useMemo(() => calculateCustoms(input), [input]);
  const ready = outcome.ok && !form.hasParseErrors;
  const r = outcome.ok ? outcome.result : null;

  const charges = r ? customsCharges(r) : [];

  const copyText =
    ready && r
      ? lines(
          t("CarMetric — Azerbaijan car customs estimate"),
          `${t("Car")}: ${fuelLabel}${electric ? "" : `, ${form.values.engineCc} ${t("cm³")}`}, ${ageLabel.toLocaleLowerCase(f.locale)}`,
          `${t("Customs value")}: ${azn(r.customsValue)}`,
          ...charges.map((c) => `${t(c.label)}: ${azn(c.amount)}`),
          `${t("Total customs charges")}: ${azn(r.totalCharges)}`,
          `${t("Car, transport and customs")}: ${azn(r.landedCost)}`,
          t("Estimate only; the State Customs Committee sets the final amount."),
        )
      : null;

  const manat = (label: string, value: number) => ({ label, value, unit: MANAT, money: true });
  const sheet = () => ({
    title: t("CarMetric — Azerbaijan car customs estimate"),
    sections: [
      {
        title: t("Inputs used"),
        rows: car.rows,
      },
      {
        title: t("What you pay"),
        rows: r
          ? [
              ...charges.map((c) => manat(t(c.label), c.amount)),
              manat(t("Total customs charges"), r.totalCharges),
            ]
          : [],
      },
      {
        title: t("Result"),
        rows: r
          ? [
              manat(t("Customs value"), r.customsValue),
              manat(t("Car, transport and customs"), r.landedCost),
            ]
          : [],
      },
    ],
    note: t("Estimate only; the State Customs Committee sets the final amount."),
  });

  return (
    <CalculatorShell
      calculator="customs"
      title={t("Customs cost")}
      note={form.note}
      onReset={car.reset}
      onLoadExample={car.loadExample}
      copyText={copyText}
      sheet={sheet}
      headline={
        ready && r ? { label: t("Total customs charges"), value: azn(r.totalCharges) } : null
      }
      announcement={ready && r ? `${t("Total customs charges")}: ${azn(r.totalCharges)}` : ""}
      form={<CustomsFields car={car} />}
      result={
        ready && r ? (
          <>
            <ResultSummaryCard label={t("Total customs charges")} value={azn(r.totalCharges)} />
            <StatGrid
              items={[
                { label: t("Customs value"), value: azn(r.customsValue) },
                { label: t("Car, transport and customs"), value: azn(r.landedCost) },
              ]}
            />
            <WarningList warnings={outcome.warnings.map((w) => t(w.text))} />
            <BreakdownList
              title={t("What you pay")}
              items={charges.map((c) => ({
                label: t(c.label),
                value: azn(c.amount),
                share: c.amount / r.totalCharges,
              }))}
              total={{ label: t("Total"), value: azn(r.totalCharges) }}
            />
            <FormulaDisclosure>
              <FormulaLine>{`${t("Customs value")} = ${azn(r.carPrice)} + ${azn(r.shipping)} = ${azn(r.customsValue)}`}</FormulaLine>
              <FormulaLine>{`${t("Import duty")} = ${freeTradeOrigin ? t("none (free-trade origin)") : r.dutyUsdPerCc === undefined ? `${t("customs value")} × ${f.pct(CUSTOMS_AZ.electricDuty[age === "upTo1" || age === "from1To3" ? "new" : "used"], 0)} = ${azn(r.duty)}` : `${f.num(numbers.engineCc ?? 0, 0)} ${t("cm³")} × $${f.num(r.dutyUsdPerCc)} × ${f.num(CUSTOMS_AZ.usdRate)} = ${azn(r.duty)}`}`}</FormulaLine>
              <FormulaLine>{`${t("Excise")} = ${electric ? t("none for electric cars") : t("{base} by engine size × {coefficient} for age = {total}", { base: azn(r.exciseBase), coefficient: f.num(r.exciseCoefficient), total: azn(r.excise) })}`}</FormulaLine>
              <FormulaLine>{`${t("VAT")} = ${t("({value} + {duty} + {excise} + {fees} fees) × {rate} = {total}", { value: azn(r.customsValue), duty: azn(r.duty), excise: azn(r.excise), fees: azn(r.clearanceFee + r.certificateFee), rate: f.pct(CUSTOMS_AZ.vatRate, 0), total: azn(r.vat) })}`}</FormulaLine>
            </FormulaDisclosure>
            <p className="text-sm text-muted">
              {inline(
                t(
                  "Rates for {year}. Confirm the amount on the [State Customs Committee site]({url}) before you buy.",
                  { year: CUSTOMS_AZ.asOf, url: CUSTOMS_AZ.officialCalculatorUrl },
                ),
              )}
            </p>
            <PrintInputs items={car.printItems} />
          </>
        ) : (
          <EmptyResultState
            missing={missingFields(outcome, CUSTOMS_LABELS, t)}
            hasErrors={hasNonRequiredErrors(outcome, Object.keys(form.parseErrors).length)}
          />
        )
      }
    />
  );
}
