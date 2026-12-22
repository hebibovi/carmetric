"use client";

import { useMemo, useState } from "react";
import {
  calculateCustoms,
  type CarAge,
  type CustomsField,
  type CustomsFuel,
  type PriceCurrency,
} from "@/lib/calculations/customs";
import { CUSTOMS_AZ } from "@/lib/constants/customs-az";
import { formatCurrency } from "@/lib/formatting/format";
import {
  CalculatorFormSection,
  CheckboxField,
  InlineUnitSelect,
  NumberField,
  type Option,
  SegmentedUnitControl,
  SelectField,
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
import { useT } from "@/lib/i18n/client";
import { inline } from "@/lib/i18n/markdown";
import type { MsgKey } from "@/lib/i18n/translate";
import { hasNonRequiredErrors, lines, missingFields } from "./shared";

const FIELDS = [
  "carPrice",
  "shipping",
  "usdRate",
  "engineCc",
  "otherFees",
] as const satisfies readonly CustomsField[];
const LABELS: Record<CustomsField, MsgKey> = {
  carPrice: "Car price",
  shipping: "Transport and insurance",
  usdRate: "Exchange rate",
  engineCc: "Engine capacity",
  otherFees: "Other fees",
};
const FUEL_OPTIONS: readonly { value: CustomsFuel; label: MsgKey }[] = [
  { value: "petrol", label: "Petrol" },
  { value: "diesel", label: "Diesel" },
  { value: "hybrid", label: "Hybrid (petrol)" },
  { value: "hybridDiesel", label: "Hybrid (diesel)" },
  { value: "electric", label: "Electric" },
];
const AGE_OPTIONS: readonly { value: CarAge; label: MsgKey }[] = [
  { value: "upTo1", label: "Up to 1 year" },
  { value: "from1To3", label: "Over 1, up to 3 years" },
  { value: "from3To4", label: "Over 3, up to 4 years" },
  { value: "from4To7", label: "Over 4, up to 7 years" },
  { value: "over7", label: "Over 7 years" },
];
const CURRENCY_OPTIONS: readonly Option<PriceCurrency>[] = [
  { value: "USD", label: "USD" },
  { value: "AZN", label: "AZN" },
];

const EXAMPLE = {
  carPrice: "12000",
  shipping: "1500",
  usdRate: String(CUSTOMS_AZ.defaultUsdRate),
  engineCc: "2000",
  otherFees: "",
};
const EXAMPLES = { metric: EXAMPLE, us: EXAMPLE };
const INITIAL_VALUES = { usdRate: String(CUSTOMS_AZ.defaultUsdRate) };
const NO_UNITS = {};
const noUnits = () => NO_UNITS;

export function CustomsCalculator() {
  const form = useCalculatorForm({
    fields: FIELDS,
    initialUnits: NO_UNITS,
    bindings: NO_UNITS,
    unitsForSystem: noUnits,
    initialValues: INITIAL_VALUES,
  });
  const [priceCurrency, setPriceCurrency] = useState<PriceCurrency>("USD");
  const [fuel, setFuel] = useState<CustomsFuel>("petrol");
  const [age, setAge] = useState<CarAge>("from4To7");
  const [freeTradeOrigin, setFreeTradeOrigin] = useState(false);
  const [vatExempt, setVatExempt] = useState(false);
  const f = useFormatters();
  const t = useT();
  // Customs charges are always in manat, whatever display currency is selected.
  const azn = (n: number) => formatCurrency(n, "AZN", f.locale);
  const { numbers } = form;
  const electric = fuel === "electric";

  const outcome = useMemo(
    () =>
      calculateCustoms({
        ...numbers,
        priceCurrency,
        fuel,
        age,
        freeTradeOrigin,
        vatExempt,
      }),
    [numbers, priceCurrency, fuel, age, freeTradeOrigin, vatExempt],
  );
  const { errors, warnings } = fieldMessages(form, outcome, t);
  const ready = outcome.ok && !form.hasParseErrors;
  const r = outcome.ok ? outcome.result : null;

  const field = (name: CustomsField) => ({
    value: form.values[name],
    onChange: (v: string) => form.setValue(name, v),
    onBlur: () => form.touch(name),
    error: errors[name],
    warning: warnings[name],
  });
  function resetChoices() {
    setPriceCurrency("USD");
    setFuel("petrol");
    setAge("from4To7");
    setFreeTradeOrigin(false);
    setVatExempt(false);
  }
  function loadExample() {
    form.load(EXAMPLES);
    resetChoices();
  }

  const ageLabel = t.options(AGE_OPTIONS).find((o) => o.value === age)?.label ?? "";
  const fuelLabel = t.options(FUEL_OPTIONS).find((o) => o.value === fuel)?.label ?? "";
  const charges: { label: MsgKey; amount: number }[] = r
    ? ([
        { label: "Import duty", amount: r.duty },
        { label: "Excise", amount: r.excise },
        { label: "VAT", amount: r.vat },
        { label: "Utilisation fee", amount: r.utilisationFee },
        { label: "Customs clearance fee", amount: r.clearanceFee },
        { label: "Vehicle certificate", amount: r.certificateFee },
        { label: "Electronic service", amount: r.electronicServiceFee },
        { label: "Other fees", amount: r.otherFees },
      ].filter((c) => c.amount > 0 || ["Import duty", "Excise", "VAT"].includes(c.label)) as {
        label: MsgKey;
        amount: number;
      }[])
    : [];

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

  return (
    <CalculatorShell
      calculator="customs"
      title={t("Customs cost")}
      note={form.note}
      onReset={() => {
        form.reset();
        resetChoices();
      }}
      onLoadExample={loadExample}
      copyText={copyText}
      announcement={ready && r ? `${t("Total customs charges")}: ${azn(r.totalCharges)}` : ""}
      form={
        <>
          <CalculatorFormSection title={t("The car")}>
            <div className="sm:col-span-2">
              <SegmentedUnitControl
                legend={t("Fuel type")}
                value={fuel}
                options={t.options(FUEL_OPTIONS)}
                onChange={setFuel}
              />
            </div>
            <SelectField
              label={t("Age")}
              value={age}
              options={t.options(AGE_OPTIONS)}
              onChange={setAge}
              hint={t("Counted from the production date.")}
            />
            {!electric && (
              <NumberField
                label={t("Engine capacity")}
                required
                {...field("engineCc")}
                hint={t("In cm³: a 1.6 L engine is about 1600.")}
                suffix={<UnitText>{t("cm³")}</UnitText>}
              />
            )}
          </CalculatorFormSection>
          <CalculatorFormSection
            title={t("Customs value")}
            description={t(
              "Customs may use its own valuation if the declared price looks too low.",
            )}
          >
            <NumberField
              label={t("Car price")}
              required
              {...field("carPrice")}
              suffix={
                <InlineUnitSelect
                  label={t("Price currency")}
                  value={priceCurrency}
                  options={CURRENCY_OPTIONS}
                  onChange={setPriceCurrency}
                />
              }
            />
            <NumberField
              label={t("Transport and insurance")}
              {...field("shipping")}
              hint={t("Up to the Azerbaijani border.")}
              suffix={<UnitText>{priceCurrency}</UnitText>}
            />
            <NumberField
              label={t("Exchange rate")}
              required
              {...field("usdRate")}
              hint={t("Manat for 1 US dollar. Duty is set in dollars.")}
              suffix={<UnitText>AZN</UnitText>}
            />
          </CalculatorFormSection>
          <CalculatorFormSection title={t("Exemptions and extras")}>
            <CheckboxField
              label={t("Free-trade origin")}
              checked={freeTradeOrigin}
              onChange={setFreeTradeOrigin}
              hint={t(
                "No import duty if the car was made in, and is shipped from, the same free-trade partner country and has a CT-1 certificate.",
              )}
            />
            <CheckboxField
              label={t("Exempt from VAT")}
              checked={vatExempt}
              onChange={setVatExempt}
              hint={t(
                "Only if customs has confirmed it. The general exemption for electric and hybrid cars has ended.",
              )}
            />
            <NumberField
              label={t("Other fees")}
              {...field("otherFees")}
              hint={t("Broker, expertise, registration, plates.")}
              suffix={<UnitText>AZN</UnitText>}
            />
          </CalculatorFormSection>
        </>
      }
      result={
        ready && r ? (
          <>
            <ResultSummaryCard
              label={t("Total customs charges")}
              value={azn(r.totalCharges)}
              sub={t("Paid on top of the car and its transport")}
            />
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
              <FormulaLine>{`${t("Import duty")} = ${freeTradeOrigin ? t("none (free-trade origin)") : r.dutyUsdPerCc === undefined ? `${t("customs value")} × ${f.pct(CUSTOMS_AZ.electricDuty[age === "upTo1" || age === "from1To3" ? "new" : "used"], 0)} = ${azn(r.duty)}` : `${f.num(numbers.engineCc ?? 0, 0)} ${t("cm³")} × $${f.num(r.dutyUsdPerCc)} × ${f.num(numbers.usdRate ?? 0, 4)} = ${azn(r.duty)}`}`}</FormulaLine>
              <FormulaLine>{`${t("Excise")} = ${electric ? t("none for electric cars") : t("{base} by engine size × {coefficient} for age = {total}", { base: azn(r.exciseBase), coefficient: f.num(r.exciseCoefficient), total: azn(r.excise) })}`}</FormulaLine>
              <FormulaLine>{`${t("VAT")} = ${vatExempt ? t("exempt") : t("({value} + {duty} + {excise} + {fees} fees) × {rate} = {total}", { value: azn(r.customsValue), duty: azn(r.duty), excise: azn(r.excise), fees: azn(r.clearanceFee + r.certificateFee), rate: f.pct(CUSTOMS_AZ.vatRate, 0), total: azn(r.vat) })}`}</FormulaLine>
            </FormulaDisclosure>
            <p className="text-sm text-muted">
              {inline(
                t(
                  "Rates for {year}. Confirm the amount on the [State Customs Committee site]({url}) before you buy.",
                  { year: CUSTOMS_AZ.asOf, url: CUSTOMS_AZ.officialCalculatorUrl },
                ),
              )}
            </p>
            <PrintInputs
              items={[
                { label: t("Fuel type"), value: fuelLabel },
                { label: t("Age"), value: ageLabel },
                ...(electric
                  ? []
                  : [
                      { label: t("Engine capacity"), value: `${form.values.engineCc} ${t("cm³")}` },
                    ]),
                { label: t("Car price"), value: `${form.values.carPrice} ${priceCurrency}` },
              ]}
            />
          </>
        ) : (
          <EmptyResultState
            missing={missingFields(outcome, LABELS, t)}
            hasErrors={hasNonRequiredErrors(outcome, Object.keys(form.parseErrors).length)}
            onLoadExample={loadExample}
          />
        )
      }
    />
  );
}
