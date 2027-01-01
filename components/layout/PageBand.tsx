import type { ReactNode } from "react";
import { CalculatorTabs } from "./CalculatorTabs";

/** Top of the text pages: the calculators as tabs, then the page title. */
export function PageBand({ title }: { title: ReactNode }) {
  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
      <CalculatorTabs />
      <h1 className="mt-6 text-[clamp(1.75rem,4vw,2.125rem)] leading-tight font-bold text-ink">
        {title}
      </h1>
    </div>
  );
}
