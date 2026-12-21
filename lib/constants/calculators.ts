export type CalculatorId = "fuel" | "trip" | "ownership" | "loan" | "maintenance" | "ev";

export interface CalculatorMeta {
  id: CalculatorId;
  href: `/${string}`;
  name: string;
  /** Short label for navigation. */
  navLabel: string;
  /** The everyday question the calculator answers. */
  question: string;
  summary: string;
  related: CalculatorId[];
}

export const CALCULATORS: readonly CalculatorMeta[] = [
  {
    id: "fuel",
    href: "/fuel-cost-calculator",
    name: "Fuel Cost Calculator",
    navLabel: "Fuel cost",
    question: "How much fuel will I use, and what will it cost?",
    summary: "Fuel quantity and cost for any distance, in L/100 km, km/L or US MPG.",
    related: ["trip", "ev", "ownership"],
  },
  {
    id: "trip",
    href: "/trip-cost-calculator",
    name: "Trip Cost Calculator",
    navLabel: "Trip cost",
    question: "What will this road trip cost, and per person?",
    summary: "Fuel, tolls, parking and extras for a journey, split between travellers.",
    related: ["fuel", "ev", "maintenance"],
  },
  {
    id: "ownership",
    href: "/car-ownership-cost",
    name: "Car Ownership Cost Calculator",
    navLabel: "Ownership cost",
    question: "What does owning this car cost each month?",
    summary: "Monthly cash outflow and economic cost, including depreciation, kept separate.",
    related: ["loan", "maintenance", "fuel"],
  },
  {
    id: "loan",
    href: "/auto-loan-calculator",
    name: "Auto Loan Calculator",
    navLabel: "Auto loan",
    question: "What will my monthly car payment be?",
    summary: "Monthly payment, total interest and payoff with extra payments.",
    related: ["ownership", "maintenance", "ev"],
  },
  {
    id: "maintenance",
    href: "/car-maintenance-cost",
    name: "Car Maintenance Cost Calculator",
    navLabel: "Maintenance",
    question: "How much should I set aside for servicing?",
    summary: "Annual and monthly budget from your own service costs and intervals.",
    related: ["ownership", "trip", "loan"],
  },
  {
    id: "ev",
    href: "/ev-charging-cost",
    name: "EV Charging Cost Calculator",
    navLabel: "EV charging",
    question: "What does it cost to charge my EV, and how does it compare to petrol?",
    summary: "Charging cost with losses, home/public split and a petrol comparison.",
    related: ["fuel", "trip", "ownership"],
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
] as const;
