import { LoanCalculator } from "@/components/calculators/LoanCalculator";
import { CalculatorPage, calculatorMetadata } from "@/components/layout/CalculatorPage";
import { type LangProps, pageLocale } from "@/lib/i18n/params";

export async function generateMetadata(props: LangProps) {
  return calculatorMetadata("loan", await pageLocale(props));
}

export default async function Page(props: LangProps) {
  return (
    <CalculatorPage id="loan" locale={await pageLocale(props)}>
      <LoanCalculator />
    </CalculatorPage>
  );
}
