import type { Locale } from "@/lib/i18n/config";
import { az } from "./az";
import { en } from "./en";
import { ru } from "./ru";

export type InfoId = "about" | "how-we-calculate" | "privacy" | "disclaimer" | "contact";

/** Copy in the small markdown dialect of lib/i18n/markdown.tsx. */
export interface InfoContent {
  metaTitle: string;
  metaDescription: string;
  title: string;
  lead: string;
  body: string;
}

const INFO: Record<Locale, Record<InfoId, InfoContent>> = { az, en, ru };

export function getInfo(id: InfoId, locale: Locale): InfoContent {
  return INFO[locale][id];
}
