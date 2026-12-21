import { FuelCalculator } from "@/components/calculators/FuelCalculator";
import { CalculatorPage, calculatorMetadata } from "@/components/layout/CalculatorPage";
import { fuelContent } from "@/content/fuel";

export const metadata = calculatorMetadata(fuelContent);

export default function Page() {
  return (
    <CalculatorPage content={fuelContent}>
      <FuelCalculator />
    </CalculatorPage>
  );
}
