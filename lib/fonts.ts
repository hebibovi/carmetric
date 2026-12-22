import { Commissioner } from "next/font/google";

// One family for all three languages: it has the Azerbaijani letters and Cyrillic.
const commissioner = Commissioner({
  variable: "--font-commissioner",
  subsets: ["latin", "latin-ext", "cyrillic"],
  display: "swap",
});

export const fontClass = `${commissioner.variable} antialiased`;
