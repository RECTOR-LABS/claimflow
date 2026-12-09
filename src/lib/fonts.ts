import { Inter, Space_Grotesk } from "next/font/google";

/** Display face for headings and published claim titles (design.md §3 — locked dark-field register). */
export const fontDisplay = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display-face",
  display: "swap",
});

/** UI face for chrome, body copy and controls (design.md §3). */
export const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
