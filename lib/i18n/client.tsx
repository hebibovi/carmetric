"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import { type Locale, localePath, stripLocale } from "./config";
import { createTranslate, type Dictionary, type Translate } from "./translate";

const I18nContext = createContext<{ locale: Locale; t: Translate }>({
  locale: "en",
  t: createTranslate(null),
});

/** The layout passes only the current language's dictionary, so others are not downloaded. */
export function I18nProvider({
  locale,
  dictionary,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary | null;
  children: ReactNode;
}) {
  const value = useMemo(() => ({ locale, t: createTranslate(dictionary) }), [locale, dictionary]);
  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useT(): Translate {
  return useContext(I18nContext).t;
}

export function useLang(): Locale {
  return useContext(I18nContext).locale;
}

/** Current route without the language prefix or trailing slash, e.g. "/about". */
export function useRoute(): string {
  return stripLocale(usePathname() ?? "/");
}

/** next/link that keeps the visitor in the current language. */
export function LocaleLink({ href, ...props }: ComponentProps<typeof Link> & { href: string }) {
  return <Link href={localePath(useLang(), href)} {...props} />;
}

const noopSubscribe = () => () => {};

function browserEnglish(): string {
  const locale = navigator.language;
  return /^en\b/i.test(locale) ? locale : "en-US";
}

/**
 * Locale for number formatting. It follows the page language; on English pages the
 * browser's English variant (en-GB, en-AU…) is used, with "en-US" while prerendering.
 */
export function useNumberLocale(): string {
  const lang = useLang();
  const english = useSyncExternalStore(noopSubscribe, browserEnglish, () => "en-US");
  return lang === "en" ? english : lang;
}
