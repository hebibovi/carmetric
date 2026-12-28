import { ImportCalculator } from "@/components/calculators/ImportCalculator";
import { CalculatorPage, calculatorMetadata } from "@/components/layout/CalculatorPage";
import { type LangProps, pageLocale } from "@/lib/i18n/params";

export async function generateMetadata(props: LangProps) {
  return calculatorMetadata("import", await pageLocale(props));
}

export default async function Page(props: LangProps) {
  return (
    <CalculatorPage id="import" locale={await pageLocale(props)}>
      <ImportCalculator />
    </CalculatorPage>
  );
}
