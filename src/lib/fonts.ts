import { Inter, Source_Serif_4 } from "next/font/google";

/** Display face for headings and published claim titles (SPEC-UIUX §11.7). */
export const fontDisplay = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif-4",
  display: "swap",
});

/** UI face for chrome, body copy and controls (SPEC-UIUX §11.7). */
export const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
