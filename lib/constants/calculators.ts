import type { MsgKey } from "@/lib/i18n/translate";

export type CalculatorId = "fuel" | "loan" | "maintenance" | "ev" | "customs" | "import";

export interface CalculatorMeta {
  id: CalculatorId;
  href: `/${string}`;
  name: MsgKey;
  /** Short product name for menus and the home page. */
  title: MsgKey;
  /** One word for the tabs at the top of the page. */
  tab: MsgKey;
}

export const CALCULATORS: readonly CalculatorMeta[] = [
  {
    id: "fuel",
    href: "/fuel-cost-calculator",
    name: "Fuel Cost Calculator",
    title: "Fuel Calculator",
    tab: "Fuel",
  },
  {
    id: "loan",
    href: "/auto-loan-calculator",
    name: "Auto Loan Calculator",
    title: "Auto Loan",
    tab: "Loan",
  },
  {
    id: "maintenance",
    href: "/car-maintenance-cost",
    name: "Car Maintenance Cost Calculator",
    title: "Maintenance",
    tab: "Maintenance",
  },
  {
    id: "ev",
    href: "/ev-charging-cost",
    name: "EV Charging Cost Calculator",
    title: "EV Calculator",
    tab: "Electric car",
  },
  {
    id: "customs",
    href: "/customs-calculator",
    name: "Car Customs Calculator (Azerbaijan)",
    title: "Customs Calculator",
    tab: "Customs",
  },
  {
    id: "import",
    href: "/car-import-cost",
    name: "Cost of a Car from Abroad (Azerbaijan)",
    title: "Car from abroad",
    tab: "From abroad",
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
