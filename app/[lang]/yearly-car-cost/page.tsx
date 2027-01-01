import { YearlyCalculator } from "@/components/calculators/YearlyCalculator";
import { CalculatorPage, calculatorMetadata } from "@/components/layout/CalculatorPage";
import { type LangProps, pageLocale } from "@/lib/i18n/params";

export async function generateMetadata(props: LangProps) {
  return calculatorMetadata("yearly", await pageLocale(props));
}

export default async function Page(props: LangProps) {
  return (
    <CalculatorPage id="yearly" locale={await pageLocale(props)}>
      <YearlyCalculator />
    </CalculatorPage>
  );
}
