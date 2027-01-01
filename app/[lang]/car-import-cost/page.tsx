import { permanentRedirect } from "next/navigation";
import { getCalculator } from "@/lib/constants/calculators";
import { localePath } from "@/lib/i18n/config";
import { type LangProps, pageLocale } from "@/lib/i18n/params";

/** This calculator is now the customs one; its old address keeps working. */
export default async function Page(props: LangProps) {
  permanentRedirect(localePath(await pageLocale(props), getCalculator("customs").href));
}
