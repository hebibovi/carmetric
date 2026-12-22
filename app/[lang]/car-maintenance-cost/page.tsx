import { MaintenanceCalculator } from "@/components/calculators/MaintenanceCalculator";
import { CalculatorPage, calculatorMetadata } from "@/components/layout/CalculatorPage";
import { type LangProps, pageLocale } from "@/lib/i18n/params";

export async function generateMetadata(props: LangProps) {
  return calculatorMetadata("maintenance", await pageLocale(props));
}

export default async function Page(props: LangProps) {
  return (
    <CalculatorPage id="maintenance" locale={await pageLocale(props)}>
      <MaintenanceCalculator />
    </CalculatorPage>
  );
}
