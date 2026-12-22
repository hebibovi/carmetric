import type { Locale } from "./config";
import { az } from "./messages/az";
import { ru } from "./messages/ru";
import { createTranslate, type Dictionary, type Translate } from "./translate";

/** Import from server components only; client components use `useT()`. */
export function dictionaryFor(locale: Locale): Dictionary | null {
  if (locale === "az") return az;
  if (locale === "ru") return ru;
  return null;
}

export function getT(locale: Locale): Translate {
  return createTranslate(dictionaryFor(locale));
}
