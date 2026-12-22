import { Barlow, Barlow_Condensed, Fira_Sans, Fira_Sans_Condensed } from "next/font/google";

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  display: "swap",
});

// Barlow has no Cyrillic, so Russian pages use Fira Sans (see html:lang(ru) in globals.css).
// Not preloaded: the other languages never need these files.
const firaSans = Fira_Sans({
  variable: "--font-fira",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: false,
});

const firaSansCondensed = Fira_Sans_Condensed({
  variable: "--font-fira-condensed",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700"],
  display: "swap",
  preload: false,
});

export const fontClass = [
  barlow.variable,
  barlowCondensed.variable,
  firaSans.variable,
  firaSansCondensed.variable,
  "antialiased",
].join(" ");
