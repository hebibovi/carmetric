# CarMetric

**Know what your car really costs.** Pick a car and a distance to see
its fuel use, plus six free, no-login car cost calculators that run entirely in the browser:

| Route                   | Calculator                                                       |
| ----------------------- | ---------------------------------------------------------------- |
| `/fuel-cost-calculator` | Fuel used and fuel cost for a distance                           |
| `/auto-loan-calculator` | Monthly payment, total interest and yearly schedule              |
| `/car-maintenance-cost` | Monthly/annual budget from time- or distance-based service items |
| `/ev-charging-cost`     | Charging cost with losses, petrol comparison                     |
| `/customs-calculator`   | Duty, excise, VAT and fees for importing a car into Azerbaijan   |
| `/car-import-cost`      | Full cost of a car from abroad: price, customs, loan             |

Every page exists in Azerbaijani, English and Russian under `/az/`, `/en/` and `/ru/`. The root `/`
sends visitors to the language they picked before or to their browser’s language (English if it is
neither). Addresses without a language are forwarded the same way by the 404 page.

Plus the home page, `/how-we-calculate`, `/about`, `/privacy`, `/disclaimer`, `/contact`, `/sitemap.xml`
and `/robots.txt`.

No backend, no accounts, no paid APIs, no live prices. Only unit system, currency and
language are stored, in `localStorage` (`carmetric:prefs`, `carmetric:lang`), with a “Clear saved data” action on `/privacy`.

## Requirements

- Node.js 20.9+ (developed on Node 22 LTS)
- npm

## Setup and scripts

```bash
npm install
npm run dev          # http://localhost:3000
```

| Script                | What it does                                                  |
| --------------------- | ------------------------------------------------------------- |
| `npm run dev`         | Development server                                            |
| `npm run build`       | Static export to `out/` (plain HTML/CSS/JS, no server)        |
| `npm start`           | Serve the static export in `out/` locally                     |
| `npm run build:pages` | Build for `https://hebibovi.github.io/carmetric/` (base path) |
| `npm run lint`        | ESLint (Next.js core-web-vitals + TypeScript rules)           |
| `npm run typecheck`   | `tsc --noEmit` in strict mode                                 |
| `npm test`            | Vitest unit + component tests                                 |
| `npm run test:e2e`    | Playwright E2E + axe accessibility tests (run `build` first)  |
| `npm run format`      | Prettier write (`format:check` to verify only)                |

First-time Playwright setup on a new machine: `npx playwright install chromium`.

## Architecture

```text
app/[lang]/             Routes (Server Components), metadata, sitemap, robots, OG image
components/
  calculators/          One client component per calculator + shared form hook and shell
  forms/                NumberField, SelectField, SegmentedUnitControl, CheckboxField, errors
  results/              ResultSummaryCard, BreakdownList, FormulaDisclosure, Copy/Print, …
  layout/               Header, mobile nav, footer, calculator page template, info pages
content/                Per-calculator copy, FAQs and worked examples (computed by the engine)
lib/
  i18n/                 Languages, messages, translation helpers
  calculations/         Pure, typed calculation modules: fuel, vehicle, loan, maintenance, ev
  conversions/units.ts  All unit conversions (km/mi, L/gal, L/100 km ⇄ km/L ⇄ US MPG, EV efficiency)
  validation/           Strict number parser + shared Validator producing typed field errors
  formatting/           Intl.NumberFormat-based currency/number formatting
  storage/              Preferences store (useSyncExternalStore + localStorage)
  export/               Excel (.xlsx) writer for results, no dependency
  constants/            Calculator registry, currencies, site config
  analytics.ts          Disabled analytics placeholder (typed events, never input values)
tests/
  unit/                 Conversions, parsing/validation/formatting, all calculation modules
  components/           React Testing Library tests for calculators, mobile menu
  e2e/                  Playwright journeys, SEO checks, link check, mobile overflow, axe scans
```

Key rules the code follows:

- **Calculation modules are pure functions** returning `CalcOutcome<Result, Field>`: either a
  result plus warnings or field-specific errors. No UI imports, no formulas in components.
- **Base units internally** (km, litres, L/100 km, kWh, kWh/100 km); rounding only at display.
- **Strict parsing:** inputs accept `1234.5` style numbers only (also `1234,5` on the Azerbaijani
  and Russian pages); `1,234`, `12km`, `1e5` and
  `Infinity` are rejected with a clear message. Empty optional fields are `undefined`, not 0.
- **Unit switches convert** the values already typed (100 km → 62.1371 mi) and announce it; the
  global unit-system preference does the same across calculators.
- **Currency is formatting only.** There is no exchange-rate conversion.
- Worked examples on each page are produced by running the real calculation functions at build
  time, so page copy can’t drift from the engine.

## Translations

- **Interface text:** `t("English text")`. The English text is the key; translations are in
  `lib/i18n/messages/az.ts` and `ru.ts`. A key missing from one of them is a type error.
- **Calculator copy:** `content/en/*.tsx`, `content/az.ts`, `content/ru.ts`. Examples use the
  same computed numbers in every language.
- **Info pages:** `content/info/{en,az,ru}.ts`.
- Only the current page’s language is sent to the browser.
- To add a language: extend `LOCALES` in `lib/i18n/config.ts` and follow the type errors.

## Specification decisions

Where the spec left room, these defaults were chosen:

- **Few fields:** a form asks only for what changes the result and people know. The rest is a
  documented constant (10% charging loss, ₼1.70 per dollar) or left out (loan fees, extra payments,
  home/public price split, VAT exemption).
- **Loan:** down payment may not exceed the price. Term is an integer from 1 to 600 months; > 96 warns.
- **Maintenance:** each item has one fixed basis (time, distance, or annual amount).
  Distance-based items without an annual distance are listed as “not included”.
- **EV:** the 10% loss is added to a typed consumption, not to test data, which already include it.
- **Customs:** hybrids pay the same as an ordinary car with that engine, so they share its option.
- **Examples** are loaded by a “Load example” button (one set per unit system), clearly labelled
  illustrative. Forms never start with pre-filled prices; AZN fuel prices are offered as
  suggestions.
- **Unit defaults** come from the browser locale (US/LR/MM → miles and US gallons). Currency is
  suggested from the locale region. No IP lookup or geolocation.
- **No FAQ structured data** (no longer eligible for most sites); visible FAQs plus
  `BreadcrumbList` and `WebSite` JSON-LD only.
- Validation is a small in-house module instead of Zod; breakdown bars are CSS, not a chart
  library.

## Data that needs updating

- **Car consumption** (`public/data/vehicles`, `lib/vehicles/makes.json`): US EPA fuel economy data, currently 2000–2020. Download the newest `vehicles.csv` from <https://www.fueleconomy.gov/feg/download.shtml> and run `node scripts/build-vehicles.mjs vehicles.csv`, then `node scripts/add-vehicles.mjs`.
- **Other models** (`scripts/data/`): `other-models.mjs` is a hand-written list of Chinese, European and other makes, with the few declared figures that were found and their sources. `newer-us-models.json` has US model names and years from 2021 on (FuelEconomy.gov, via [@meterapp/vehicle-db](https://www.npmjs.com/package/@meterapp/vehicle-db), CC BY 4.0); `engines.mjs` says which engines those cars have. Cars without a figure ask the visitor for the consumption. Run `node scripts/add-vehicles.mjs` after an edit.
- **Azerbaijan customs rates**: `lib/constants/customs-az.ts` (sources are listed in the file).
- **Azerbaijan fuel prices**: `lib/constants/fuel-prices.ts`.

## Car pictures

`assets/cars/` holds pictures rendered from 3D models under CC BY 4.0. The authors must stay
credited: the list is on the About page in every language (`content/info/`). A model with a
non-commercial licence must not be added, since the site may carry ads. `components/scene/`
shows the pictures, and `lib/scene.ts` passes the result from a calculator to its picture.

## Known limitations

- Imperial (UK) MPG is not supported (documented in the UI and FAQs).
- Car consumption data covers US-market cars only.
- Calculator inputs are not persisted between visits (by design, for privacy).
- `SITE.contactEmail` in `lib/constants/site.ts` is a placeholder — set a real address before
  launch.
- Analytics are a typed no-op until a provider is wired into `lib/analytics.ts`.
- No Content Security Policy is set yet; add one only after testing it against Next.js and the
  hosting setup.

## Deploying to GitHub Pages

The site is a static export (`output: "export"` in `next.config.ts`), so it needs no server.
`.github/workflows/deploy.yml` runs lint, typecheck and unit tests, builds the site and
publishes `out/` to GitHub Pages on every push to `main`.

One-time setup in the GitHub repository:

1. Pages on a **private** repository needs a paid GitHub plan; on a free plan make the
   repository public (**Settings → General → Danger Zone → Change visibility**).
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
3. Push to `main` (or run the workflow from the **Actions** tab). The site appears at
   `https://hebibovi.github.io/carmetric/`.

The workflow reads the base path and site URL from the Pages configuration, so canonical URLs,
the sitemap and asset paths are correct automatically. To use a custom domain, add it under
**Settings → Pages → Custom domain**; the next deploy drops the `/carmetric` base path.

Notes for GitHub Pages:

- `trailingSlash: true` makes every page `route/index.html`, so `/about` redirects to `/about/`.
- On a `github.io` project site, `robots.txt` lives at `/carmetric/robots.txt`, which search
  engines don’t read (they only read the domain root). Submit
  `https://hebibovi.github.io/carmetric/sitemap.xml` in Google Search Console instead, or use a
  custom domain.
- Local build matching production: `npm run build:pages`, then serve `out/` under a
  `/carmetric/` path.

### Alternative: Vercel

Import the repository in Vercel (framework preset Next.js) — it serves the static export as is.
Set `NEXT_PUBLIC_SITE_URL` to your domain; leave `NEXT_PUBLIC_BASE_PATH` unset.

## Quality gates

Before deploying, all of these should pass:

```bash
npm run lint && npm run typecheck && npm test && npm run build && npm run test:e2e
```

E2E tests serve `out/` at the site root, so run them after a plain `npm run build`
(not `build:pages`).
