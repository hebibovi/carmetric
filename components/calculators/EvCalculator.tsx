"use client";

import { useMemo, useState } from "react";
import { calculateEv, type EvField, type EvPricingMode } from "@/lib/calculations/ev";
import {
  toPricePerLitre,
  fromKm,
  UNIT_LABELS,
  unitDefaultsFor,
  fromKWhPer100Km,
} from "@/lib/conversions/units";

import {
  CalculatorFormSection,
  CheckboxField,
  InlineUnitSelect,
  NumberField,
  SegmentedUnitControl,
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
import { VehicleLookup } from "./VehiclePicker";
import { fieldMessages, useCalculatorForm } from "./useCalculatorForm";
import { FuelPriceButtons } from "./FuelPriceButtons";
import { useManatFuelPrice } from "./useManatFuelPrice";
import { useFormatters } from "./useFormatters";
import { useT } from "@/lib/i18n/client";
import { inline } from "@/lib/i18n/markdown";
import type { MsgKey } from "@/lib/i18n/translate";
import {
  CONSUMPTION_OPTIONS,
  DISTANCE_OPTIONS,
  EV_EFFICIENCY_OPTIONS,
  hasNonRequiredErrors,
  lines,
  missingFields,
  PRICE_VOLUME_OPTIONS,
  VOLUME_PER,
} from "./shared";

const FIELDS = [
  "distance",
  "efficiency",
  "pricePerKWh",
  "homePrice",
  "publicPrice",
  "homeSharePercent",
  "chargingLossPercent",
  "sessionEnergyKWh",
  "fuelConsumption",
  "fuelPrice",
] as const satisfies readonly EvField[];

const LABELS: Record<EvField, MsgKey> = {
  distance: "Distance",
  efficiency: "EV efficiency",
  pricePerKWh: "Electricity price",
  homePrice: "Home price",
  publicPrice: "Public price",
  homeSharePercent: "Home charging share",
  chargingLossPercent: "Charging loss",
  sessionEnergyKWh: "Session energy",
  fuelConsumption: "Petrol car consumption",
  fuelPrice: "Fuel price",
};

const unitsForSystem = (system: "metric" | "us") => {
  const d = unitDefaultsFor(system);
  return {
    distance: d.distance,
    efficiency: d.evEfficiency,
    fuelConsumption: d.consumption,
    fuelPriceVolume: d.volume,
  };
};

const BINDINGS = {
  distance: { dimension: "distance", fields: ["distance"] },
  efficiency: { dimension: "evEfficiency", fields: ["efficiency"] },
  fuelConsumption: { dimension: "consumption", fields: ["fuelConsumption"] },
  fuelPriceVolume: { dimension: "pricePerVolume", fields: ["fuelPrice"] },
} as const;

const EXAMPLES = {
  metric: {
    distance: "1500",
    efficiency: "17",
    pricePerKWh: "0.28",
    homePrice: "0.25",
    publicPrice: "0.55",
    homeSharePercent: "80",
    chargingLossPercent: "10",
    sessionEnergyKWh: "",
    fuelConsumption: "6.5",
    fuelPrice: "1.75",
  },
  us: {
    distance: "1000",
    efficiency: "3.6",
    pricePerKWh: "0.17",
    homePrice: "0.16",
    publicPrice: "0.45",
    homeSharePercent: "80",
    chargingLossPercent: "10",
    sessionEnergyKWh: "",
    fuelConsumption: "30",
    fuelPrice: "3.40",
  },
};

export function EvCalculator() {
  const form = useCalculatorForm({
    fields: FIELDS,
    initialUnits: unitsForSystem("metric"),
    bindings: BINDINGS,
    unitsForSystem,
  });
  const [pricingMode, setPricingMode] = useState<EvPricingMode>("single");
  const [compare, setCompare] = useState(false);
  const f = useFormatters();
  const t = useT();
  const { numbers, units } = form;
  const dist = units.distance;
  const du = t(dist);
  const fuelPrice = useManatFuelPrice(form, f.currency, units.fuelPriceVolume);

  const outcome = useMemo(
    () =>
      calculateEv({
        distance: numbers.distance,
        distanceUnit: dist,
        efficiency: numbers.efficiency,
        efficiencyUnit: units.efficiency,
        pricingMode,
        pricePerKWh: numbers.pricePerKWh,
        homePrice: numbers.homePrice,
        publicPrice: numbers.publicPrice,
        homeSharePercent: numbers.homeSharePercent,
        chargingLossPercent: numbers.chargingLossPercent,
        sessionEnergyKWh: numbers.sessionEnergyKWh,
        compare,
        fuelConsumption: numbers.fuelConsumption,
        fuelConsumptionUnit: units.fuelConsumption,
        fuelPrice: numbers.fuelPrice,
        fuelPriceVolumeUnit: units.fuelPriceVolume,
      }),
    [numbers, units, dist, pricingMode, compare],
  );
  const { errors, warnings } = fieldMessages(form, outcome, t);
  const ready = outcome.ok && !form.hasParseErrors;
  const r = outcome.ok ? outcome.result : null;

  const field = (name: EvField) => ({
    value: form.values[name],
    onChange: (v: string) => form.setValue(name, v),
    onBlur: () => form.touch(name),
    error: errors[name],
    warning: warnings[name],
  });
  const printUnit = (k: EvField): string => {
    switch (k) {
      case "distance":
        return dist;
      case "efficiency":
        return t(UNIT_LABELS[units.efficiency]);
      case "homeSharePercent":
      case "chargingLossPercent":
        return "%";
      case "sessionEnergyKWh":
        return t("kWh");
      case "fuelConsumption":
        return t(UNIT_LABELS[units.fuelConsumption]);
      case "fuelPrice":
        return `${f.symbol} ${t(VOLUME_PER[units.fuelPriceVolume])}`;
      default:
        return `${f.symbol}/${t("kWh")}`;
    }
  };
  const kwh = (n: number) => `${f.num(n, 1)} ${t("kWh")}`;
  const per100 = r ? (dist === "km" ? r.costPer100Km : r.costPer100Mi) : 0;

  const copyText =
    ready && r
      ? lines(
          t("CarMetric — EV charging cost estimate"),
          `${t("Distance")}: ${f.num(numbers.distance ?? 0, 1)} ${du}`,
          `${t("EV efficiency")}: ${form.values.efficiency} ${t(UNIT_LABELS[units.efficiency])}`,
          `${t("Energy into the battery")}: ${kwh(r.energyAtBattery)}`,
          `${t("Energy from the grid")}: ${kwh(r.energyFromGrid)}`,
          `${t("Charging loss")}: ${f.num(r.chargingLossPercent, 1)}%`,
          `${t("Charging cost")}: ${f.money(r.chargingCost)}`,
          `${t("Cost per 100 {unit}", { unit: du })}: ${f.money(per100)}`,
          r.homeCost !== undefined &&
            `${t("Home")}: ${f.money(r.homeCost)}; ${t("Public")}: ${f.money(r.publicCost ?? 0)}`,
          r.comparison &&
            t("Petrol/diesel for the same distance: {cost} (difference {savings})", {
              cost: f.money(r.comparison.fuelCost),
              savings: f.money(r.comparison.savings),
            }),
          t("Estimate based on your inputs; not a price quote."),
        )
      : null;

  // Only what the calculation used: the other pricing mode keeps its values out of sight.
  const usedFields = FIELDS.filter((k) => {
    if (numbers[k] === undefined) return false;
    if (k === "pricePerKWh") return pricingMode === "single";
    if (k === "homePrice" || k === "publicPrice" || k === "homeSharePercent")
      return pricingMode === "split";
    return compare || (k !== "fuelConsumption" && k !== "fuelPrice");
  });
  const sheet = () => ({
    title: t("CarMetric — EV charging cost estimate"),
    sections: [
      {
        title: t("Inputs used"),
        rows: usedFields.map((k) => ({
          label: t(LABELS[k]),
          value: numbers[k] ?? 0,
          unit: k === "distance" ? du : printUnit(k),
        })),
      },
      {
        title: t("Result"),
        rows: r
          ? [
              f.moneyRow(t("Charging cost"), r.chargingCost),
              f.moneyRow(t("Cost per 100 {unit}", { unit: du }), per100),
              { label: t("Energy from the grid"), value: r.energyFromGrid, unit: t("kWh") },
              { label: t("Energy into the battery"), value: r.energyAtBattery, unit: t("kWh") },
              { label: t("Charging losses"), value: r.chargingLossEnergy, unit: t("kWh") },
              ...(r.homeCost === undefined
                ? []
                : [f.moneyRow(t("Home"), r.homeCost), f.moneyRow(t("Public"), r.publicCost ?? 0)]),
              ...(r.comparison ? [f.moneyRow(t("Petrol/diesel"), r.comparison.fuelCost)] : []),
            ]
          : [],
      },
    ],
    note: t("Estimate based on your inputs; not a price quote."),
  });

  const reset = () => {
    form.reset();
    fuelPrice.restart();
    setPricingMode("single");
    setCompare(false);
  };
  const loadExample = () => {
    form.load(EXAMPLES);
    fuelPrice.restart();
    setPricingMode("single");
    setCompare(true);
  };

  return (
    <CalculatorShell
      calculator="ev"
      title={t("EV charging cost")}
      note={form.note}
      onReset={reset}
      onLoadExample={loadExample}
      copyText={copyText}
      sheet={sheet}
      headline={ready && r ? { label: t("Charging cost"), value: f.money(r.chargingCost) } : null}
      announcement={ready && r ? `${t("Charging cost")}: ${f.money(r.chargingCost)}` : ""}
      form={
        <>
          <CalculatorFormSection title={t("Distance and efficiency")}>
            <NumberField
              label={t("Distance")}
              required
              {...field("distance")}
              suffix={
                <InlineUnitSelect
                  label={t("Distance unit")}
                  value={dist}
                  options={t.options(form.unitOptions(DISTANCE_OPTIONS))}
                  onChange={(u) => form.setUnit("distance", u)}
                />
              }
            />
            <VehicleLookup
              kind="electric"
              onSelect={(v) => {
                const { combined } = v.consumption;
                if (!combined) {
                  form.setValue("efficiency", "");
                  form.setValue("chargingLossPercent", "10");
                  return;
                }
                form.fill("efficiency", fromKWhPer100Km(combined, units.efficiency));
                // Test figures are measured at the wall, so losses are already included.
                form.setValue("chargingLossPercent", "0");
              }}
            />
            <NumberField
              label={t("EV efficiency")}
              required
              {...field("efficiency")}
              suffix={
                <InlineUnitSelect
                  label={t("Efficiency unit")}
                  value={units.efficiency}
                  options={t.options(form.unitOptions(EV_EFFICIENCY_OPTIONS))}
                  onChange={(u) => form.setUnit("efficiency", u)}
                />
              }
            />
            <NumberField
              label={t("Charging loss")}
              {...field("chargingLossPercent")}
              suffix={<UnitText>%</UnitText>}
            />
          </CalculatorFormSection>
          <CalculatorFormSection title={t("Electricity price")}>
            <div className="sm:col-span-2">
              <SegmentedUnitControl
                legend={t("Pricing")}
                value={pricingMode}
                onChange={setPricingMode}
                options={[
                  { value: "single", label: t("One price") },
                  { value: "split", label: t("Home + public") },
                ]}
              />
            </div>
            {pricingMode === "single" ? (
              <NumberField
                label={t("Price per kWh")}
                required
                currency={f.symbol}
                {...field("pricePerKWh")}
                suffix={<UnitText>{t("per kWh")}</UnitText>}
              />
            ) : (
              <>
                <NumberField
                  label={t("Home price per kWh")}
                  required
                  currency={f.symbol}
                  {...field("homePrice")}
                  suffix={<UnitText>{t("per kWh")}</UnitText>}
                />
                <NumberField
                  label={t("Public price per kWh")}
                  required
                  currency={f.symbol}
                  {...field("publicPrice")}
                  suffix={<UnitText>{t("per kWh")}</UnitText>}
                />
                <NumberField
                  label={t("Share charged at home")}
                  required
                  {...field("homeSharePercent")}
                  suffix={<UnitText>%</UnitText>}
                />
              </>
            )}
          </CalculatorFormSection>
          <CalculatorFormSection title={t("Extras")}>
            <NumberField
              label={t("Cost of one charging session")}
              {...field("sessionEnergyKWh")}
              suffix={<UnitText>{t("kWh added")}</UnitText>}
            />
            <div className="sm:col-span-2">
              <CheckboxField
                label={t("Compare with a petrol or diesel car")}
                checked={compare}
                onChange={setCompare}
              />
            </div>
            {compare && (
              <>
                <NumberField
                  label={t("Petrol/diesel consumption")}
                  required
                  {...field("fuelConsumption")}
                  suffix={
                    <InlineUnitSelect
                      label={t("Consumption unit")}
                      value={units.fuelConsumption}
                      options={t.options(form.unitOptions(CONSUMPTION_OPTIONS))}
                      onChange={(u) => form.setUnit("fuelConsumption", u)}
                    />
                  }
                />
                <NumberField
                  label={t("Fuel price")}
                  required
                  currency={f.symbol}
                  shortcuts={
                    fuelPrice.inManat && (
                      <FuelPriceButtons
                        pricePerLitre={
                          numbers.fuelPrice === undefined
                            ? undefined
                            : toPricePerLitre(numbers.fuelPrice, units.fuelPriceVolume)
                        }
                        onPick={fuelPrice.pick}
                      />
                    )
                  }
                  {...field("fuelPrice")}
                  onChange={fuelPrice.type}
                  suffix={
                    <InlineUnitSelect
                      label={t("Fuel price unit")}
                      value={units.fuelPriceVolume}
                      options={t.options(form.unitOptions(PRICE_VOLUME_OPTIONS))}
                      onChange={(u) => form.setUnit("fuelPriceVolume", u)}
                    />
                  }
                />
              </>
            )}
          </CalculatorFormSection>
        </>
      }
      result={
        ready && r ? (
          <>
            <ResultSummaryCard
              label={t("Charging cost")}
              value={f.money(r.chargingCost)}
              sub={t("for {distance}, {cost} per 100 {unit}", {
                distance: `${f.num(numbers.distance ?? 0, 1)} ${du}`,
                cost: f.money(per100),
                unit: du,
              })}
            />
            <StatGrid
              items={[
                {
                  label: t("Energy from the grid"),
                  value: kwh(r.energyFromGrid),
                },
                {
                  label: t("Energy into the battery"),
                  value: kwh(r.energyAtBattery),
                },
                {
                  label: t("Charging losses"),
                  value: kwh(r.chargingLossEnergy),
                },
                {
                  label: `${t("Effective price")} /${t("kWh")}`,
                  value: f.unitPrice(r.effectivePricePerKWh),
                },
              ]}
            />
            <WarningList warnings={outcome.warnings.map((w) => t(w.text))} />
            {r.homeCost !== undefined && r.publicCost !== undefined && (
              <BreakdownList
                title={t("Home and public charging")}
                items={[
                  {
                    label: `${t("Home")}, ${kwh(r.homeEnergy ?? 0)}`,
                    value: f.money(r.homeCost),
                    share: r.chargingCost > 0 ? r.homeCost / r.chargingCost : 0,
                  },
                  {
                    label: `${t("Public")}, ${kwh(r.publicEnergy ?? 0)}`,
                    value: f.money(r.publicCost),
                    share: r.chargingCost > 0 ? r.publicCost / r.chargingCost : 0,
                  },
                ]}
                total={{ label: t("Total"), value: f.money(r.chargingCost) }}
              />
            )}
            {r.comparison && (
              <div className="rounded-[var(--radius-control)] border border-line p-4">
                <h3 className="font-semibold text-ink">
                  {t("Compared with your petrol/diesel figures")}
                </h3>
                <p className="mt-2 text-ink">
                  {inline(
                    t(
                      r.comparison.savings >= 0
                        ? "Charging is **{amount} cheaper** over {distance}."
                        : "Charging is **{amount} more expensive** over {distance}.",
                      {
                        amount: f.money(Math.abs(r.comparison.savings)),
                        distance: `${f.num(numbers.distance ?? 0, 0)} ${du}`,
                      },
                    ),
                  )}
                </p>
                <div className="mt-3">
                  <BreakdownList
                    title={t("Energy cost per 100 {unit}", { unit: du })}
                    items={(() => {
                      const ev = per100;
                      const fuel =
                        dist === "km"
                          ? r.comparison.fuelCostPer100Km
                          : r.comparison.fuelCostPer100Mi;
                      const max = Math.max(ev, fuel) || 1;
                      return [
                        { label: t("EV charging"), value: f.money(ev), share: ev / max },
                        { label: t("Petrol/diesel"), value: f.money(fuel), share: fuel / max },
                      ];
                    })()}
                  />
                </div>
              </div>
            )}
            {r.session && (
              <StatGrid
                items={[
                  { label: t("One session costs"), value: f.money(r.session.cost) },
                  {
                    label: t("Range added"),
                    value: `${f.num(fromKm(r.session.rangeKm, dist), 0)} ${du}`,
                  },
                ]}
              />
            )}
            <FormulaDisclosure>
              <FormulaLine>
                {t("Battery energy = {km} km × {rate} kWh/100 km ÷ 100 = {energy} kWh", {
                  km: f.num(r.distanceKm, 1),
                  rate: f.num(r.efficiencyKWhPer100Km, 2),
                  energy: f.num(r.energyAtBattery, 2),
                })}
              </FormulaLine>
              <FormulaLine>
                {t("Grid energy = {battery} ÷ (1 − {loss}) = {grid} kWh", {
                  battery: f.num(r.energyAtBattery, 2),
                  loss: f.num(r.chargingLossPercent / 100, 3),
                  grid: f.num(r.energyFromGrid, 2),
                })}
              </FormulaLine>
              <FormulaLine>
                {t("Cost = {energy} kWh × {price} = {cost}", {
                  energy: f.num(r.energyFromGrid, 2),
                  price: f.unitPrice(r.effectivePricePerKWh),
                  cost: f.money(r.chargingCost),
                })}
              </FormulaLine>
              {pricingMode === "split" && (
                <FormulaLine>
                  {t("Average price = home share × home price + public share × public price")}
                </FormulaLine>
              )}
            </FormulaDisclosure>
            <PrintInputs
              items={FIELDS.filter((k) => form.values[k].trim() !== "").map((k) => ({
                label: t(LABELS[k]),
                value: `${form.values[k]} ${printUnit(k)}`.trim(),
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
