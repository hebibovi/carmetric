import type { ReactNode } from "react";
import type { CalculatorId } from "@/lib/constants/calculators";

export interface Faq {
  question: string;
  answer: ReactNode;
}

export interface WorkedExample {
  /** Plain description of the scenario. */
  scenario: ReactNode;
  /** Rows computed by the real calculation function at build time. */
  steps: { label: string; value: string }[];
  conclusion: ReactNode;
}

export interface CalculatorContent {
  id: CalculatorId;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: ReactNode;
  /** Plain-English formula explanation. */
  formula: ReactNode;
  /** Units and assumptions. */
  assumptions: ReactNode;
  example: WorkedExample;
  faqs: Faq[];
}
