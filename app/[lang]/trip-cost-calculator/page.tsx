import { TripCalculator } from "@/components/calculators/TripCalculator";
import { CalculatorPage, calculatorMetadata } from "@/components/layout/CalculatorPage";
import { type LangProps, pageLocale } from "@/lib/i18n/params";

export async function generateMetadata(props: LangProps) {
  return calculatorMetadata("trip", await pageLocale(props));
}

export default async function Page(props: LangProps) {
  return (
    <CalculatorPage id="trip" locale={await pageLocale(props)}>
      <TripCalculator />
    </CalculatorPage>
  );
}
