import type { Locale } from "@/lib/i18n/config";
import { LANG_KEY } from "./keys";

/** Remembers the chosen language, used only when the site root is opened. */
export function rememberLanguage(locale: Locale): void {
  try {
    window.localStorage.setItem(LANG_KEY, locale);
  } catch {
    // Storage unavailable: the root falls back to the browser language.
  }
}
