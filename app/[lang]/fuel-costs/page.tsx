import { AnswerList } from "@/components/layout/AnswerPage";
import { listText } from "@/content/answers";
import { ANSWERS_HREF } from "@/lib/constants/answers";
import { type LangProps, pageLocale } from "@/lib/i18n/params";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(props: LangProps) {
  const locale = await pageLocale(props);
  const { metaTitle, metaDescription } = listText(locale);
  return pageMetadata({
    locale,
    path: ANSWERS_HREF,
    title: `${metaTitle} | Roadsum`,
    description: metaDescription,
    image: "car",
  });
}

export default async function Page(props: LangProps) {
  const locale = await pageLocale(props);
  return <AnswerList title={listText(locale).h1} locale={locale} />;
}
