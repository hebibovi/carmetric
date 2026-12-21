import { EvCalculator } from "@/components/calculators/EvCalculator";
import { CalculatorPage, calculatorMetadata } from "@/components/layout/CalculatorPage";
import { evContent } from "@/content/ev";

export const metadata = calculatorMetadata(evContent);

export default function Page() {
  return (
    <CalculatorPage content={evContent}>
      <EvCalculator />
    </CalculatorPage>
  );
}
