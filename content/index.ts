import type { CalculatorId } from "@/lib/constants/calculators";
import type { Locale } from "@/lib/i18n/config";
import { azContent } from "./az";
import { customsContent } from "./en/customs";
import { evContent } from "./en/ev";
import { fuelContent } from "./en/fuel";
import { loanContent } from "./en/loan";
import { maintenanceContent } from "./en/maintenance";
import { yearlyContent } from "./en/yearly";
import { ruContent } from "./ru";
import type { CalculatorContent } from "./types";

const CONTENT: Record<Locale, Record<CalculatorId, CalculatorContent>> = {
  en: {
    fuel: fuelContent,
    loan: loanContent,
    maintenance: maintenanceContent,
    ev: evContent,
    customs: customsContent,
    yearly: yearlyContent,
  },
  az: azContent,
  ru: ruContent,
};

export function getContent(id: CalculatorId, locale: Locale): CalculatorContent {
  return CONTENT[locale][id];
}
