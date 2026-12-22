import type { MsgKey } from "@/lib/i18n/translate";

export type CalculatorId =
  "fuel" | "trip" | "ownership" | "loan" | "maintenance" | "ev" | "customs";

export interface CalculatorMeta {
  id: CalculatorId;
  href: `/${string}`;
  name: MsgKey;
  /** Short product name for menus and the home page. */
  title: MsgKey;
  /** One word for the tabs at the top of the page. */
  tab: MsgKey;
  /** What it covers, in a few words. */
  tagline: MsgKey;
  /** The everyday question the calculator answers. */
  question: MsgKey;
  summary: MsgKey;
  related: CalculatorId[];
}

export const CALCULATORS: readonly CalculatorMeta[] = [
  {
    id: "fuel",
    href: "/fuel-cost-calculator",
    name: "Fuel Cost Calculator",
    title: "Fuel Calculator",
    tab: "Fuel",
    tagline: "Fuel consumption and cost",
    question: "How much fuel will I use, and what will it cost?",
    summary: "Fuel quantity and cost for any distance, in L/100 km, km/L or US MPG.",
    related: ["trip", "ev", "ownership"],
  },
  {
    id: "trip",
    href: "/trip-cost-calculator",
    name: "Trip Cost Calculator",
    title: "Trip Calculator",
    tab: "Trip",
    tagline: "Road trip expenses",
    question: "What will this road trip cost, and per person?",
    summary: "Fuel, tolls, parking and extras for a journey, split between travellers.",
    related: ["fuel", "ev", "maintenance"],
  },
  {
    id: "ownership",
    href: "/car-ownership-cost",
    name: "Car Ownership Cost Calculator",
    title: "Ownership Cost",
    tab: "Ownership",
    tagline: "Monthly and annual costs",
    question: "What does owning this car cost each month?",
    summary: "Monthly cash outflow and economic cost, including depreciation, kept separate.",
    related: ["loan", "maintenance", "fuel"],
  },
  {
    id: "loan",
    href: "/auto-loan-calculator",
    name: "Auto Loan Calculator",
    title: "Auto Loan",
    tab: "Loan",
    tagline: "Payment and interest",
    question: "What will my monthly car payment be?",
    summary: "Monthly payment, total interest and payoff with extra payments.",
    related: ["ownership", "maintenance", "ev"],
  },
  {
    id: "maintenance",
    href: "/car-maintenance-cost",
    name: "Car Maintenance Cost Calculator",
    title: "Maintenance",
    tab: "Maintenance",
    tagline: "Service budget",
    question: "How much should I set aside for servicing?",
    summary: "Annual and monthly budget from your own service costs and intervals.",
    related: ["ownership", "trip", "loan"],
  },
  {
    id: "ev",
    href: "/ev-charging-cost",
    name: "EV Charging Cost Calculator",
    title: "EV Calculator",
    tab: "Electric car",
    tagline: "Charging cost and savings",
    question: "What does it cost to charge my EV, and how does it compare to petrol?",
    summary: "Charging cost with losses, home/public split and a petrol comparison.",
    related: ["fuel", "trip", "ownership"],
  },
  {
    id: "customs",
    href: "/customs-calculator",
    name: "Car Customs Calculator (Azerbaijan)",
    title: "Customs Calculator",
    tab: "Customs",
    tagline: "Duty, excise and VAT in Azerbaijan",
    question: "What will I pay to import this car into Azerbaijan?",
    summary: "Import duty, excise, VAT and fees by engine size, age and fuel type, in manat.",
    related: ["ownership", "loan", "fuel"],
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
