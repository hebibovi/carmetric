import { InfoPage, infoMetadata } from "@/components/layout/InfoPage";
import { type LangProps, pageLocale } from "@/lib/i18n/params";

export async function generateMetadata(props: LangProps) {
  return infoMetadata("how-we-calculate", await pageLocale(props));
}

export default async function Page(props: LangProps) {
  return <InfoPage id="how-we-calculate" locale={await pageLocale(props)} />;
}
