import { FuelCalculator } from "@/components/calculators/FuelCalculator";
import { CalculatorPage, calculatorMetadata } from "@/components/layout/CalculatorPage";
import { type LangProps, pageLocale } from "@/lib/i18n/params";

export async function generateMetadata(props: LangProps) {
  return calculatorMetadata("fuel", await pageLocale(props));
}

export default async function Page(props: LangProps) {
  return (
    <CalculatorPage id="fuel" locale={await pageLocale(props)}>
      <FuelCalculator />
    </CalculatorPage>
  );
}
