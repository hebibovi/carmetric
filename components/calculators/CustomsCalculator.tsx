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
import { hasNonRequiredErrors, lines, missingFields } from "./shared";

const FIELDS = [
  "carPrice",
  "shipping",
  "usdRate",
  "engineCc",
  "otherFees",
] as const satisfies readonly CustomsField[];
const LABELS: Record<CustomsField, string> = {
  carPrice: "Car price",
  shipping: "Transport and insurance",
  usdRate: "Exchange rate",
  engineCc: "Engine capacity",
  otherFees: "Other fees",
};
const FUEL_OPTIONS: readonly Option<CustomsFuel>[] = [
  { value: "petrol", label: "Petrol" },
  { value: "diesel", label: "Diesel" },
  { value: "hybrid", label: "Hybrid (petrol)" },
  { value: "hybridDiesel", label: "Hybrid (diesel)" },
  { value: "electric", label: "Electric" },
];
const AGE_OPTIONS: readonly Option<CarAge>[] = [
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
  const { errors, warnings } = fieldMessages(form, outcome);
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

  const ageLabel = AGE_OPTIONS.find((o) => o.value === age)?.label ?? "";
  const fuelLabel = FUEL_OPTIONS.find((o) => o.value === fuel)?.label ?? "";
  const charges = r
    ? [
        { label: "Import duty", amount: r.duty },
        { label: "Excise", amount: r.excise },
        { label: "VAT", amount: r.vat },
        { label: "Utilisation fee", amount: r.utilisationFee },
        { label: "Customs clearance fee", amount: r.clearanceFee },
        { label: "Vehicle certificate", amount: r.certificateFee },
        { label: "Electronic service", amount: r.electronicServiceFee },
        { label: "Other fees", amount: r.otherFees },
      ].filter((c) => c.amount > 0 || ["Import duty", "Excise", "VAT"].includes(c.label))
    : [];

  const copyText =
    ready && r
      ? lines(
          "CarMetric — Azerbaijan car customs estimate",
          `Car: ${fuelLabel}${electric ? "" : `, ${form.values.engineCc} cm³`}, ${ageLabel.toLowerCase()}`,
          `Customs value: ${azn(r.customsValue)}`,
          ...charges.map((c) => `${c.label}: ${azn(c.amount)}`),
          `Total customs charges: ${azn(r.totalCharges)}`,
          `Car with transport and customs: ${azn(r.landedCost)}`,
          "Estimate only; the State Customs Committee sets the final amount.",
        )
      : null;

  return (
    <CalculatorShell
      calculator="customs"
      title="Customs cost"
      note={form.note}
      onReset={() => {
        form.reset();
        resetChoices();
      }}
      onLoadExample={loadExample}
      copyText={copyText}
      announcement={ready && r ? `Total customs charges ${azn(r.totalCharges)}` : ""}
      form={
        <>
          <CalculatorFormSection title="The car">
            <div className="sm:col-span-2">
              <SegmentedUnitControl
                legend="Fuel type"
                value={fuel}
                options={FUEL_OPTIONS}
                onChange={setFuel}
              />
            </div>
            <SelectField
              label="Age"
              value={age}
              options={AGE_OPTIONS}
              onChange={setAge}
              hint="Counted from the production date."
            />
            {!electric && (
              <NumberField
                label="Engine capacity"
                required
                {...field("engineCc")}
                hint="In cm³: a 1.6 L engine is about 1600."
                suffix={<UnitText>cm³</UnitText>}
              />
            )}
          </CalculatorFormSection>
          <CalculatorFormSection
            title="Customs value"
            description="Customs may use its own valuation if the declared price looks too low."
          >
            <NumberField
              label="Car price"
              required
              {...field("carPrice")}
              suffix={
                <InlineUnitSelect
                  label="Price currency"
                  value={priceCurrency}
                  options={CURRENCY_OPTIONS}
                  onChange={setPriceCurrency}
                />
              }
            />
            <NumberField
              label="Transport and insurance"
              {...field("shipping")}
              hint="Up to the Azerbaijani border."
              suffix={<UnitText>{priceCurrency}</UnitText>}
            />
            <NumberField
              label="Exchange rate"
              required
              {...field("usdRate")}
              hint="Manat for 1 US dollar. Duty is set in dollars."
              suffix={<UnitText>AZN</UnitText>}
            />
          </CalculatorFormSection>
          <CalculatorFormSection title="Exemptions and extras">
            <CheckboxField
              label="Free-trade origin"
              checked={freeTradeOrigin}
              onChange={setFreeTradeOrigin}
              hint="No import duty if the car was made in, and is shipped from, the same free-trade partner country and has a CT-1 certificate."
            />
            <CheckboxField
              label="Exempt from VAT"
              checked={vatExempt}
              onChange={setVatExempt}
              hint="Only if customs has confirmed it. The general exemption for electric and hybrid cars has ended."
            />
            <NumberField
              label="Other fees"
              {...field("otherFees")}
              hint="Broker, expertise, registration, plates."
              suffix={<UnitText>AZN</UnitText>}
            />
          </CalculatorFormSection>
        </>
      }
      result={
        ready && r ? (
          <>
            <ResultSummaryCard
              label="Total customs charges"
              value={azn(r.totalCharges)}
              sub="Paid on top of the car and its transport"
            />
            <StatGrid
              items={[
                { label: "Customs value", value: azn(r.customsValue) },
                { label: "Car, transport and customs", value: azn(r.landedCost) },
              ]}
            />
            <WarningList warnings={outcome.warnings.map((w) => w.message)} />
            <BreakdownList
              title="What you pay"
              items={charges.map((c) => ({
                label: c.label,
                value: azn(c.amount),
                share: c.amount / r.totalCharges,
              }))}
              total={{ label: "Total", value: azn(r.totalCharges) }}
            />
            <FormulaDisclosure>
              <FormulaLine>
                Customs value = {azn(r.carPrice)} + {azn(r.shipping)} = {azn(r.customsValue)}
              </FormulaLine>
              <FormulaLine>
                Duty ={" "}
                {freeTradeOrigin
                  ? "none (free-trade origin)"
                  : r.dutyUsdPerCc === undefined
                    ? `customs value × ${f.pct(CUSTOMS_AZ.electricDuty[age === "upTo1" || age === "from1To3" ? "new" : "used"], 0)} = ${azn(r.duty)}`
                    : `${f.num(numbers.engineCc ?? 0, 0)} cm³ × $${r.dutyUsdPerCc} × ${numbers.usdRate} = ${azn(r.duty)}`}
              </FormulaLine>
              <FormulaLine>
                Excise ={" "}
                {electric
                  ? "none for electric cars"
                  : `${azn(r.exciseBase)} by engine size × ${r.exciseCoefficient} for age = ${azn(r.excise)}`}
              </FormulaLine>
              <FormulaLine>
                VAT ={" "}
                {vatExempt
                  ? "exempt"
                  : `(${azn(r.customsValue)} + ${azn(r.duty)} + ${azn(r.excise)} + ${azn(r.clearanceFee + r.certificateFee)} fees) × ${f.pct(CUSTOMS_AZ.vatRate, 0)} = ${azn(r.vat)}`}
              </FormulaLine>
            </FormulaDisclosure>
            <p className="text-sm text-muted">
              Rates for {CUSTOMS_AZ.asOf}. Confirm the amount on the{" "}
              <a
                href={CUSTOMS_AZ.officialCalculatorUrl}
                className="text-accent-text underline underline-offset-4"
                rel="noreferrer"
                target="_blank"
              >
                State Customs Committee site
              </a>{" "}
              before you buy.
            </p>
            <PrintInputs
              items={[
                { label: "Fuel type", value: fuelLabel },
                { label: "Age", value: ageLabel },
                ...(electric
                  ? []
                  : [{ label: "Engine capacity", value: `${form.values.engineCc} cm³` }]),
                { label: "Car price", value: `${form.values.carPrice} ${priceCurrency}` },
              ]}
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
