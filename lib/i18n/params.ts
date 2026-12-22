import { notFound } from "next/navigation";
import { isLocale, type Locale } from "./config";

export interface LangProps {
  params: Promise<{ lang: string }>;
}

/** The page's language from its /[lang]/ route segment. */
export async function pageLocale({ params }: LangProps): Promise<Locale> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return lang;
}
