import type { Metadata } from "next";
import { connection } from "next/server";
import { fontDisplay, fontSans } from "@/lib/fonts";
import { CommandPalette } from "@/components/editor/command-palette";
import { Toaster } from "@/components/ui/sonner";
import { editorConfigured } from "@/lib/env";
import "./globals.css";

const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL;

export const metadata: Metadata = {
  metadataBase: new URL(PUBLIC_BASE_URL ?? "http://localhost:3000"),
  title: "ClaimFlow",
  description:
    "Weekly, evidence-grade divergence research for real-world-asset corridors.",
  openGraph: {
    type: "website",
    siteName: "ClaimFlow",
    images: [{ url: "/brand/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/brand/og-image.png"],
  },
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
      className={`dark ${fontDisplay.variable} ${fontSans.variable}`}
    >
      <body className="antialiased">
        {children}
        {/* ⌘K navigation on every screen; editor mutations report through
         * sonner (toast.promise) and inline aria-live statuses. */}
        <CommandPalette editorConfigured={editorConfigured()} />
        <Toaster position="bottom-right" />
      </body>
    </html>
  );
}
