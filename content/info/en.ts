import { CUSTOMS_AZ } from "@/lib/constants/customs-az";
import { SITE } from "@/lib/constants/site";
import { KM_PER_MILE, LITRES_PER_US_GALLON, MPG_US_FACTOR } from "@/lib/conversions/units";
import { LANG_KEY, PREFS_KEY } from "@/lib/storage/keys";
import { CATALOG_YEARS } from "@/lib/vehicles/catalog";
import type { InfoContent, InfoId } from "./index";

export const en: Record<InfoId, InfoContent> = {
  about: {
    metaTitle: "About Roadsum",
    metaDescription:
      "Roadsum is a free set of car cost calculators that run in your browser with no account, no live-price guesses and transparent formulas.",
    title: "About Roadsum",
    lead: "Free calculators for what a car really costs.",
    body: `
- Fuel, loan, maintenance, EV charging, and Azerbaijan customs costs.
- No sign-up. The numbers you type stay in your browser.
- Every result shows its formula. See [how we calculate](/how-we-calculate).
- Results are estimates, not quotes or advice. See the [disclaimer](/disclaimer).

## Car pictures

Made from 3D models under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); colours and lighting changed. Roadsum is not connected with the car makers.

- [2013 BMW M5 (F10)](https://sketchfab.com/3d-models/2013-bmw-m5-f10-4dbe6c6a8b0846e2830c08a1946daa3d), DisneyCars
- [Mercedes E Class W212](https://sketchfab.com/3d-models/mercedes-e-class-w212-119c5e10733142b197aa53b86f6aeb04), Peter_D
- [Mercedes Benz S500 W222](https://sketchfab.com/3d-models/mercedes-benz-s500-w222-s-class-0059e0a0748643b2b49385fe848e6abe), qfep
- [2026 Mitsubishi Outlander ES](https://sketchfab.com/3d-models/2026-mitsubishi-outlander-es-6347047d7187409aa85df73559f5298e), twr422
- [Kia Sportage](https://sketchfab.com/3d-models/kia-sportage-98a84407998a4bc6b4dee912b289f15b), karaman.arman
- [Tesla 2018 Model 3](https://sketchfab.com/3d-models/tesla-2018-model-3-5ef9b845aaf44203b6d04e2c677e444f), Ameer Studio`,
  },
  "how-we-calculate": {
    metaTitle: "How We Calculate – Methodology",
    metaDescription:
      "The formulas, unit conversions and assumptions behind every Roadsum calculator, explained in plain English.",
    title: "How we calculate",
    lead: "The main formulas. Details and an example are under each calculator.",
    body: `
- [Fuel](/fuel-cost-calculator) = distance × consumption ÷ 100 × price.
- [Loan](/auto-loan-calculator): payment = P × r × (1 + r)^n^ ÷ ((1 + r)^n^ − 1), where P is the amount financed, r the monthly rate and n the months.
- [Maintenance](/car-maintenance-cost) per year = cost × 12 ÷ months between services, or cost × annual distance ÷ distance between services.
- [EV charging](/ev-charging-cost) = distance × efficiency ÷ 100 ÷ (1 − 10% loss) × price.
- [Customs costs](/customs-calculator) = duty + excise + 18% VAT + fees, at ${CUSTOMS_AZ.asOf} rates. The full cost adds the price, transport, other costs and loan interest.
- [Yearly cost](/yearly-car-cost) = fuel + service + insurance + 12 loan payments.

## Good to know

- Consumption by model is US EPA test data for cars sold in the USA, ${CATALOG_YEARS.from}–${CATALOG_YEARS.to}. For electric cars it already includes charging losses.
- Chinese makes and models not sold in the USA use the declared figure. Where none was found, you enter the consumption.
- Names and years of newer US models: FuelEconomy.gov via [@meterapp/vehicle-db](https://www.npmjs.com/package/@meterapp/vehicle-db) (CC BY 4.0).
- Units are kilometres and litres. US units can be chosen in the header; MPG then means US MPG: ${MPG_US_FACTOR} ÷ L/100 km. 1 mile = ${KM_PER_MILE} km, 1 US gallon = ${LITRES_PER_US_GALLON} L.
- Changing the currency changes only the symbol. Amounts are not converted.
- Only the displayed numbers are rounded.`,
  },
  privacy: {
    metaTitle: "Privacy",
    metaDescription:
      "Roadsum runs its calculations in your browser. No account, no input values sent to a server, and only display preferences stored locally.",
    title: "Privacy",
    lead: "The numbers you type never leave your device and are not saved.",
    body: `
- **Saved in your browser:** units, currency and language only, under \`${PREFS_KEY}\` and \`${LANG_KEY}\`.
- **We have no** accounts, cookies, advertising or tracking. Analytics are off. If that changes, this page will say so first.
- **The hosting provider sees** standard technical data such as your IP address, and which car make’s file you load. It does not see what you type.
- **The charging map** loads from PlugShare only once you press “Show the map”. PlugShare and the Google map it uses then see your IP address and may use cookies. They learn your position only if you allow it.
- **The Share button** sends a result only to the app you choose. The link in it holds your car and figures: whoever gets the link sees them, the hosting provider does not.

{{clearData}}`,
  },
  disclaimer: {
    metaTitle: "Disclaimer",
    metaDescription:
      "Roadsum results are estimates based on your inputs, not quotes or financial, lending, insurance or mechanical advice.",
    title: "Disclaimer",
    lead: "Roadsum gives estimates, not quotes.",
    body: `
- Real costs depend on driving style, traffic, prices on the day, lender terms and the condition of the car.
- Nothing here is financial, lending, tax, insurance or mechanical advice.
- Consumption figures, customs rates and suggested fuel prices are fixed numbers and can go out of date.
- We can’t guarantee the site is free of errors. Check important figures before you decide.`,
  },
  contact: {
    metaTitle: "Contact",
    metaDescription:
      "How to get in touch with Roadsum about a calculation, a bug or a feature idea.",
    title: "Contact",
    lead: "Found a mistake or have an idea? Write to us.",
    body: `
[${SITE.contactEmail}](mailto:${SITE.contactEmail})

For a calculation error, include the calculator, the units and the values you entered.`,
  },
};
