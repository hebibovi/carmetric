import { notFound } from "next/navigation";
import { AnswerPage } from "@/components/layout/AnswerPage";
import { carText, roadText } from "@/content/answers";
import { answerHref, ANSWERS } from "@/lib/constants/answers";
import { pageLocale } from "@/lib/i18n/params";
import { pageMetadata } from "@/lib/seo";
import { carFigures } from "@/lib/vehicles/answers";

interface Props {
  params: Promise<{ lang: string; slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return ANSWERS.map(({ slug }) => ({ slug }));
}

async function answerOf({ params }: Props) {
  const { slug } = await params;
  return ANSWERS.find((a) => a.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props) {
  const [locale, page] = await Promise.all([pageLocale(props), answerOf(props)]);
  const { metaTitle, metaDescription } =
    page.kind === "road" ? roadText(page, locale) : carText(page, carFigures(page), locale);
  return pageMetadata({
    locale,
    path: answerHref(page),
    title: `${metaTitle} | Roadsum`,
    description: metaDescription,
    image: page.kind,
  });
}

export default async function Page(props: Props) {
  return <AnswerPage page={await answerOf(props)} locale={await pageLocale(props)} />;
}
