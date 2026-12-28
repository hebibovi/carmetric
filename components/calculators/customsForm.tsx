"use client";

import { useMemo } from "react";
import {
  ageOfModelYear,
  calculateCustoms,
  type CarAge,
  type CustomsField,
  type CustomsFuel,
  type CustomsInput,
  type CustomsResult,
  type PriceCurrency,
} from "@/lib/calculations/customs";
import { CUSTOMS_AZ } from "@/lib/constants/customs-az";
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
import { engineCcOf, type Vehicle } from "@/lib/vehicles/catalog";
import { useT } from "@/lib/i18n/client";
import type { MsgKey } from "@/lib/i18n/translate";
import { useKeptState } from "@/lib/storage/kept";
import { fieldMessages, useCalculatorForm } from "./useCalculatorForm";
import { useFormatters } from "./useFormatters";
import { LookupBox, useLookupReset, VehiclePicker } from "./VehiclePicker";

const FIELDS = ["carPrice", "shipping", "engineCc"] as const satisfies readonly CustomsField[];
export const CUSTOMS_LABELS: Record<CustomsField, MsgKey> = {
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
export const MANAT = "₼";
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

/** The charges to list: the main three always, the others when they are due. */
export function customsCharges(r: CustomsResult): { label: MsgKey; amount: number }[] {
  const main: { label: MsgKey; amount: number }[] = [
    { label: "Import duty", amount: r.duty },
    { label: "Excise", amount: r.excise },
    { label: "VAT", amount: r.vat },
  ];
  const fees: { label: MsgKey; amount: number }[] = [
    { label: "Utilisation fee", amount: r.utilisationFee },
    { label: "Customs clearance fee", amount: r.clearanceFee },
    { label: "Vehicle certificate", amount: r.certificateFee },
    { label: "Electronic service", amount: r.electronicServiceFee },
  ];
  return [...main, ...fees.filter((c) => c.amount > 0)];
}

/** The car and its price, kept between the customs and the import page. */
export function useCustomsForm() {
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
  const { numbers } = form;
  const electric = fuel === "electric";
  const input: CustomsInput = useMemo(
    () => ({ ...numbers, priceCurrency, fuel, age, freeTradeOrigin }),
    [numbers, priceCurrency, fuel, age, freeTradeOrigin],
  );
  const { errors, warnings } = fieldMessages(form, calculateCustoms(input), t);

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

  /** For Excel. */
  const rows = [
    { label: t("Fuel type"), value: fuelLabel },
    { label: t("Age"), value: ageLabel },
    ...(electric
      ? []
      : [{ label: t("Engine capacity"), value: numbers.engineCc ?? 0, unit: t("cm³") }]),
    { label: t("Car price"), value: numbers.carPrice ?? 0, unit: priceSymbol, money: true },
    {
      label: t("Transport and insurance"),
      value: numbers.shipping ?? 0,
      unit: priceSymbol,
      money: true,
    },
    { label: t("Exchange rate"), value: CUSTOMS_AZ.usdRate, unit: MANAT },
  ];
  const printItems = [
    { label: t("Fuel type"), value: fuelLabel },
    { label: t("Age"), value: ageLabel },
    ...(electric
      ? []
      : [{ label: t("Engine capacity"), value: `${form.values.engineCc} ${t("cm³")}` }]),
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
  ];

  return {
    form,
    input,
    field,
    electric,
    priceCurrency,
    setPriceCurrency,
    priceSymbol,
    fuel,
    setFuel,
    age,
    setAge,
    freeTradeOrigin,
    setFreeTradeOrigin,
    fromCar,
    setFromCar,
    lookup,
    takeCar,
    ageLabel,
    fuelLabel,
    rows,
    printItems,
    loadExample,
    reset: () => {
      form.reset();
      resetChoices();
    },
  };
}

export function CustomsFields({ car }: { car: ReturnType<typeof useCustomsForm> }) {
  const t = useT();
  const f = useFormatters();
  const { form, field, electric, priceCurrency, priceSymbol, fuel, age, fromCar, lookup } = car;
  const { setPriceCurrency, setFuel, setAge, setFromCar, takeCar } = car;
  const { freeTradeOrigin, setFreeTradeOrigin } = car;
  return (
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
  );
}
