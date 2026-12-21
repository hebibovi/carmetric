import { OwnershipCalculator } from "@/components/calculators/OwnershipCalculator";
import { CalculatorPage, calculatorMetadata } from "@/components/layout/CalculatorPage";
import { ownershipContent } from "@/content/ownership";

export const metadata = calculatorMetadata(ownershipContent);

export default function Page() {
  return (
    <CalculatorPage content={ownershipContent}>
      <OwnershipCalculator />
    </CalculatorPage>
  );
}
