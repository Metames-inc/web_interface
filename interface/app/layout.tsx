import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter, Merriweather } from "next/font/google";
import type { ReactNode } from "react";
import { THEME_BOOTSTRAP_SCRIPT } from "@/stores/ui.store";
import { Providers } from "./providers";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });
// Wordmark only (D19): bold serif matching the supplied logo lockup. Not used for UI text.
const wordmark = Merriweather({ variable: "--font-wordmark-face", subsets: ["latin"], weight: ["900"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "AssetsAI", template: "%s · AssetsAI" },
  description: "Intelligence for Capital. One AI interface for global assets.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-density="comfortable"
      className={`${inter.variable} ${geistMono.variable} ${wordmark.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[70] focus:rounded-sm focus:bg-surface-raised focus:px-3 focus:py-2">
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
