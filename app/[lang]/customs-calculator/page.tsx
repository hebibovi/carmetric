import { CustomsCalculator } from "@/components/calculators/CustomsCalculator";
import { CalculatorPage, calculatorMetadata } from "@/components/layout/CalculatorPage";
import { type LangProps, pageLocale } from "@/lib/i18n/params";

export async function generateMetadata(props: LangProps) {
  return calculatorMetadata("customs", await pageLocale(props));
}

export default async function Page(props: LangProps) {
  return (
    <CalculatorPage id="customs" locale={await pageLocale(props)}>
      <CustomsCalculator />
    </CalculatorPage>
  );
}
