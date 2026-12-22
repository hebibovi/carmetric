import { LanguageChooser } from "@/components/layout/LanguageChooser";
import "../globals.css";

/** The root has no content of its own, so the layout is the whole document. */
export default function RootChooserLayout() {
  return <LanguageChooser forward={["/"]} heading="CarMetric" />;
}
