"use client";

import { useMemo, useState } from "react";
import { calculateEv, type EvField, type EvPricingMode } from "@/lib/calculations/ev";
import { fromKm, UNIT_LABELS, unitDefaultsFor, fromKWhPer100Km } from "@/lib/conversions/units";
import { toInputString } from "@/lib/formatting/format";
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
import { useFormatters } from "./useFormatters";
import {
  CONSUMPTION_OPTIONS,
  DISTANCE_OPTIONS,
  EV_EFFICIENCY_OPTIONS,
  hasNonRequiredErrors,
  lines,
  missingFields,
  PRICE_VOLUME_OPTIONS,
  VOLUME_WORD,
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

const LABELS: Record<EvField, string> = {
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
  const { numbers, units } = form;
  const dist = units.distance;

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
  const { errors, warnings } = fieldMessages(form, outcome);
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
        return UNIT_LABELS[units.efficiency];
      case "homeSharePercent":
      case "chargingLossPercent":
        return "%";
      case "sessionEnergyKWh":
        return "kWh";
      case "fuelConsumption":
        return UNIT_LABELS[units.fuelConsumption];
      case "fuelPrice":
        return `${f.currency} per ${VOLUME_WORD[units.fuelPriceVolume]}`;
      default:
        return `${f.currency}/kWh`;
    }
  };
  const per100 = r ? (dist === "km" ? r.costPer100Km : r.costPer100Mi) : 0;

  const copyText =
    ready && r
      ? lines(
          "CarMetric — EV charging cost estimate",
          `Distance: ${f.num(numbers.distance ?? 0, 1)} ${dist}`,
          `Efficiency: ${form.values.efficiency} ${UNIT_LABELS[units.efficiency]}`,
          `Energy at battery: ${f.num(r.energyAtBattery, 1)} kWh`,
          `Energy from grid (incl. ${f.num(r.chargingLossPercent, 1)}% loss): ${f.num(r.energyFromGrid, 1)} kWh`,
          `Charging cost: ${f.money(r.chargingCost)}`,
          `Cost per 100 ${dist}: ${f.money(per100)}`,
          r.homeCost !== undefined &&
            `Home: ${f.money(r.homeCost)}; Public: ${f.money(r.publicCost ?? 0)}`,
          r.comparison &&
            `Petrol/diesel for the same distance: ${f.money(r.comparison.fuelCost)} (difference ${f.money(r.comparison.savings)})`,
          "Estimate based on your inputs; not a price quote.",
        )
      : null;

  const reset = () => {
    form.reset();
    setPricingMode("single");
    setCompare(false);
  };
  const loadExample = () => {
    form.load(EXAMPLES);
    setPricingMode("single");
    setCompare(true);
  };

  return (
    <CalculatorShell
      calculator="ev"
      title="EV charging cost"
      note={form.note}
      onReset={reset}
      onLoadExample={loadExample}
      copyText={copyText}
      announcement={ready && r ? `Charging cost ${f.money(r.chargingCost)}` : ""}
      form={
        <>
          <CalculatorFormSection title="Distance and efficiency">
            <NumberField
              label="Distance"
              required
              {...field("distance")}
              suffix={
                <InlineUnitSelect
                  label="Distance unit"
                  value={dist}
                  options={DISTANCE_OPTIONS}
                  onChange={(u) => form.setUnit("distance", u)}
                />
              }
            />
            <VehicleLookup
              kind="electric"
              onSelect={(v) => {
                form.setValue(
                  "efficiency",
                  toInputString(fromKWhPer100Km(v.consumption.combined, units.efficiency), 2),
                );
                // EPA figures are measured at the wall, so losses are already included.
                form.setValue("chargingLossPercent", "0");
              }}
            />
            <NumberField
              label="EV efficiency"
              required
              {...field("efficiency")}
              hint="From your car’s trip computer. Varies with speed, temperature and load."
              suffix={
                <InlineUnitSelect
                  label="Efficiency unit"
                  value={units.efficiency}
                  options={EV_EFFICIENCY_OPTIONS}
                  onChange={(u) => form.setUnit("efficiency", u)}
                />
              }
            />
            <NumberField
              label="Charging loss"
              optionalLabel="optional, 0% if empty"
              {...field("chargingLossPercent")}
              suffix={<UnitText>%</UnitText>}
              hint="Energy lost between the meter and the battery. Often around 5–20%."
            />
          </CalculatorFormSection>
          <CalculatorFormSection
            title="Electricity price"
            description={`Per kWh, in ${f.currency}. Entered manually — no live tariffs.`}
          >
            <div className="sm:col-span-2">
              <SegmentedUnitControl
                legend="Pricing"
                value={pricingMode}
                onChange={setPricingMode}
                options={[
                  { value: "single", label: "One price" },
                  { value: "split", label: "Home + public" },
                ]}
              />
            </div>
            {pricingMode === "single" ? (
              <NumberField
                label="Price per kWh"
                required
                prefix={f.symbol}
                {...field("pricePerKWh")}
                suffix={<UnitText>/kWh</UnitText>}
              />
            ) : (
              <>
                <NumberField
                  label="Home price per kWh"
                  required
                  prefix={f.symbol}
                  {...field("homePrice")}
                  suffix={<UnitText>/kWh</UnitText>}
                />
                <NumberField
                  label="Public price per kWh"
                  required
                  prefix={f.symbol}
                  {...field("publicPrice")}
                  suffix={<UnitText>/kWh</UnitText>}
                />
                <NumberField
                  label="Share charged at home"
                  required
                  {...field("homeSharePercent")}
                  suffix={<UnitText>%</UnitText>}
                  hint="0–100. The rest is charged publicly."
                />
              </>
            )}
          </CalculatorFormSection>
          <CalculatorFormSection title="Extras">
            <NumberField
              label="Cost of one charging session"
              {...field("sessionEnergyKWh")}
              suffix={<UnitText>kWh added</UnitText>}
              hint="Energy added to the battery in one session, e.g. 10% to 80% of a 60 kWh pack = 42 kWh."
            />
            <div className="sm:col-span-2">
              <CheckboxField
                label="Compare with a petrol or diesel car"
                checked={compare}
                onChange={setCompare}
                hint="Uses the consumption and fuel price you enter below."
              />
            </div>
            {compare && (
              <>
                <NumberField
                  label="Petrol/diesel consumption"
                  required
                  {...field("fuelConsumption")}
                  suffix={
                    <InlineUnitSelect
                      label="Consumption unit"
                      value={units.fuelConsumption}
                      options={CONSUMPTION_OPTIONS}
                      onChange={(u) => form.setUnit("fuelConsumption", u)}
                    />
                  }
                />
                <NumberField
                  label="Fuel price"
                  required
                  prefix={f.symbol}
                  {...field("fuelPrice")}
                  suffix={
                    <InlineUnitSelect
                      label="Fuel price unit"
                      value={units.fuelPriceVolume}
                      options={PRICE_VOLUME_OPTIONS}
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
              label="Charging cost"
              value={f.money(r.chargingCost)}
              sub={`for ${f.num(numbers.distance ?? 0, 1)} ${dist}, ${f.money(per100)} per 100 ${dist}`}
            />
            <StatGrid
              items={[
                {
                  label: "Energy from the grid",
                  value: `${f.num(r.energyFromGrid, 1)} kWh`,
                  hint: "what you pay for",
                },
                {
                  label: "Energy into the battery",
                  value: `${f.num(r.energyAtBattery, 1)} kWh`,
                  hint: "what the car uses",
                },
                {
                  label: "Charging losses",
                  value: `${f.num(r.chargingLossEnergy, 1)} kWh`,
                  hint: `${f.num(r.chargingLossPercent, 1)}% of grid energy`,
                },
                { label: "Effective price", value: `${f.unitPrice(r.effectivePricePerKWh)}/kWh` },
              ]}
            />
            <WarningList warnings={outcome.warnings.map((w) => w.message)} />
            {r.homeCost !== undefined && r.publicCost !== undefined && (
              <BreakdownList
                title="Home and public charging"
                items={[
                  {
                    label: `Home, ${f.num(r.homeEnergy ?? 0, 1)} kWh`,
                    value: f.money(r.homeCost),
                    share: r.chargingCost > 0 ? r.homeCost / r.chargingCost : 0,
                  },
                  {
                    label: `Public, ${f.num(r.publicEnergy ?? 0, 1)} kWh`,
                    value: f.money(r.publicCost),
                    share: r.chargingCost > 0 ? r.publicCost / r.chargingCost : 0,
                  },
                ]}
                total={{ label: "Total", value: f.money(r.chargingCost) }}
              />
            )}
            {r.comparison && (
              <div className="rounded-[var(--radius-control)] border border-line p-4">
                <h3 className="font-semibold text-ink">Compared with your petrol/diesel figures</h3>
                <p className="mt-2 text-ink">
                  {r.comparison.savings >= 0 ? (
                    <>
                      Charging is <strong>{f.money(r.comparison.savings)} cheaper</strong> over{" "}
                      {f.num(numbers.distance ?? 0, 0)} {dist}.
                    </>
                  ) : (
                    <>
                      Charging is <strong>{f.money(-r.comparison.savings)} more expensive</strong>{" "}
                      over {f.num(numbers.distance ?? 0, 0)} {dist}.
                    </>
                  )}
                </p>
                <div className="mt-3">
                  <BreakdownList
                    title={`Energy cost per 100 ${dist}`}
                    items={(() => {
                      const ev = per100;
                      const fuel =
                        dist === "km"
                          ? r.comparison.fuelCostPer100Km
                          : r.comparison.fuelCostPer100Mi;
                      const max = Math.max(ev, fuel) || 1;
                      return [
                        { label: "EV charging", value: f.money(ev), share: ev / max },
                        { label: "Petrol/diesel", value: f.money(fuel), share: fuel / max },
                      ];
                    })()}
                  />
                </div>
                <p className="mt-3 text-sm text-muted">
                  Energy only. Purchase price, maintenance, insurance and depreciation are not
                  compared here.
                </p>
              </div>
            )}
            {r.session && (
              <StatGrid
                items={[
                  { label: "One session costs", value: f.money(r.session.cost) },
                  {
                    label: "Range added",
                    value: `${f.num(fromKm(r.session.rangeKm, dist), 0)} ${dist}`,
                    hint: `${f.num(r.session.energyFromGrid, 1)} kWh from the grid`,
                  },
                ]}
              />
            )}
            <FormulaDisclosure>
              <FormulaLine>
                Battery energy = {f.num(r.distanceKm, 1)} km × {f.num(r.efficiencyKWhPer100Km, 2)}{" "}
                kWh/100 km ÷ 100 = {f.num(r.energyAtBattery, 2)} kWh
              </FormulaLine>
              <FormulaLine>
                Grid energy = {f.num(r.energyAtBattery, 2)} ÷ (1 −{" "}
                {f.num(r.chargingLossPercent / 100, 3)}) = {f.num(r.energyFromGrid, 2)} kWh
              </FormulaLine>
              <FormulaLine>
                Cost = {f.num(r.energyFromGrid, 2)} kWh × {f.unitPrice(r.effectivePricePerKWh)} ={" "}
                {f.money(r.chargingCost)}
                {pricingMode === "split" &&
                  " (home share × home price + public share × public price)"}
              </FormulaLine>
            </FormulaDisclosure>
            <PrintInputs
              items={FIELDS.filter((k) => form.values[k].trim() !== "").map((k) => ({
                label: LABELS[k],
                value: `${form.values[k]} ${printUnit(k)}`.trim(),
              }))}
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
