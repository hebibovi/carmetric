"use client";

import { useT } from "@/lib/i18n/client";
import type { MsgKey, Translate } from "@/lib/i18n/translate";
import { useEffect, useMemo, useRef, useState } from "react";
import { SelectField } from "@/components/forms/fields";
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

/** Make → model → year → engine. Calls onSelect with a car, or null while incomplete. */
export function VehiclePicker({
  onSelect,
  kind = "any",
  example,
  wide,
}: {
  onSelect: (vehicle: Vehicle | null) => void;
  kind?: "any" | "fuel" | "electric";
  /** Car chosen at the start. Must not change between renders. */
  example?: ExampleCar;
  /** Four fields in a row on large screens; the caller shows <CatalogNote />. */
  wide?: boolean;
}) {
  const t = useT();
  const [make, setMake] = useState(example?.make ?? "");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [variant, setVariant] = useState("");
  const [catalog, setCatalog] = useState<MakeCatalog | null>(null);
  const [source, setSource] = useState<Vehicle["source"]>();
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle");
  const latest = useRef(example?.make ?? "");
  const select = useRef(onSelect);

  useEffect(() => {
    if (!example) return;
    let active = true;
    loadMake(example.make).then(
      (data) => {
        if (!active || latest.current !== example.make) return;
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
      () => active && latest.current === example.make && setStatus("failed"),
    );
    return () => {
      active = false;
    };
  }, [example, kind]);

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
      className={`field-grid grid grid-cols-1 gap-4 sm:grid-cols-2 ${wide ? "lg:grid-cols-4" : ""}`}
    >
      <SelectField
        label={t("Make")}
        value={make}
        placeholder={t("Choose make")}
        options={MAKE_OPTIONS}
        onChange={pickMake}
      />
      <SelectField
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
        label={t("Engine")}
        value={variant}
        placeholder={t("Choose engine")}
        disabled={!year}
        options={variants.map((v, i) => ({ value: String(i), label: variantLabel(v.label, t) }))}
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
      {!wide && (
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

/** Collapsed helper that fills a calculator's consumption field from a chosen car. */
export function VehicleLookup({
  kind,
  onSelect,
}: {
  kind: "fuel" | "electric";
  onSelect: (vehicle: Vehicle) => void;
}) {
  const t = useT();
  const [unknown, setUnknown] = useState(false);
  return (
    <details className="group rounded-[var(--radius-control)] border border-control sm:col-span-2">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-medium text-ink [&::-webkit-details-marker]:hidden">
        {t("Don’t know your consumption? Find your car")}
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
      <div className="border-t border-line p-4">
        <VehiclePicker
          kind={kind}
          onSelect={(v) => {
            setUnknown(v !== null && v.consumption.combined === undefined);
            if (v) onSelect(v);
          }}
        />
        <p role="status" className="mt-3 text-sm text-ink empty:hidden">
          {unknown && t("We have no figure for this car. Enter the consumption below.")}
        </p>
      </div>
    </details>
  );
}
