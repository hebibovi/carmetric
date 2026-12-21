# CarMetric

**Know what your car really costs.** Six free, no-login car cost calculators that run entirely
in the browser:

| Route                   | Calculator                                                                    |
| ----------------------- | ----------------------------------------------------------------------------- |
| `/fuel-cost-calculator` | Fuel used and fuel cost for a distance                                        |
| `/trip-cost-calculator` | Fuel + tolls + parking + extras, per person and per km/mi                     |
| `/car-ownership-cost`   | Monthly cash outflow and economic cost (depreciation) kept separate           |
| `/auto-loan-calculator` | Monthly payment, total interest, amortization, payoff with extra payments     |
| `/car-maintenance-cost` | Monthly/annual budget from time- or distance-based service items              |
| `/ev-charging-cost`     | Charging cost with losses, home/public split, session cost, petrol comparison |

Plus `/`, `/how-we-calculate`, `/about`, `/privacy`, `/disclaimer`, `/contact`, `/sitemap.xml`
and `/robots.txt`.

No backend, no accounts, no paid APIs, no live prices. Only theme, unit system and currency are
stored, in `localStorage` (`carmetric:prefs`), with a “Clear saved data” action on `/privacy`.

## Requirements

- Node.js 20.9+ (developed on Node 22 LTS)
- npm

## Setup and scripts

```bash
npm install
npm run dev          # http://localhost:3000
```

| Script              | What it does                                                 |
| ------------------- | ------------------------------------------------------------ |
| `npm run dev`       | Development server                                           |
| `npm run build`     | Production build (all routes are statically prerendered)     |
| `npm start`         | Serve the production build                                   |
| `npm run lint`      | ESLint (Next.js core-web-vitals + TypeScript rules)          |
| `npm run typecheck` | `tsc --noEmit` in strict mode                                |
| `npm test`          | Vitest unit + component tests                                |
| `npm run test:e2e`  | Playwright E2E + axe accessibility tests (run `build` first) |
| `npm run format`    | Prettier write (`format:check` to verify only)               |

First-time Playwright setup on a new machine: `npx playwright install chromium`.

## Architecture

```text
app/                    Routes (Server Components), metadata, sitemap, robots, OG image
components/
  calculators/          One client component per calculator + shared form hook and shell
  forms/                NumberField, SelectField, SegmentedUnitControl, CheckboxField, errors
  results/              ResultSummaryCard, BreakdownList, FormulaDisclosure, Copy/Print, …
  layout/               Header, mobile nav, footer, calculator page template, info pages
content/                Per-calculator copy, FAQs and worked examples (computed by the engine)
lib/
  calculations/         Pure, typed calculation modules: fuel, trip, ownership, loan, maintenance, ev
  conversions/units.ts  All unit conversions (km/mi, L/gal, L/100 km ⇄ km/L ⇄ US MPG, EV efficiency)
  validation/           Strict number parser + shared Validator producing typed field errors
  formatting/           Intl.NumberFormat-based currency/number formatting
  storage/              Preferences store (useSyncExternalStore + localStorage) and theme script
  constants/            Calculator registry, currencies, site config
  analytics.ts          Disabled analytics placeholder (typed events, never input values)
tests/
  unit/                 Conversions, parsing/validation/formatting, all six calculation modules
  components/           React Testing Library tests for calculators, theme toggle, mobile menu
  e2e/                  Playwright journeys, SEO checks, link check, mobile overflow, axe scans
```

Key rules the code follows:

- **Calculation modules are pure functions** returning `CalcOutcome<Result, Field>`: either a
  result plus warnings or field-specific errors. No UI imports, no formulas in components.
- **Base units internally** (km, litres, L/100 km, kWh, kWh/100 km); rounding only at display.
- **Strict parsing:** inputs accept `1234.5` style numbers only; `1,234`, `12km`, `1e5` and
  `Infinity` are rejected with a clear message. Empty optional fields are `undefined`, not 0.
- **Unit switches convert** the values already typed (100 km → 62.1371 mi) and announce it; the
  global unit-system preference does the same across calculators.
- **Currency is formatting only.** There is no exchange-rate conversion.
- **Ownership:** cash-flow view (running + loan payments + spread fees) and economic view (running
  - spread fees + depreciation, no loan payments) are never summed.
- Worked examples on each page are produced by running the real calculation functions at build
  time, so page copy can’t drift from the engine.

## Specification decisions

Where the spec left room, these defaults were chosen:

- **Trip distance:** a “Return journey” checkbox doubles the entered one-way distance; unticked,
  the distance is used as entered. Tolls/parking/other are always trip totals and never doubled.
- **Ownership period** is required only when purchase price, resale value or one-time fees are
  entered. Loan interest is not split out of payments (unknown); users can add an interest
  estimate under “Other costs”.
- **Loan:** down payment may not exceed price + financed fees; trade-in that pushes the amount
  financed below zero is an error. Term is an integer from 1 to 600 months; > 96 warns.
- **Maintenance:** each item uses exactly one basis (time, distance, or annual amount).
  Distance-based items without an annual distance are listed as “not included”.
- **EV:** empty charging loss means 0% (labelled on the field); 30%+ warns; 100%+ is rejected.
- **Examples** are loaded by a “Load example” button (one set per unit system), clearly labelled
  illustrative. Forms never start with pre-filled prices.
- **Unit defaults** come from the browser locale (US/LR/MM → miles and US gallons). Currency is
  suggested from the locale region. No IP lookup or geolocation.
- **No FAQ structured data** (no longer eligible for most sites); visible FAQs plus
  `BreadcrumbList` and `WebSite` JSON-LD only.
- Validation is a small in-house module instead of Zod; breakdown bars are CSS, not a chart
  library.

## Known limitations

- Imperial (UK) MPG is not supported (documented in the UI and FAQs).
- English only; copy is kept in `content/` to ease future translation.
- Calculator inputs are not persisted between visits (by design, for privacy).
- `SITE.contactEmail` in `lib/constants/site.ts` is a placeholder — set a real address before
  launch.
- Analytics are a typed no-op until a provider is wired into `lib/analytics.ts`.
- No Content Security Policy is set yet; add one only after testing it against Next.js and the
  hosting setup.

## Deploying to Vercel

1. Push this repository to GitHub, GitLab or Bitbucket.
2. In Vercel, **Add New → Project** and import the repository.
3. Framework preset: **Next.js** (auto-detected). Keep the default build command
   (`npm run build`) and output settings.
4. Environment variables: none required. Optionally set `NEXT_PUBLIC_SITE_URL` (e.g.
   `https://carmetric.example`) so canonical URLs, the sitemap and Open Graph tags use your
   domain. Without it, Vercel’s `VERCEL_PROJECT_PRODUCTION_URL` is used automatically.
5. Deploy, then add your production domain under **Settings → Domains**. HTTPS certificates are
   issued automatically.
6. Redirect the non-canonical host (e.g. `www` → apex) in the Domains settings and confirm
   `https://<domain>/robots.txt` and `/sitemap.xml` show the right domain.
7. Submit `https://<domain>/sitemap.xml` in Google Search Console and monitor Core Web Vitals
   and indexing.

## Quality gates

Before deploying, all of these should pass:

```bash
npm run lint && npm run typecheck && npm test && npm run build && npm run test:e2e
```
