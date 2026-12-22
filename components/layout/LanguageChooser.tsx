import Link from "next/link";
import type { ReactNode } from "react";
import { fontClass } from "@/lib/fonts";
import { LANGUAGE_NAMES, LOCALES, localePath } from "@/lib/i18n/config";
import { languageRedirectScript, THEME_BOOTSTRAP_SCRIPT } from "@/lib/storage/keys";

/**
 * Complete document for the pages that have no language: the site root and the 404 page.
 * The script forwards the visitor; the links work without JavaScript.
 */
export function LanguageChooser({
  forward,
  heading,
  children,
}: {
  /** Unprefixed routes that are forwarded to a language version. */
  forward: readonly string[];
  heading: string;
  children?: ReactNode;
}) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={fontClass}>
      {/* eslint-disable-next-line @next/next/no-head-element -- this is a root layout */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: languageRedirectScript(forward) }} />
      </head>
      <body className="min-h-dvh bg-bg text-ink">
        <main className="mx-auto flex min-h-dvh max-w-[36rem] flex-col justify-center px-4 py-12 sm:px-6">
          <h1 className="font-display text-[3rem] leading-none font-semibold">{heading}</h1>
          {children}
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {LOCALES.map((l) => (
              <li key={l}>
                <Link
                  href={localePath(l, "/")}
                  hrefLang={l}
                  lang={l}
                  className="flex min-h-14 items-center text-[1.2rem] font-medium hover:text-accent-text"
                >
                  {LANGUAGE_NAMES[l]}
                </Link>
              </li>
            ))}
          </ul>
        </main>
      </body>
    </html>
  );
}
