import { CUSTOMS_AZ } from "@/lib/constants/customs-az";
import { SITE } from "@/lib/constants/site";
import { KM_PER_MILE, LITRES_PER_US_GALLON, MPG_US_FACTOR } from "@/lib/conversions/units";
import { LANG_KEY, PREFS_KEY } from "@/lib/storage/keys";
import { CATALOG_YEARS } from "@/lib/vehicles/catalog";
import type { InfoContent, InfoId } from "./index";

export const en: Record<InfoId, InfoContent> = {
  about: {
    metaTitle: "About CarMetric",
    metaDescription:
      "CarMetric is a free set of car cost calculators that run in your browser with no account, no live-price guesses and transparent formulas.",
    title: "About CarMetric",
    lead: "Free, honest calculators for the real cost of driving and owning a car.",
    body: `
Most people know their car’s price but not what it costs to keep on the road. CarMetric exists to make that number easy to find: fuel for a trip, a road-trip budget, the monthly cost of ownership, loan repayments, a maintenance fund, the cost of charging an EV and customs charges in Azerbaijan.

## How CarMetric is different

- **No sign-up.** Open a calculator and start typing. There is no account and no personal data to give.
- **Transparent maths.** Every result can be expanded to show the formula with your numbers. The full method is on [How we calculate](/how-we-calculate).
- **Your prices, not ours.** We never show “current” fuel or electricity prices, because we can’t verify them for your street today.
- **Made for everywhere.** Azerbaijani, English and Russian; kilometres or miles, litres or US gallons, L/100 km, km/L or US MPG, and a currency of your choice.

## What CarMetric is not

The results are estimates based on what you enter. They are not quotes, and they are not financial, lending, insurance or mechanical advice. Read the [disclaimer](/disclaimer) for details.`,
  },
  "how-we-calculate": {
    metaTitle: "How We Calculate – Methodology",
    metaDescription:
      "The formulas, unit conversions and assumptions behind every CarMetric calculator, explained in plain English.",
    title: "How we calculate",
    lead: "Every CarMetric result comes from a short, published formula and the numbers you enter. Here is the full method, including the conventions that matter when you compare results.",
    body: `
## Shared rules

- Inputs are converted to base units before any maths: kilometres, litres, L/100 km for fuel consumption, kWh and kWh/100 km for EV efficiency.
- Calculations use full precision. Rounding happens only when a number is displayed, using the page language’s number format and your chosen currency’s usual decimals.
- Numbers must be typed with a dot for decimals and no thousands separators, e.g. \`1234.5\`. Ambiguous input such as \`1,234\` is rejected rather than guessed. On the Azerbaijani and Russian pages a comma is also accepted as the decimal separator.
- Empty optional fields mean “not included”, not zero, unless the field says it defaults to a value.
- Changing a unit converts what you typed (100 km becomes 62.1371 mi) so the result stays the same. A message confirms each conversion.

## Unit conversions

- 1 mile = ${KM_PER_MILE} km (international mile).
- 1 US gallon = ${LITRES_PER_US_GALLON} litres.
- MPG means US MPG: MPG = ${MPG_US_FACTOR} ÷ L/100 km, and L/100 km = ${MPG_US_FACTOR} ÷ MPG. Imperial (UK) MPG is not supported yet.
- km/L = 100 ÷ L/100 km.
- EV efficiency: kWh/100 km = 100 ÷ km/kWh = 100 ÷ (mi/kWh × ${KM_PER_MILE}) = kWh/100 mi ÷ ${KM_PER_MILE}.

## Currency

Choosing a currency only changes how amounts are formatted. CarMetric never converts between currencies and has no exchange rates: if you select EUR, every price you type is read as euros.

## Consumption by car model

Figures come from the US Environmental Protection Agency’s public fuel economy data for cars sold in the USA from ${CATALOG_YEARS.from} to ${CATALOG_YEARS.to}, converted from MPG to L/100 km. Versions with the same engine, gearbox and drive are averaged. Electric cars use kWh measured at the wall, so charging losses are already included; set the loss to 0% if you use that figure in the EV calculator. Exhaust CO₂ is 8.887 kg per US gallon of petrol and 10.18 kg per US gallon of diesel.

## Fuel cost

Fuel used = distance (km) × consumption (L/100 km) ÷ 100. Fuel cost = fuel used × price per litre (a per-gallon price is divided by ${LITRES_PER_US_GALLON}). Cost per 100 km = consumption × price per litre.

## Trip cost

Trip distance is the entered distance, doubled for a return journey. Fuel cost follows the fuel formula. Tolls, parking and other costs are added as trip totals — they are never doubled. The total is divided by the number of travellers for the per-person figure.

## Car ownership cost

Recurring costs are annualised (monthly amounts × 12). Two separate views are shown and never combined:

- **Cash outflow**: fuel, insurance, tax, maintenance, parking, other costs, loan payments, and one-time fees spread over the ownership period.
- **Economic cost**: the same running costs and spread fees, plus depreciation = (purchase price − resale value) ÷ (years × 12) per month. Loan payments are excluded because they repay the purchase price that depreciation already covers.

## Auto loan

Amount financed = price + financed fees − down payment − trade-in. With monthly rate r = APR ÷ 100 ÷ 12 and n months, payment = P × r × (1 + r)^n^ ÷ ((1 + r)^n^ − 1); at 0% APR, payment = P ÷ n. Total interest = payment × n − P. Extra payments are simulated month by month (capped at the original term) until the balance reaches zero.

## Maintenance budget

Each item uses one basis. Time-based: cost × 12 ÷ months between services. Distance-based: cost × annual distance ÷ distance between services. Annual amounts are used as entered. Distance-based items without an annual distance are listed as not included instead of being guessed.

## EV charging

Battery energy = distance × efficiency ÷ 100. Grid energy = battery energy ÷ (1 − loss %). Cost = grid energy × price, or with a split: grid energy × home share × home price + grid energy × public share × public price. The optional petrol comparison uses the fuel formula with your own figures.

## Azerbaijan customs

Duty is charged per cm³ of engine capacity in US dollars, excise per cm³ in manat, and VAT at 18% on customs value, duty, excise, clearance fee and certificate. Electronic service and utilisation fees are added. The [calculator page](/customs-calculator) lists every rate. They are ${CUSTOMS_AZ.asOf} rates, and the State Customs Committee has the final word.

## What we don’t do

- No live fuel or electricity prices or exchange rates.
- No manufacturer service schedules or mechanical diagnosis.
- No financial, lending, tax or insurance advice.

## Calculators

{{calculators}}`,
  },
  privacy: {
    metaTitle: "Privacy",
    metaDescription:
      "CarMetric runs its calculations in your browser. No account, no input values sent to a server, and only display preferences stored locally.",
    title: "Privacy",
    lead: "The short version: the numbers you type never leave your device.",
    body: `
## What happens to your inputs

Every calculation runs in your browser with JavaScript. Distances, prices, loan amounts and every other value you enter are not sent to CarMetric or anyone else, and they are not saved — reload the page and they are gone.

When you choose a car make, your browser downloads that make’s consumption file from this site. The host can therefore see which make’s file was requested, but not the model, the year or anything you type.

## What is stored in your browser

CarMetric saves display preferences in your browser’s local storage, under the keys \`${PREFS_KEY}\` and \`${LANG_KEY}\`:

- theme (dark or light),
- unit system (metric or US),
- currency code (for example EUR),
- the language you picked (for example az).

This data stays on your device and is not used to identify you. Your browser’s language is read locally to choose a site language and suggest a currency and unit system; CarMetric never uses your IP address or location to do this.

{{clearData}}

## Accounts, cookies and tracking

- There are no accounts, logins or forms that collect personal data.
- CarMetric sets no cookies of its own and includes no advertising or tracking scripts.
- Analytics are currently disabled. If they are enabled in future, they will record only which calculator was used — never the values you enter — and this page will be updated to name the provider first.

## Hosting

Like any website, the hosting provider receives standard technical request data (such as IP address and browser type) when pages are delivered. This is handled by the host under its own privacy policy and does not include anything you type into the calculators.`,
  },
  disclaimer: {
    metaTitle: "Disclaimer",
    metaDescription:
      "CarMetric results are estimates based on your inputs, not quotes or financial, lending, insurance or mechanical advice.",
    title: "Disclaimer",
    lead: "CarMetric gives estimates. Please treat them as a starting point.",
    body: `
## Estimates, not quotes

Every result is calculated from the values you enter and the formulas described on the [methodology page](/how-we-calculate). Real costs depend on factors CarMetric cannot see, including driving style, traffic, weather, prices on the day, lender terms and the condition of your vehicle.

## No professional advice

Nothing on CarMetric is financial, lending, tax, insurance or mechanical advice. Loan results are illustrative and assume a fixed APR and equal monthly payments; your lender’s figures may differ. Maintenance budgets are planning estimates, not a service schedule — follow your manufacturer’s guidance and a qualified mechanic.

## No live data

CarMetric does not provide live fuel or electricity prices, exchange rates or insurance quotes. Consumption by car model comes from US EPA tests, and customs rates and suggested Azerbaijani fuel prices are fixed figures that can go out of date. Example values on the site are illustrative only and are clearly labelled. Choosing a currency changes formatting only; no currency conversion takes place.

## Accuracy

We test the formulas carefully, but we can’t guarantee the site is free of errors. Check important figures independently before making decisions based on them.`,
  },
  contact: {
    metaTitle: "Contact",
    metaDescription:
      "How to get in touch with CarMetric about a calculation, a bug or a feature idea.",
    title: "Contact",
    lead: "Spotted a wrong number, a bug or a missing feature? We’d like to hear about it.",
    body: `
Email [${SITE.contactEmail}](mailto:${SITE.contactEmail}).

If you’re reporting a calculation issue, include the calculator, the units you selected and the values you entered — CarMetric doesn’t store them, so we can’t look them up.`,
  },
};
