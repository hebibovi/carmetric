import { ChargingMap } from "@/components/calculators/ChargingMap";
import { EvCalculator } from "@/components/calculators/EvCalculator";
import { CalculatorPage, calculatorMetadata } from "@/components/layout/CalculatorPage";
import { type LangProps, pageLocale } from "@/lib/i18n/params";

export async function generateMetadata(props: LangProps) {
  return calculatorMetadata("ev", await pageLocale(props));
}

export default async function Page(props: LangProps) {
  return (
    <CalculatorPage id="ev" locale={await pageLocale(props)}>
      <EvCalculator />
      <ChargingMap />
    </CalculatorPage>
  );
}
