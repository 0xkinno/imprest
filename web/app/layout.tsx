import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { AppStateProvider } from "@/lib/app-state";
import { AppNav } from "@/components/AppNav";
import { Footer } from "@/components/Footer";
import { MODE_SCRIPT } from "@/lib/mode-script";

// Display: Fraunces, a soft-serifed old style with an optical size axis. At
// headline sizes it turns sharp and high contrast; its italic carries the
// accent words, so hierarchy comes from size and slant, not weight.
const display = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz", "SOFT"],
  display: "swap",
  variable: "--font-fraunces",
});

// Text and UI: IBM Plex Sans, a grotesk with the even rhythm of a ledger.
const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-plex-sans",
});

// Figures, addresses, kickers and stamps: IBM Plex Mono.
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-plex-mono",
});

export const metadata: Metadata = {
  title: { default: "Imprest · petty cash your staff can spend but never overspend", template: "%s · Imprest" },
  description:
    "Give each member of staff a card with a daily limit. They pay listed suppliers from their phone; the money stays in your wallet until they do.",
};

export const viewport: Viewport = {
  themeColor: "#f3eee3",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-mode="day" suppressHydrationWarning className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MODE_SCRIPT }} />
      </head>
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
          <Footer />
        </AppStateProvider>
      </body>
    </html>
  );
}
