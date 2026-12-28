"use client";

import { useMemo } from "react";
import {
  ageOfModelYear,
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
import { engineCcOf, type Vehicle } from "@/lib/vehicles/catalog";
import { CalculatorShell } from "./CalculatorShell";
import { fieldMessages, useCalculatorForm } from "./useCalculatorForm";
import { useFormatters } from "./useFormatters";
import { useT } from "@/lib/i18n/client";
import { inline } from "@/lib/i18n/markdown";
import { useKeptState } from "@/lib/storage/kept";
import type { MsgKey } from "@/lib/i18n/translate";
import { LookupBox, useLookupReset, VehiclePicker } from "./VehiclePicker";
import { hasNonRequiredErrors, lines, missingFields } from "./shared";

const FIELDS = ["carPrice", "shipping", "engineCc"] as const satisfies readonly CustomsField[];
const LABELS: Record<CustomsField, MsgKey> = {
  carPrice: "Car price",
  shipping: "Transport and insurance",
  engineCc: "Engine capacity",
};
const FUEL_OPTIONS: readonly { value: CustomsFuel; label: MsgKey }[] = [
  { value: "petrol", label: "Petrol / hybrid" },
  { value: "diesel", label: "Diesel" },
  { value: "electric", label: "Electric" },
];
const AGE_OPTIONS: readonly { value: CarAge; label: MsgKey }[] = [
  { value: "upTo1", label: "Up to 1 year" },
  { value: "from1To3", label: "Over 1, up to 3 years" },
  { value: "from3To4", label: "Over 3, up to 4 years" },
  { value: "from4To7", label: "Over 4, up to 7 years" },
  { value: "over7", label: "Over 7 years" },
];
const MANAT = "₼";
const CURRENCY_OPTIONS: readonly Option<PriceCurrency>[] = [
  { value: "USD", label: "$" },
  { value: "AZN", label: MANAT },
];

const EXAMPLE = {
  carPrice: "12000",
  shipping: "1500",
  engineCc: "2000",
};
const EXAMPLES = { metric: EXAMPLE, us: EXAMPLE };
const NO_UNITS = {};
const noUnits = () => NO_UNITS;

export function CustomsCalculator() {
  const form = useCalculatorForm({
    id: "customs",
    fields: FIELDS,
    initialUnits: NO_UNITS,
    bindings: NO_UNITS,
    unitsForSystem: noUnits,
  });
  const [priceCurrency, setPriceCurrency] = useKeptState<PriceCurrency>("customs.currency", "USD");
  const [fuel, setFuel] = useKeptState<CustomsFuel>("customs.fuel", "petrol");
  const [age, setAge] = useKeptState<CarAge>("customs.age", "from4To7");
  const [freeTradeOrigin, setFreeTradeOrigin] = useKeptState("customs.freeTrade", false);
  /** Whether the engine size was taken from the chosen car, or that car had none. */
  const [fromCar, setFromCar] = useKeptState<"no" | "filled" | "unknown">("customs.fromCar", "no");
  const lookup = useLookupReset("customs.car");
  const priceSymbol = CURRENCY_OPTIONS.find((o) => o.value === priceCurrency)!.label;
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
      }),
    [numbers, priceCurrency, fuel, age, freeTradeOrigin],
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
  function takeCar(car: Vehicle | null) {
    if (!car) return setFromCar("no");
    setFuel(car.fuel === "premium" ? "petrol" : car.fuel);
    if (car.year) setAge(ageOfModelYear(Number(car.year)));
    const cc = car.fuel === "electric" ? undefined : engineCcOf(car.label);
    form.setValue("engineCc", cc === undefined ? "" : String(cc));
    setFromCar(cc !== undefined ? "filled" : car.fuel === "electric" ? "no" : "unknown");
  }
  function resetChoices() {
    lookup.clear();
    setFromCar("no");
    setPriceCurrency("USD");
    setFuel("petrol");
    setAge("from4To7");
    setFreeTradeOrigin(false);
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

  const manat = (label: string, value: number) => ({ label, value, unit: MANAT, money: true });
  const sheet = () => ({
    title: t("CarMetric — Azerbaijan car customs estimate"),
    sections: [
      {
        title: t("Inputs used"),
        rows: [
          { label: t("Fuel type"), value: fuelLabel },
          { label: t("Age"), value: ageLabel },
          ...(electric
            ? []
            : [{ label: t("Engine capacity"), value: numbers.engineCc ?? 0, unit: t("cm³") }]),
          { ...manat(t("Car price"), numbers.carPrice ?? 0), unit: priceSymbol },
          { ...manat(t("Transport and insurance"), numbers.shipping ?? 0), unit: priceSymbol },
          { label: t("Exchange rate"), value: CUSTOMS_AZ.usdRate, unit: MANAT },
        ],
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
      onReset={() => {
        form.reset();
        resetChoices();
      }}
      onLoadExample={loadExample}
      copyText={copyText}
      sheet={sheet}
      headline={
        ready && r ? { label: t("Total customs charges"), value: azn(r.totalCharges) } : null
      }
      announcement={ready && r ? `${t("Total customs charges")}: ${azn(r.totalCharges)}` : ""}
      form={
        <>
          <CalculatorFormSection title={t("The car")}>
            <LookupBox title={t("Choose the car from the list")}>
              <VehiclePicker key={lookup.key} id="customs.car" hideSource onSelect={takeCar} />
            </LookupBox>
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
            />
            {!electric && (
              <NumberField
                label={t("Engine capacity")}
                required
                ungrouped
                {...field("engineCc")}
                onChange={(v) => {
                  setFromCar("no");
                  form.setValue("engineCc", v);
                }}
                hint={
                  fromCar === "filled"
                    ? t("From the model, rounded. Check it and the age in the car’s documents.")
                    : fromCar === "unknown"
                      ? t("We do not know this engine’s size. See the car’s documents.")
                      : undefined
                }
                suffix={<UnitText>{t("cm³")}</UnitText>}
              />
            )}
          </CalculatorFormSection>
          <CalculatorFormSection title={t("Customs value")}>
            <NumberField
              label={t("Car price")}
              required
              {...field("carPrice")}
              hint={
                priceCurrency === "USD"
                  ? t("$1 = {rate} manat", { rate: f.num(CUSTOMS_AZ.usdRate) })
                  : undefined
              }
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
              suffix={<UnitText>{priceSymbol}</UnitText>}
            />
            <div className="sm:col-span-2">
              <CheckboxField
                label={t("Free-trade origin")}
                checked={freeTradeOrigin}
                onChange={setFreeTradeOrigin}
                hint={t("Made in and shipped from the same country, with a CT-1 certificate")}
              />
            </div>
          </CalculatorFormSection>
        </>
      }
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
            <PrintInputs
              items={[
                { label: t("Fuel type"), value: fuelLabel },
                { label: t("Age"), value: ageLabel },
                ...(electric
                  ? []
                  : [
                      { label: t("Engine capacity"), value: `${form.values.engineCc} ${t("cm³")}` },
                    ]),
                { label: t("Car price"), value: `${f.num(numbers.carPrice ?? 0)} ${priceSymbol}` },
                ...(numbers.shipping
                  ? [
                      {
                        label: t("Transport and insurance"),
                        value: `${f.num(numbers.shipping ?? 0)} ${priceSymbol}`,
                      },
                    ]
                  : []),
                ...(freeTradeOrigin ? [{ label: t("Free-trade origin"), value: "✓" }] : []),
              ]}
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
