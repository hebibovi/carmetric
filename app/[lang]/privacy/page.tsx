import { InfoPage, infoMetadata } from "@/components/layout/InfoPage";
import { type LangProps, pageLocale } from "@/lib/i18n/params";

export async function generateMetadata(props: LangProps) {
  return infoMetadata("privacy", await pageLocale(props));
}

export default async function Page(props: LangProps) {
  return <InfoPage id="privacy" locale={await pageLocale(props)} />;
}
