"use client";

import Link from "next/link";
import { LANGUAGE_NAMES, LOCALES, localePath } from "@/lib/i18n/config";
import { useLang, useRoute, useT } from "@/lib/i18n/client";
import { rememberLanguage } from "@/lib/storage/language";

/** Links to the same page in each language. The choice is remembered for the site root. */
export function LanguageSwitcher() {
  const current = useLang();
  const route = useRoute();
  const t = useT();
  return (
    <ul className="flex items-center" aria-label={t("Language")}>
      {LOCALES.map((locale) => (
        <li key={locale}>
          <Link
            href={localePath(locale, route)}
            hrefLang={locale}
            lang={locale}
            title={LANGUAGE_NAMES[locale]}
            aria-label={`${locale.toUpperCase()}, ${LANGUAGE_NAMES[locale]}`}
            aria-current={locale === current ? "true" : undefined}
            onClick={() => rememberLanguage(locale)}
            className="inline-flex h-10 min-w-8 items-center justify-center rounded-md px-1 text-[0.95rem] font-medium text-muted hover:text-ink aria-[current=true]:text-accent-text aria-[current=true]:underline aria-[current=true]:decoration-2 aria-[current=true]:underline-offset-[6px]"
          >
            {locale.toUpperCase()}
          </Link>
        </li>
      ))}
    </ul>
  );
}
