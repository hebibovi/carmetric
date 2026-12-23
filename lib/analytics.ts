/**
 * Analytics placeholder — disabled until configured.
 *
 * Events carry only the calculator type or the preference that changed. Calculator
 * input values (prices, distances, loan amounts, …) are never sent; the typed payloads
 * below make that structurally impossible.
 *
 * To enable, set NEXT_PUBLIC_ANALYTICS_ID and wire `send` to a privacy-friendly
 * provider, then update the privacy page to describe it.
 */
import type { CalculatorId } from "@/lib/constants/calculators";

type AnalyticsEvents = {
  calculator_opened: { calculator: CalculatorId };
  calculation_completed: { calculator: CalculatorId };
  result_copied: { calculator: CalculatorId };
  result_exported: { calculator: CalculatorId };
  unit_system_changed: { unitSystem: "metric" | "us" };
  related_calculator_clicked: { from: CalculatorId; to: CalculatorId };
};

export const ANALYTICS_ENABLED = Boolean(process.env.NEXT_PUBLIC_ANALYTICS_ID);

export function track<E extends keyof AnalyticsEvents>(
  event: E,
  payload: AnalyticsEvents[E],
): void {
  if (!ANALYTICS_ENABLED) return;
  // No provider is bundled in the MVP. Connect one here when configured.
  void event;
  void payload;
}
