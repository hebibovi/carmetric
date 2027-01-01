"use client";

import { useMemo } from "react";
import {
  CalculatorFormSection,
  InlineUnitSelect,
  NumberField,
  UnitText,
} from "@/components/forms/fields";
import {
  BreakdownList,
  EmptyResultState,
  PrintInputs,
  ResultSummaryCard,
  StatGrid,
  WarningList,
} from "@/components/results/results";
import { calculateYearly, type YearlyField, type YearlyPart } from "@/lib/calculations/yearly";
import { INSURANCE_AZ, insurancePremium } from "@/lib/constants/insurance-az";
import {
  fromLitres,
  fromLPer100Km,
  toPricePerLitre,
  UNIT_LABELS,
  unitDefaultsFor,
} from "@/lib/conversions/units";
import { LocaleLink, useT } from "@/lib/i18n/client";
import type { MsgKey } from "@/lib/i18n/translate";
import { useKeptState } from "@/lib/storage/kept";
import { engineCcOf } from "@/lib/vehicles/catalog";
import { CalculatorShell } from "./CalculatorShell";
import { FuelPriceButtons } from "./FuelPriceButtons";
import {
  CONSUMPTION_OPTIONS,
  DISTANCE_OPTIONS,
  hasNonRequiredErrors,
  lines,
  missingFields,
  PRICE_VOLUME_OPTIONS,
  VOLUME_PER,
  VOLUME_SHORT,
} from "./shared";
import { fieldMessages, useCalculatorForm } from "./useCalculatorForm";
import { useFormatters } from "./useFormatters";
import { useManatFuelPrice } from "./useManatFuelPrice";
import { useLookupReset, VehicleLookup } from "./VehiclePicker";

const FIELDS = [
  "annualDistance",
  "consumption",
  "fuelPrice",
  "service",
  "insurance",
  "loanPayment",
] as const satisfies readonly YearlyField[];

const LABELS: Record<YearlyField, MsgKey> = {
  annualDistance: "Distance per year",
  consumption: "Fuel consumption",
  fuelPrice: "Fuel price",
  service: "Service and repairs",
  insurance: "Insurance",
  loanPayment: "Loan payment",
};

const PARTS: Record<YearlyPart, MsgKey> = {
  fuel: "Fuel",
  service: "Service and repairs",
  insurance: "Insurance",
  loan: "Loan payment",
};

const unitsForSystem = (system: "metric" | "us") => {
  const d = unitDefaultsFor(system);
  return { distance: d.distance, consumption: d.consumption, priceVolume: d.volume };
};

const BINDINGS = {
  distance: { dimension: "distance", fields: ["annualDistance"] },
  consumption: { dimension: "consumption", fields: ["consumption"] },
  priceVolume: { dimension: "pricePerVolume", fields: ["fuelPrice"] },
} as const;

/** Illustrative. The insurance is the one of a 2.0 L car in Baku. */
const COSTS = { service: "900", insurance: "82.5", loanPayment: "" };
const EXAMPLES = {
  metric: { ...COSTS, annualDistance: "15000", consumption: "8", fuelPrice: "1.35" },
  us: { ...COSTS, annualDistance: "12000", consumption: "30", fuelPrice: "3.50" },
};

/** The sizes offered as buttons; a car from the list can have any. */
const ENGINE_BUTTONS = INSURANCE_AZ.engines.slice(0, 6);

export function YearlyCalculator() {
  const form = useCalculatorForm({
    id: "yearly",
    fields: FIELDS,
    initialUnits: unitsForSystem("metric"),
    bindings: BINDINGS,
    unitsForSystem,
  });
  const lookup = useLookupReset("yearly.car");
  const f = useFormatters();
  const t = useT();
  const { numbers, units } = form;
  const vol = units.priceVolume;
  const dist = units.distance;
  const du = t(dist);
  const fuelPrice = useManatFuelPrice("yearly", form, f.currency, vol);

  /** A suggested premium is in manat, so it goes when the currency changes; a typed one stays. */
  const [suggested, setSuggested] = useKeptState("yearly.premium", false);
  if (suggested && !fuelPrice.inManat) {
    setSuggested(false);
    form.setValue("insurance", "");
  }
  const suggestInsurance = (cc: number) => {
    setSuggested(true);
    form.fill("insurance", insurancePremium(cc));
  };
  const engine = ENGINE_BUTTONS.find((e) => insurancePremium(e.maxCc) === numbers.insurance);

  const outcome = useMemo(
    () =>
      calculateYearly({
        ...numbers,
        distanceUnit: dist,
        consumptionUnit: units.consumption,
        priceVolumeUnit: vol,
      }),
    [numbers, dist, units.consumption, vol],
  );
  const { errors, warnings } = fieldMessages(form, outcome, t);
  const ready = outcome.ok && !form.hasParseErrors;
  const r = outcome.ok ? outcome.result : null;

  const field = (name: YearlyField) => ({
    value: form.values[name],
    onChange: (v: string) => form.setValue(name, v),
    onBlur: () => form.touch(name),
    error: errors[name],
    warning: warnings[name],
  });

  const litres = r
    ? `${f.num(fromLitres(r.fuelLitres, vol), 0)} ${t(VOLUME_SHORT[vol])}`
    : undefined;
  const inputs = [
    { label: t("Distance per year"), value: `${f.num(numbers.annualDistance ?? 0, 0)} ${du}` },
    {
      label: t("Fuel consumption"),
      value: `${form.values.consumption} ${t(UNIT_LABELS[units.consumption])}`,
    },
    {
      label: t("Fuel price"),
      value: `${f.unitPrice(numbers.fuelPrice ?? 0)} ${t(VOLUME_PER[vol])}`,
    },
  ];

  const copyText =
    ready && r
      ? lines(
          t("Roadsum — Yearly cost of a car"),
          ...inputs.map((i) => `${i.label}: ${i.value}`),
          `${t("Cost per year")}: ${f.money(r.yearly)}`,
          ...r.parts.map((p) => `  ${t(PARTS[p.id])}: ${f.money(p.yearly)}`),
          `${t("Cost per month")}: ${f.money(r.monthly)}`,
          t("Estimate based on your inputs; not a price quote."),
        )
      : null;

  const sheet = () => ({
    title: t("Roadsum — Yearly cost of a car"),
    sections: [
      {
        title: t("Inputs used"),
        rows: [
          { label: t("Distance per year"), value: numbers.annualDistance ?? 0, unit: du },
          {
            label: t("Fuel consumption"),
            value: numbers.consumption ?? 0,
            unit: t(UNIT_LABELS[units.consumption]),
          },
          f.moneyRow(t("Fuel price"), numbers.fuelPrice ?? 0, ` ${t(VOLUME_PER[vol])}`),
        ],
      },
      {
        title: t("Result"),
        rows: r
          ? [f.moneyRow(t("Cost per year"), r.yearly), f.moneyRow(t("Cost per month"), r.monthly)]
          : [],
      },
      {
        title: t("Per year, by item"),
        rows: (r?.parts ?? []).map((p) => f.moneyRow(t(PARTS[p.id]), p.yearly)),
      },
    ],
    note: t("Estimate based on your inputs; not a price quote."),
  });

  const restart = () => {
    lookup.clear();
    fuelPrice.restart();
  };

  return (
    <CalculatorShell
      calculator="yearly"
      title={t("Yearly cost")}
      note={form.note}
      onReset={() => {
        form.reset();
        restart();
        setSuggested(false);
      }}
      onLoadExample={() => {
        form.load(EXAMPLES);
        restart();
        setSuggested(fuelPrice.inManat);
      }}
      copyText={copyText}
      sheet={sheet}
      headline={ready && r ? { label: t("Cost per year"), value: f.money(r.yearly) } : null}
      announcement={
        ready && r
          ? `${t("Cost per year")}: ${f.money(r.yearly)}, ${t("Cost per month")}: ${f.money(r.monthly)}`
          : ""
      }
      form={
        <>
          <CalculatorFormSection title={t("Vehicle and fuel")}>
            <VehicleLookup
              key={lookup.key}
              id="yearly.car"
              kind="fuel"
              onSelect={(v) => {
                const { combined } = v.consumption;
                if (combined) form.fill("consumption", fromLPer100Km(combined, units.consumption));
                else form.setValue("consumption", "");
                fuelPrice.followCar(v.fuel === "diesel");
                const cc = engineCcOf(v.label);
                if (cc && fuelPrice.inManat && (suggested || !form.values.insurance))
                  suggestInsurance(cc);
              }}
            />
            <NumberField
              label={t("Distance per year")}
              required
              {...field("annualDistance")}
              suffix={
                <InlineUnitSelect
                  label={t("Distance unit")}
                  value={dist}
                  options={t.options(form.unitOptions(DISTANCE_OPTIONS))}
                  onChange={(u) => form.setUnit("distance", u)}
                />
              }
            />
            <NumberField
              label={t("Fuel consumption")}
              required
              {...field("consumption")}
              suffix={
                <InlineUnitSelect
                  label={t("Consumption unit")}
                  value={units.consumption}
                  options={t.options(form.unitOptions(CONSUMPTION_OPTIONS))}
                  onChange={(u) => form.setUnit("consumption", u)}
                />
              }
            />
            <NumberField
              label={t("Fuel price")}
              required
              currency={f.symbol}
              {...field("fuelPrice")}
              onChange={fuelPrice.type}
              shortcuts={
                fuelPrice.inManat && (
                  <FuelPriceButtons
                    pricePerLitre={
                      numbers.fuelPrice === undefined
                        ? undefined
                        : toPricePerLitre(numbers.fuelPrice, vol)
                    }
                    onPick={fuelPrice.pick}
                  />
                )
              }
              suffix={
                <InlineUnitSelect
                  label={t("Fuel price unit")}
                  value={vol}
                  options={t.options(form.unitOptions(PRICE_VOLUME_OPTIONS))}
                  onChange={(u) => form.setUnit("priceVolume", u)}
                />
              }
            />
          </CalculatorFormSection>
          <CalculatorFormSection title={t("Other costs")}>
            <NumberField
              label={t("Service and repairs")}
              currency={f.symbol}
              {...field("service")}
              hint={
                <LocaleLink
                  href="/car-maintenance-cost"
                  className="text-accent-text underline underline-offset-4"
                >
                  {t("Work it out")}
                </LocaleLink>
              }
              suffix={<UnitText>{t("per year")}</UnitText>}
            />
            <NumberField
              label={t("Loan payment")}
              currency={f.symbol}
              {...field("loanPayment")}
              hint={
                <LocaleLink
                  href="/auto-loan-calculator"
                  className="text-accent-text underline underline-offset-4"
                >
                  {t("Work it out")}
                </LocaleLink>
              }
              suffix={<UnitText>{t("per month")}</UnitText>}
            />
            <NumberField
              label={t("Insurance")}
              currency={f.symbol}
              {...field("insurance")}
              onChange={(v) => {
                setSuggested(false);
                form.setValue("insurance", v);
              }}
              shortcuts={
                fuelPrice.inManat && (
                  <div className="flex flex-col gap-1.5">
                    <div
                      className="grid grid-cols-3 gap-1.5"
                      role="group"
                      aria-label={t("Engine size")}
                    >
                      {ENGINE_BUTTONS.map((e) => (
                        <button
                          key={e.label}
                          type="button"
                          aria-pressed={e === engine}
                          onClick={() => suggestInsurance(e.maxCc)}
                          className="chip h-9 px-1 text-[0.95rem] whitespace-nowrap"
                        >
                          {t(e.label)}
                        </button>
                      ))}
                    </div>
                    {engine && (
                      <p className="px-1.5 text-sm text-muted">
                        {t("Baku, over 10 years of driving, before discounts, {year}", {
                          year: INSURANCE_AZ.asOf,
                        })}
                      </p>
                    )}
                  </div>
                )
              }
              suffix={<UnitText>{t("per year")}</UnitText>}
            />
          </CalculatorFormSection>
        </>
      }
      result={
        ready && r ? (
          <>
            <ResultSummaryCard
              label={t("Cost per year")}
              value={f.money(r.yearly)}
              sub={`${f.money(r.monthly)} ${t("per month")}`}
            />
            <BreakdownList
              title={t("Where the money goes")}
              items={r.parts.map((p) => ({
                label: t(PARTS[p.id]),
                value: f.money(p.yearly),
                share: p.share,
              }))}
            />
            <StatGrid
              items={[
                {
                  label: t("Per {unit} driven", { unit: du }),
                  value: f.unitPrice(r.perDistanceUnit),
                },
                { label: t("Fuel used"), value: litres! },
              ]}
            />
            <WarningList warnings={outcome.warnings.map((w) => t(w.text))} />
            <PrintInputs items={inputs} />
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
