/**
 * Builds the vehicle consumption files from the US EPA "vehicles.csv" dataset
 * (public domain, https://www.fueleconomy.gov/feg/download.shtml).
 *
 *   node scripts/build-vehicles.mjs path/to/vehicles.csv
 *
 * Writes lib/vehicles/makes.json (bundled) and public/data/vehicles/<make>.json
 * (downloaded only when a visitor picks that make).
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const MIN_YEAR = 2000;
const MPG_FACTOR = 235.214583;
const KM_PER_MILE = 1.609344;
const OUT = "public/data/vehicles";
const FUEL = {
  "Regular Gasoline": "petrol",
  "Midgrade Gasoline": "premium",
  "Premium Gasoline": "premium",
  Diesel: "diesel",
  Electricity: "electric",
};

function* csvRows(text) {
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.replace(/\r$/, ""));
      yield row;
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) yield [...row, cell];
}

const num = (s) => (Number.isFinite(Number(s)) ? Number(s) : 0);
const round1 = (n) => Math.round(n * 10) / 10;
const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function describe(r, fuel) {
  const parts = [];
  if (fuel !== "electric") {
    if (num(r.displ) > 0) parts.push(`${num(r.displ).toFixed(1)} L`);
    if (num(r.cylinders) > 0) parts.push(`${num(r.cylinders)} cyl`);
    if (r.tCharger === "T" || r.tCharger === "TRUE") parts.push("turbo");
    if (fuel === "diesel") parts.push("diesel");
    if (r.atvType === "Hybrid") parts.push("hybrid");
    if (r.atvType === "Plug-in Hybrid") parts.push("plug-in hybrid");
  } else {
    parts.push("electric");
    if (/\d/.test(r.evMotor)) parts.push(r.evMotor);
  }
  if (fuel !== "electric") {
    if (/^Manual/.test(r.trany)) parts.push("manual");
    else if (/variable|AV/i.test(r.trany)) parts.push("CVT");
    else if (r.trany && r.trany !== "NA") parts.push("automatic");
  }
  if (/All-Wheel|4-Wheel|4WD/.test(r.drive)) parts.push("AWD");
  return parts.join(", ");
}

const file = process.argv[2];
if (!file) throw new Error("Usage: node scripts/build-vehicles.mjs vehicles.csv");
const rows = csvRows(readFileSync(file, "utf8"));
const header = rows.next().value;
const makes = new Map();
let maxYear = 0;

for (const cells of rows) {
  const r = Object.fromEntries(header.map((h, i) => [h, cells[i] ?? ""]));
  r.model = r.model.replace(/\s+/g, " ").trim();
  const year = num(r.year);
  const fuel = FUEL[r.fuelType1];
  if (year < MIN_YEAR || !fuel) continue;
  let figures;
  if (fuel === "electric") {
    // kWh/100 mi measured at the wall, so charging losses are already included.
    figures = [r.combE, r.cityE, r.highwayE].map((v) => round1(num(v) / KM_PER_MILE));
  } else {
    figures = [
      [r.comb08U, r.comb08],
      [r.city08U, r.city08],
      [r.highway08U, r.highway08],
    ].map(([exact, whole]) => {
      const mpg = num(exact) || num(whole);
      return mpg > 0 ? round1(MPG_FACTOR / mpg) : 0;
    });
  }
  if (figures.some((n) => n <= 0)) continue;
  maxYear = Math.max(maxYear, year);
  const plugIn = r.atvType === "Plug-in Hybrid";
  const models = makes.get(r.make) ?? makes.set(r.make, new Map()).get(r.make);
  const years = models.get(r.model) ?? models.set(r.model, new Map()).get(r.model);
  const variants = years.get(year) ?? years.set(year, new Map()).get(year);
  const label = describe(r, fuel);
  // Rows that read the same to a visitor are averaged.
  const key = `${label}|${fuel}`;
  const entry = variants.get(key) ?? { label, fuel, plugIn, all: [] };
  entry.all.push(figures);
  variants.set(key, entry);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const index = [];
for (const make of [...makes.keys()].sort((a, b) => a.localeCompare(b))) {
  const models = {};
  const sorted = [...makes.get(make)].sort(([a], [b]) =>
    a.localeCompare(b, "en", { numeric: true }),
  );
  for (const [model, years] of sorted) {
    models[model] = {};
    for (const [year, variants] of years) {
      models[model][year] = [...variants.values()].map(({ label, fuel, plugIn, all }) => {
        const mean = [0, 1, 2].map((i) => round1(all.reduce((s, f) => s + f[i], 0) / all.length));
        return plugIn ? [label, fuel, ...mean, 1] : [label, fuel, ...mean];
      });
    }
  }
  const slug = slugify(make);
  if (index.some((m) => m.slug === slug)) throw new Error(`Duplicate slug ${slug}`);
  writeFileSync(`${OUT}/${slug}.json`, JSON.stringify(models));
  index.push({ name: make, slug });
}
writeFileSync(
  "lib/vehicles/makes.json",
  JSON.stringify({ minYear: MIN_YEAR, maxYear, makes: index }, null, 2) + "\n",
);
console.log(`${index.length} makes, ${MIN_YEAR}–${maxYear}`);
