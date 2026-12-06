import type { Metadata } from "next";
import { fontDisplay, fontSans } from "@/lib/fonts";
import { CommandPalette } from "@/components/editor/command-palette";
import { Toaster } from "@/components/ui/sonner";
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
      <body className="antialiased">
        {children}
        {/* ⌘K navigation on every screen; editor mutations report through
         * sonner (toast.promise) and inline aria-live statuses. */}
        <CommandPalette />
        <Toaster position="bottom-right" />
      </body>
    </html>
  );
}
