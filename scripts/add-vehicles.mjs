/**
 * Adds the models that the US dataset lacks to the files written by build-vehicles.mjs.
 * Safe to run again after editing scripts/data/.
 *
 *   node scripts/add-vehicles.mjs
 *
 * An added car has a consumption of 0 when none is known; the site asks the visitor for it.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { DECLARED, OTHER_MODELS } from "./data/other-models.mjs";

const OUT = "public/data/vehicles";
const INDEX = "lib/vehicles/makes.json";
/** Year key for models listed without model years, or for years the US dataset does not have. */
const ALL_YEARS = "all";
const KINDS = {
  p: ["petrol", "petrol"],
  d: ["diesel", "diesel"],
  h: ["hybrid", "petrol"],
  x: ["plug-in hybrid", "petrol", 1],
  e: ["electric", "electric"],
};
const unknown = (kind) => {
  const [label, fuel, plugIn = 0] = KINDS[kind];
  return [label, fuel, 0, 0, 0, plugIn, 1];
};

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const index = readJson(INDEX);
const files = new Map();
function make(name) {
  let entry = index.makes.find((m) => m.name.toLowerCase() === name.toLowerCase());
  if (!entry) {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (index.makes.some((m) => m.slug === slug)) throw new Error(`Duplicate slug ${slug}`);
    entry = { name, slug };
    index.makes.push(entry);
  }
  if (!files.has(entry.slug)) {
    const path = `${OUT}/${entry.slug}.json`;
    const catalog = existsSync(path) ? readJson(path) : {};
    // Drop what an earlier run added.
    for (const [model, years] of Object.entries(catalog)) {
      for (const [year, variants] of Object.entries(years)) {
        years[year] = variants.filter((v) => !v[6]);
        if (!years[year].length) delete years[year];
      }
      if (!Object.keys(years).length) delete catalog[model];
    }
    files.set(entry.slug, catalog);
  }
  return files.get(entry.slug);
}

for (const [name, models] of Object.entries(readJson("scripts/data/newer-us-models.json").makes)) {
  const catalog = make(name);
  for (const [model, years] of Object.entries(models)) {
    const known = (catalog[model] ??= {});
    // The names say nothing reliable about the engine, so the visitor picks it.
    for (const year of years) known[year] ??= ["p", "h", "d", "e"].map(unknown);
  }
}

for (const [name, list] of Object.entries(OTHER_MODELS)) {
  const catalog = make(name);
  for (const item of list.split("|")) {
    const at = item.lastIndexOf(":");
    const model = item.slice(0, at);
    const kinds = item.slice(at + 1).split(" ");
    // The US dataset may have some years of the model, under another capitalisation.
    const key = Object.keys(catalog).find((k) => k.toLowerCase() === model.toLowerCase()) ?? model;
    const declared = DECLARED[name]?.[model] ?? [];
    const added = (catalog[key] ??= {});
    if (added[ALL_YEARS]) throw new Error(`${name} ${model} is listed twice`);
    added[ALL_YEARS] = [
      ...declared.map(([label, kind, combined, city, highway]) => {
        const [, fuel, plugIn = 0] = KINDS[kind];
        return [label, fuel, combined, city, highway, plugIn, 1];
      }),
      ...kinds.filter((kind) => !declared.some((d) => d[1] === kind)).map(unknown),
    ];
  }
}
for (const [name, models] of Object.entries(DECLARED)) {
  for (const model of Object.keys(models)) {
    if (!new RegExp(`(^|\\|)${model}:`).test(OTHER_MODELS[name] ?? ""))
      throw new Error(`${name} ${model} has figures but is not in the list`);
  }
}

const byName = (a, b) => a.localeCompare(b, "en", { numeric: true });
for (const [slug, catalog] of files) {
  const sorted = Object.fromEntries(Object.entries(catalog).sort(([a], [b]) => byName(a, b)));
  writeFileSync(`${OUT}/${slug}.json`, JSON.stringify(sorted));
}
index.makes.sort((a, b) => byName(a.name, b.name));
writeFileSync(INDEX, JSON.stringify(index, null, 2) + "\n");
console.log(`${index.makes.length} makes, ${files.size} files changed`);
