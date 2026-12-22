import { OwnershipCalculator } from "@/components/calculators/OwnershipCalculator";
import { CalculatorPage, calculatorMetadata } from "@/components/layout/CalculatorPage";
import { type LangProps, pageLocale } from "@/lib/i18n/params";

export async function generateMetadata(props: LangProps) {
  return calculatorMetadata("ownership", await pageLocale(props));
}

export default async function Page(props: LangProps) {
  return (
    <CalculatorPage id="ownership" locale={await pageLocale(props)}>
      <OwnershipCalculator />
    </CalculatorPage>
  );
}
