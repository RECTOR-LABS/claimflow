import type { Metadata } from "next";
import { connection } from "next/server";
import { fontDisplay, fontSans } from "@/lib/fonts";
import { CommandPalette } from "@/components/editor/command-palette";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClaimFlow",
  description:
    "Weekly, evidence-grade divergence research for real-world-asset corridors.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // With a nonce CSP every page renders per request (Task 35): a statically
  // pre-rendered page would carry a build-time nonce that matches no
  // runtime request, so the tree opts into dynamic rendering here.
  await connection();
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
