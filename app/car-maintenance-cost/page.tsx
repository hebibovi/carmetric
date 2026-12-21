import { MaintenanceCalculator } from "@/components/calculators/MaintenanceCalculator";
import { CalculatorPage, calculatorMetadata } from "@/components/layout/CalculatorPage";
import { maintenanceContent } from "@/content/maintenance";

export const metadata = calculatorMetadata(maintenanceContent);

export default function Page() {
  return (
    <CalculatorPage content={maintenanceContent}>
      <MaintenanceCalculator />
    </CalculatorPage>
  );
}
