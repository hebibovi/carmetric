"use client";

import { useMemo } from "react";
import { calculateEv, CHARGING_LOSS_PERCENT, type EvField } from "@/lib/calculations/ev";
import {
  toPricePerLitre,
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
import { useLookupReset, VehicleLookup } from "./VehiclePicker";
import { fieldMessages, useCalculatorForm } from "./useCalculatorForm";
import { ElectricityPriceButtons } from "./ElectricityPriceButtons";
import { FuelPriceButtons } from "./FuelPriceButtons";
import { useManatFuelPrice } from "./useManatFuelPrice";
import { useFormatters } from "./useFormatters";
import { useT } from "@/lib/i18n/client";
import { inline } from "@/lib/i18n/markdown";
import { useKeptState } from "@/lib/storage/kept";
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
  type Way,
  WAY_OPTIONS,
} from "./shared";

const FIELDS = [
  "distance",
  "efficiency",
  "pricePerKWh",
  "fuelConsumption",
  "fuelPrice",
] as const satisfies readonly EvField[];

const LABELS: Record<EvField, MsgKey> = {
  distance: "Distance",
  efficiency: "EV efficiency",
  pricePerKWh: "Electricity price",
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
    fuelConsumption: "6.5",
    fuelPrice: "1.75",
  },
  us: {
    distance: "1000",
    efficiency: "3.6",
    pricePerKWh: "0.17",
    fuelConsumption: "30",
    fuelPrice: "3.40",
  },
};

export function EvCalculator() {
  const form = useCalculatorForm({
    id: "ev",
    fields: FIELDS,
    initialUnits: unitsForSystem("metric"),
    bindings: BINDINGS,
    unitsForSystem,
  });
  /** The figure in the form is from test data, which already include the charging losses. */
  const [atWall, setAtWall] = useKeptState("ev.atWall", false);
  const [compare, setCompare] = useKeptState("ev.compare", false);
  const lookup = useLookupReset("ev.car");
  const f = useFormatters();
  const t = useT();
  const { units } = form;
  const [way, setWay] = useKeptState<Way>("ev.way", "one");
  /** As typed, except that the distance is the whole way driven. */
  const numbers = useMemo(() => {
    const { distance } = form.numbers;
    const ways = way === "return" ? 2 : 1;
    return { ...form.numbers, distance: distance === undefined ? undefined : distance * ways };
  }, [form.numbers, way]);
  const dist = units.distance;
  const du = t(dist);
  const fuelPrice = useManatFuelPrice("ev", form, f.currency, units.fuelPriceVolume);

  /** A suggested price is in manat, so it goes when the currency changes; a typed one stays. */
  const [suggested, setSuggested] = useKeptState("ev.tariff", false);
  if (suggested && !fuelPrice.inManat) {
    setSuggested(false);
    form.setValue("pricePerKWh", "");
  }

  const outcome = useMemo(
    () =>
      calculateEv({
        distance: numbers.distance,
        distanceUnit: dist,
        efficiency: numbers.efficiency,
        efficiencyUnit: units.efficiency,
        pricePerKWh: numbers.pricePerKWh,
        chargingLossPercent: atWall ? 0 : CHARGING_LOSS_PERCENT,
        compare,
        fuelConsumption: numbers.fuelConsumption,
        fuelConsumptionUnit: units.fuelConsumption,
        fuelPrice: numbers.fuelPrice,
        fuelPriceVolumeUnit: units.fuelPriceVolume,
      }),
    [numbers, units, dist, atWall, compare],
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
      case "fuelConsumption":
        return t(UNIT_LABELS[units.fuelConsumption]);
      case "fuelPrice":
        return `${f.symbol} ${t(VOLUME_PER[units.fuelPriceVolume])}`;
      default:
        return `${f.symbol}/${t("kWh")}`;
    }
  };
  const kwh = (n: number) => `${f.num(n, 1)} ${t("kWh")}`;
  const lossLabel = `${t("Charging losses")}, ${f.num(CHARGING_LOSS_PERCENT)}%`;
  const per100 = r ? (dist === "km" ? r.costPer100Km : r.costPer100Mi) : 0;

  const copyText =
    ready && r
      ? lines(
          t("Roadsum — EV charging cost estimate"),
          `${t("Distance")}: ${f.num(numbers.distance ?? 0, 1)} ${du}`,
          `${t("EV efficiency")}: ${form.values.efficiency} ${t(UNIT_LABELS[units.efficiency])}`,
          `${t("Energy from the grid")}: ${kwh(r.energyFromGrid)}`,
          `${t("Charging cost")}: ${f.money(r.chargingCost)}`,
          `${t("Cost per 100 {unit}", { unit: du })}: ${f.money(per100)}`,
          r.comparison &&
            t("Petrol/diesel for the same distance: {cost} (difference {savings})", {
              cost: f.money(r.comparison.fuelCost),
              savings: f.money(r.comparison.savings),
            }),
          t("Estimate based on your inputs; not a price quote."),
        )
      : null;

  const usedFields = FIELDS.filter((k) => {
    if (numbers[k] === undefined) return false;
    return compare || (k !== "fuelConsumption" && k !== "fuelPrice");
  });
  const sheet = () => ({
    title: t("Roadsum — EV charging cost estimate"),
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
              ...(atWall
                ? []
                : [{ label: lossLabel, value: r.chargingLossEnergy, unit: t("kWh") }]),
              ...(r.comparison ? [f.moneyRow(t("Petrol/diesel"), r.comparison.fuelCost)] : []),
            ]
          : [],
      },
    ],
    note: t("Estimate based on your inputs; not a price quote."),
  });

  const reset = () => {
    form.reset();
    lookup.clear();
    fuelPrice.restart();
    setSuggested(false);
    setWay("one");
    setAtWall(false);
    setCompare(false);
  };
  const loadExample = () => {
    form.load(EXAMPLES);
    lookup.clear();
    fuelPrice.restart();
    setSuggested(false);
    setWay("one");
    setAtWall(false);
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
          <CalculatorFormSection title={t("Car and electricity")}>
            <VehicleLookup
              key={lookup.key}
              id="ev.car"
              kind="electric"
              open
              onSelect={(v) => {
                const { combined } = v.consumption;
                if (!combined) {
                  form.setValue("efficiency", "");
                  setAtWall(false);
                  return;
                }
                form.fill("efficiency", fromKWhPer100Km(combined, units.efficiency));
                setAtWall(true);
              }}
            />
            <NumberField
              label={t("EV efficiency")}
              required
              {...field("efficiency")}
              onChange={(value) => {
                form.setValue("efficiency", value);
                setAtWall(false);
              }}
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
              label={t("Price per kWh")}
              required
              currency={f.symbol}
              {...field("pricePerKWh")}
              onChange={(value) => {
                setSuggested(false);
                form.setValue("pricePerKWh", value);
              }}
              shortcuts={
                fuelPrice.inManat && (
                  <ElectricityPriceButtons
                    pricePerKWh={numbers.pricePerKWh}
                    onPick={(price) => {
                      setSuggested(true);
                      form.fill("pricePerKWh", price, 3);
                    }}
                  />
                )
              }
              suffix={<UnitText>{t("per kWh")}</UnitText>}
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
          <CalculatorFormSection title={t("Journey")}>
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
            <div className="sm:row-span-3">
              <SegmentedUnitControl
                legend={t("Direction")}
                value={way}
                options={t.options(WAY_OPTIONS)}
                onChange={setWay}
              />
            </div>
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
                ...(atWall ? [] : [{ label: lossLabel, value: kwh(r.chargingLossEnergy) }]),
              ]}
            />
            <WarningList warnings={outcome.warnings.map((w) => t(w.text))} />
            {r.comparison && (
              <div className="rounded-[var(--radius-control)] bg-raised p-4">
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
            <FormulaDisclosure>
              <FormulaLine>
                {t("Battery energy = {km} km × {rate} kWh/100 km ÷ 100 = {energy} kWh", {
                  km: f.num(r.distanceKm, 1),
                  rate: f.num(r.efficiencyKWhPer100Km, 2),
                  energy: f.num(r.energyAtBattery, 2),
                })}
              </FormulaLine>
              {!atWall && (
                <FormulaLine>
                  {t("Grid energy = {battery} ÷ (1 − {loss}) = {grid} kWh", {
                    battery: f.num(r.energyAtBattery, 2),
                    loss: f.num(CHARGING_LOSS_PERCENT / 100),
                    grid: f.num(r.energyFromGrid, 2),
                  })}
                </FormulaLine>
              )}
              <FormulaLine>
                {t("Cost = {energy} kWh × {price} = {cost}", {
                  energy: f.num(r.energyFromGrid, 2),
                  price: f.unitPrice(r.pricePerKWh),
                  cost: f.money(r.chargingCost),
                })}
              </FormulaLine>
            </FormulaDisclosure>
            <PrintInputs
              items={usedFields.map((k) => ({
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
