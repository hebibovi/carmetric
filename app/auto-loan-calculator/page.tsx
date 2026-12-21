import { LoanCalculator } from "@/components/calculators/LoanCalculator";
import { CalculatorPage, calculatorMetadata } from "@/components/layout/CalculatorPage";
import { loanContent } from "@/content/loan";

export const metadata = calculatorMetadata(loanContent);

export default function Page() {
  return (
    <CalculatorPage content={loanContent}>
      <LoanCalculator />
    </CalculatorPage>
  );
}
