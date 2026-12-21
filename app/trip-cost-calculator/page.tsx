import { TripCalculator } from "@/components/calculators/TripCalculator";
import { CalculatorPage, calculatorMetadata } from "@/components/layout/CalculatorPage";
import { tripContent } from "@/content/trip";

export const metadata = calculatorMetadata(tripContent);

export default function Page() {
  return (
    <CalculatorPage content={tripContent}>
      <TripCalculator />
    </CalculatorPage>
  );
}
