import { InfoPage, infoMetadata } from "@/components/layout/InfoPage";
import { type LangProps, pageLocale } from "@/lib/i18n/params";

export async function generateMetadata(props: LangProps) {
  return infoMetadata("disclaimer", await pageLocale(props));
}

export default async function Page(props: LangProps) {
  return <InfoPage id="disclaimer" locale={await pageLocale(props)} />;
}
