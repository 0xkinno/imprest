import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppStateProvider } from "@/lib/app-state";
import { AppNav } from "@/components/AppNav";

// Display: Instrument Serif. A condensed, high-contrast editorial serif drawn
// for large sizes; it reads like a magazine cover line, and its single weight
// forces hierarchy through size and italics instead of bold.
const display = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-instrument-serif",
});

// Text and UI: Geist. A refined, slightly technical grotesk (variable 100 to
// 900) with a matching mono for figures, addresses and kickers.
const sans = Geist({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist",
});

const mono = Geist_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: { default: "Imprest · petty cash your staff can spend but never overspend", template: "%s · Imprest" },
  description:
    "Give each member of staff a card with a daily limit. They pay listed suppliers from their phone; the money stays in your wallet until they do.",
};

export const viewport: Viewport = {
  themeColor: "#ecebe6",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body className="font-sans text-ink antialiased">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-[var(--radius-control)] focus:bg-ink focus:px-4 focus:py-3 focus:text-sm focus:font-medium focus:text-paper"
        >
          Skip to content
        </a>
        <AppStateProvider>
          <AppNav />
          {children}
        </AppStateProvider>
      </body>
    </html>
  );
}
