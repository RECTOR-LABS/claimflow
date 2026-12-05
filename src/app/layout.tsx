import type { Metadata } from "next";
import { fontDisplay, fontSans } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClaimFlow",
  description:
    "Weekly, evidence-grade divergence research for real-world-asset corridors.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fontDisplay.variable} ${fontSans.variable}`}
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}
