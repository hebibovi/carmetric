"use client";

import { useT } from "@/lib/i18n/client";
import type { MsgKey, Translate } from "@/lib/i18n/translate";
import { forget, recall, remember, useKeptState } from "@/lib/storage/kept";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { SelectField } from "@/components/forms/fields";
import { SearchSelect } from "@/components/forms/SearchSelect";
import {
  ALL_YEARS,
  CATALOG_YEARS,
  loadMake,
  type MakeCatalog,
  MAKES,
  type Vehicle,
  variantsOf,
  yearsOf,
} from "@/lib/vehicles/catalog";

type Variant = ReturnType<typeof variantsOf>[number];

const opt = (v: string) => ({ value: v, label: v });
const MAKE_OPTIONS = MAKES.map((m) => ({ value: m.slug, label: m.name }));

const VARIANT_WORDS = {
  turbo: "turbo",
  petrol: "petrol",
  diesel: "diesel",
  hybrid: "hybrid",
  "plug-in hybrid": "plug-in hybrid",
  electric: "electric",
  manual: "manual",
  automatic: "automatic",
  CVT: "CVT",
  AWD: "AWD",
} as const satisfies Record<string, MsgKey>;

/** Translates "2.0 L, 4 cyl, turbo, automatic" word by word; unknown parts are kept. */
export function variantLabel(label: string, t: Translate): string {
  if (!label) return t("Standard");
  return label
    .split(", ")
    .map((part) => {
      const cylinders = /^(\d+) cyl$/.exec(part);
      if (cylinders) return t("{n} cyl", { n: cylinders[1] });
      const litres = /^([\d.]+) L$/.exec(part);
      if (litres) return `${litres[1]} ${t("L")}`;
      const known = VARIANT_WORDS[part as keyof typeof VARIANT_WORDS];
      return known ? t(known) : part;
    })
    .join(", ");
}

/** Some cars were tested on ordinary and on high-octane petrol; the name then says which. */
function engineName(v: Variant, all: readonly Variant[], t: Translate): string {
  const name = variantLabel(v.label, t);
  const twins = all.filter((o) => o.label === v.label).length > 1;
  return twins && v.fuel === "premium" ? `${name}, ${t("high-octane petrol")}` : name;
}

/** Keeps only models/years that have a variant of the requested kind. */
function filterCatalog(catalog: MakeCatalog, kind: "any" | "fuel" | "electric"): MakeCatalog {
  if (kind === "any") return catalog;
  const out: MakeCatalog = {};
  for (const [model, years] of Object.entries(catalog)) {
    for (const [year, variants] of Object.entries(years)) {
      const kept = variants.filter((v) => (v[1] === "electric") === (kind === "electric"));
      if (kept.length) (out[model] ??= {})[year] = kept;
    }
  }
  return out;
}

export interface ExampleCar {
  /** Slug from the make list. */
  make: string;
  model: string;
  year: string;
  /** Untranslated label of the variant. */
  engine: string;
}

interface PickedCar {
  make: string;
  model: string;
  year: string;
  /** Index of the engine. */
  variant: string;
}

/** Make → model → year → engine. Calls onSelect with a car, or null while incomplete. */
export function VehiclePicker({
  id,
  onSelect,
  kind = "any",
  example,
  wide,
  hideSource,
}: {
  /** Name under which the chosen car is kept while visiting other pages. */
  id: string;
  onSelect: (vehicle: Vehicle | null) => void;
  kind?: "any" | "fuel" | "electric";
  /** Car chosen at the start. Must not change between renders. */
  example?: ExampleCar;
  /** Four fields in a row on large screens; the caller shows <CatalogNote />. */
  wide?: boolean;
  /** For uses that do not take the consumption. */
  hideSource?: boolean;
}) {
  const t = useT();
  const [before] = useState(() => recall<PickedCar>(id));
  const [make, setMake] = useState(before?.make ?? example?.make ?? "");
  const [model, setModel] = useState(before?.model ?? "");
  const [year, setYear] = useState(before?.year ?? "");
  const [variant, setVariant] = useState(before?.variant ?? "");
  const [catalog, setCatalog] = useState<MakeCatalog | null>(null);
  const [source, setSource] = useState<Vehicle["source"]>();
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle");
  const latest = useRef(make);
  const select = useRef(onSelect);

  useEffect(() => {
    const first = before?.make ?? example?.make;
    if (!first) return;
    let active = true;
    loadMake(first).then(
      (data) => {
        if (!active || latest.current !== first) return;
        if (before) {
          // The caller has kept what it took from this car.
          const shown = filterCatalog(data, kind);
          setCatalog(shown);
          if (before.variant !== "")
            setSource(variantsOf(shown, before.model, before.year)[Number(before.variant)]?.source);
          return;
        }
        if (!example) return;
        const { model, year, engine } = example;
        const variants = variantsOf(data, model, year);
        const index = variants.findIndex((v) => v.label === engine);
        setCatalog(filterCatalog(data, kind));
        if (index < 0) return;
        setModel(model);
        setYear(year);
        setVariant(String(index));
        const name = MAKES.find((x) => x.slug === example.make)?.name ?? example.make;
        select.current({ ...variants[index], make: name, model, year });
        setSource(variants[index].source);
      },
      () => active && latest.current === first && setStatus("failed"),
    );
    return () => {
      active = false;
    };
  }, [before, example, kind]);

  useEffect(() => {
    if (catalog) remember(id, { make, model, year, variant } satisfies PickedCar);
  }, [id, catalog, make, model, year, variant]);

  const models = useMemo(() => Object.keys(catalog ?? {}), [catalog]);
  const years = catalog && model ? yearsOf(catalog, model) : [];
  const variants = catalog && year ? variantsOf(catalog, model, year) : [];

  async function pickMake(slug: string) {
    latest.current = slug;
    setMake(slug);
    setModel("");
    setYear("");
    setVariant("");
    setCatalog(null);
    setSource(undefined);
    setStatus("loading");
    onSelect(null);
    try {
      const data = await loadMake(slug);
      if (latest.current !== slug) return;
      setCatalog(filterCatalog(data, kind));
      setStatus("idle");
    } catch {
      if (latest.current === slug) setStatus("failed");
    }
  }

  function emit(m: string, y: string, index: number) {
    const chosen = catalog && variantsOf(catalog, m, y)[index];
    const makeName = MAKES.find((x) => x.slug === make)?.name ?? make;
    setSource(chosen ? chosen.source : undefined);
    onSelect(
      chosen ? { ...chosen, make: makeName, model: m, year: y === ALL_YEARS ? "" : y } : null,
    );
  }

  function pickYear(m: string, y: string) {
    setYear(y);
    const only = catalog && variantsOf(catalog, m, y).length === 1;
    setVariant(only ? "0" : "");
    if (only) emit(m, y, 0);
    else {
      setSource(undefined);
      onSelect(null);
    }
  }

  function pickModel(m: string) {
    setModel(m);
    const available = catalog ? yearsOf(catalog, m) : [];
    if (available.length === 1) pickYear(m, available[0]);
    else {
      setYear("");
      setVariant("");
      setSource(undefined);
      onSelect(null);
    }
  }

  return (
    <div
      className={`field-grid grid grid-cols-[minmax(0,1fr)_7.75rem] gap-4 max-sm:gap-x-3 sm:grid-cols-2 ${wide ? "lg:grid-cols-4" : ""}`}
    >
      <SearchSelect
        className="max-sm:col-span-full"
        label={t("Make")}
        value={make}
        placeholder={t("Choose make")}
        options={MAKE_OPTIONS}
        onChange={pickMake}
      />
      <SearchSelect
        label={t("Model")}
        value={model}
        placeholder={t(status === "loading" ? "Loading…" : "Choose model")}
        disabled={models.length === 0}
        options={models.map(opt)}
        onChange={pickModel}
      />
      <SelectField
        label={t("Year")}
        value={year}
        placeholder={t("Choose year")}
        disabled={!model}
        options={years.map((y) =>
          y === ALL_YEARS
            ? { value: y, label: t(years.length > 1 ? "Other years" : "All years") }
            : opt(y),
        )}
        onChange={(y) => pickYear(model, y)}
      />
      <SelectField
        className="max-sm:col-span-full"
        label={t("Engine")}
        value={variant}
        placeholder={t("Choose engine")}
        disabled={!year}
        options={variants.map((v, i) => ({ value: String(i), label: engineName(v, variants, t) }))}
        onChange={(i) => {
          setVariant(i);
          emit(model, year, Number(i));
        }}
      />
      <div role="status" className="col-span-full text-sm empty:hidden">
        {status === "failed" && (
          <span className="text-danger">
            {t(
              "The car list could not be loaded. Check your connection and choose the make again.",
            )}
          </span>
        )}
        {status === "idle" && catalog && models.length === 0 && (
          <span className="text-muted">
            {t(
              kind === "electric"
                ? "No electric models listed for this make."
                : "No petrol or diesel models listed for this make.",
            )}
          </span>
        )}
      </div>
      {!wide && !hideSource && (
        <div className="col-span-full">
          <CatalogNote source={source} />
        </div>
      )}
    </div>
  );
}

/** Where the figure of the chosen car comes from. */
export function CatalogNote({ source }: { source: Vehicle["source"] }) {
  const t = useT();
  if (!source) return null;
  return (
    <p className="text-sm text-muted">
      {source === "us-test"
        ? t("US test figures, {from}–{to} models", CATALOG_YEARS)
        : t("Declared figure. Real consumption is usually higher.")}
    </p>
  );
}

/** Empties a VehicleLookup along with its form. */
export function useLookupReset(id: string) {
  const [key, setKey] = useState(0);
  return {
    key,
    clear: () => {
      forget(id);
      forget(`${id}.unknown`);
      setKey((k) => k + 1);
    },
  };
}

/** Box in a form with a car picker inside. */
export function LookupBox({
  title,
  open,
  children,
}: {
  title: string;
  /** Open at the start. */
  open?: boolean;
  children: ReactNode;
}) {
  return (
    <details
      open={open}
      className="group rounded-[var(--radius-control)] border border-control sm:col-span-2"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-medium text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <svg
          width="12"
          height="8"
          viewBox="0 0 12 8"
          aria-hidden="true"
          className="shrink-0 transition-transform group-open:rotate-180"
        >
          <path
            d="m1.5 1.5 4.5 4.5 4.5-4.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </summary>
      <div className="border-t border-line p-4">{children}</div>
    </details>
  );
}

/** Helper that fills a calculator's consumption field from a chosen car. */
export function VehicleLookup({
  id,
  kind,
  open,
  onSelect,
}: {
  id: string;
  kind: "fuel" | "electric";
  open?: boolean;
  onSelect: (vehicle: Vehicle) => void;
}) {
  const t = useT();
  const [unknown, setUnknown] = useKeptState(`${id}.unknown`, false);
  return (
    <LookupBox title={t("Don’t know your consumption? Find your car")} open={open}>
      <VehiclePicker
        id={id}
        kind={kind}
        onSelect={(v) => {
          setUnknown(v !== null && v.consumption.combined === undefined);
          if (v) onSelect(v);
        }}
      />
      <p role="status" className="mt-3 text-sm text-ink empty:hidden">
        {unknown && t("We have no figure for this car. Enter the consumption below.")}
      </p>
    </LookupBox>
  );
}
