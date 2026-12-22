import type { Viewport } from "next";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { fontClass } from "@/lib/fonts";
import { I18nProvider } from "@/lib/i18n/client";
import { LOCALES } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/dictionaries";
import { type LangProps, pageLocale } from "@/lib/i18n/params";
import { THEME_BOOTSTRAP_SCRIPT } from "@/lib/storage/keys";
import "../globals.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0b0d0c" },
    { media: "(prefers-color-scheme: light)", color: "#f6f5ef" },
  ],
  colorScheme: "dark light",
};

export default async function RootLayout({
  children,
  params,
}: LangProps & { children: ReactNode }) {
  const locale = await pageLocale({ params });
  return (
    <html lang={locale} data-theme="dark" suppressHydrationWarning className={fontClass}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-bg text-ink">
        <I18nProvider locale={locale} dictionary={dictionaryFor(locale)}>
          <SiteHeader />
          <main id="main" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <SiteFooter />
        </I18nProvider>
      </body>
    </html>
  );
}
