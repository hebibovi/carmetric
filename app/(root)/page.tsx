import type { Metadata } from "next";
import { SITE } from "@/lib/constants/site";
import { languageAlternates } from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: "CarMetric",
  description: SITE.description,
  alternates: { canonical: "/", languages: languageAlternates("/") },
};

export default function Page() {
  return null;
}
