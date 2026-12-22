import { CustomsCalculator } from "@/components/calculators/CustomsCalculator";
import { CalculatorPage, calculatorMetadata } from "@/components/layout/CalculatorPage";
import { customsContent } from "@/content/customs";

export const metadata = calculatorMetadata(customsContent);

export default function Page() {
  return (
    <CalculatorPage content={customsContent}>
      <CustomsCalculator />
    </CalculatorPage>
  );
}
