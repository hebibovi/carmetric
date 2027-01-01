import type { Viewport } from "next";
import type { ReactNode } from "react";
import { EarlyInput } from "@/components/layout/EarlyInput";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { EARLY_INPUT_SCRIPT } from "@/lib/earlyInput";
import { fontClass } from "@/lib/fonts";
import { I18nProvider } from "@/lib/i18n/client";
import { LOCALES } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/dictionaries";
import { type LangProps, pageLocale } from "@/lib/i18n/params";
import "../globals.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export const viewport: Viewport = {
  themeColor: "#b4c4ce",
  colorScheme: "only light",
  // Keeps the result bar above the on-screen keyboard where the browser supports it.
  interactiveWidget: "resizes-content",
};

export default async function RootLayout({
  children,
  params,
}: LangProps & { children: ReactNode }) {
  const locale = await pageLocale({ params });
  return (
    <html lang={locale} className={fontClass}>
      <body className="flex min-h-dvh flex-col bg-bg text-ink">
        <script dangerouslySetInnerHTML={{ __html: EARLY_INPUT_SCRIPT }} />
        <I18nProvider locale={locale} dictionary={dictionaryFor(locale)}>
          <SiteHeader />
          <main id="main" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <SiteFooter />
          <EarlyInput />
        </I18nProvider>
      </body>
    </html>
  );
}
