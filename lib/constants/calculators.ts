import type { MsgKey } from "@/lib/i18n/translate";

export type CalculatorId = "fuel" | "loan" | "maintenance" | "ev" | "customs";

export interface CalculatorMeta {
  id: CalculatorId;
  href: `/${string}`;
  name: MsgKey;
  /** Short product name for menus and the home page. */
  title: MsgKey;
  /** One word for the tabs at the top of the page. */
  tab: MsgKey;
  summary: MsgKey;
}

export const CALCULATORS: readonly CalculatorMeta[] = [
  {
    id: "fuel",
    href: "/fuel-cost-calculator",
    name: "Fuel Cost Calculator",
    title: "Fuel Calculator",
    tab: "Fuel",
    summary: "Fuel quantity and cost for any distance, in L/100 km, km/L or US MPG.",
  },
  {
    id: "loan",
    href: "/auto-loan-calculator",
    name: "Auto Loan Calculator",
    title: "Auto Loan",
    tab: "Loan",
    summary: "Monthly payment, total interest and payoff with extra payments.",
  },
  {
    id: "maintenance",
    href: "/car-maintenance-cost",
    name: "Car Maintenance Cost Calculator",
    title: "Maintenance",
    tab: "Maintenance",
    summary: "Annual and monthly budget from your own service costs and intervals.",
  },
  {
    id: "ev",
    href: "/ev-charging-cost",
    name: "EV Charging Cost Calculator",
    title: "EV Calculator",
    tab: "Electric car",
    summary: "Charging cost with losses, home/public split and a petrol comparison.",
  },
  {
    id: "customs",
    href: "/customs-calculator",
    name: "Car Customs Calculator (Azerbaijan)",
    title: "Customs Calculator",
    tab: "Customs",
    summary: "Import duty, excise, VAT and fees by engine size, age and fuel type, in manat.",
  },
] as const;

export function getCalculator(id: CalculatorId): CalculatorMeta {
  const found = CALCULATORS.find((c) => c.id === id);
  if (!found) throw new Error(`Unknown calculator ${id}`);
  return found;
}

export const INFO_PAGES = [
  { href: "/about", label: "About" },
  { href: "/how-we-calculate", label: "How we calculate" },
  { href: "/privacy", label: "Privacy" },
  { href: "/disclaimer", label: "Disclaimer" },
  { href: "/contact", label: "Contact" },
] as const satisfies readonly { href: string; label: MsgKey }[];
