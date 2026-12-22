import type { ReactNode } from "react";
import type { CalculatorId } from "@/lib/constants/calculators";
import { CalculatorTabs } from "./CalculatorTabs";

/** Continues the header's blue band: page title, then the calculators as tabs. */
export function PageBand({
  title,
  active,
}: {
  title: ReactNode;
  /** The tab that the white panel below belongs to. */
  active?: CalculatorId;
}) {
  return (
    <div className="band">
      <div className="mx-auto max-w-[1200px] px-4 pt-5 sm:px-6 sm:pt-7">
        <h1 className="text-[clamp(1.75rem,4vw,2.125rem)] leading-tight font-bold text-ink">
          {title}
        </h1>
        <CalculatorTabs active={active} />
      </div>
    </div>
  );
}
