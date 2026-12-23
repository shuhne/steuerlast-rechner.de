import type { Metadata } from "next";
import { Herkunft } from "../components/Herkunft";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { RechnerProvider } from "../components/rechner/useRechner";
import { WebMcpWerkzeug } from "../components/WebMcpWerkzeug";
import { SEITE } from "../lib/seite";
import { RECHTSSTAND_GELTEND } from "../lib/tax";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const JAHR = RECHTSSTAND_GELTEND.jahr;

export const metadata: Metadata = {
  title: {
    template: `%s | ${SEITE.name}`,
    default: `Brutto-Netto-Rechner ${JAHR}: Netto, Teilzeit & Prognose | ${SEITE.name}`,
  },
  description: `Netto ${JAHR} nach dem amtlichen Verfahren des Bundesfinanzministeriums berechnen – mit Teilzeitanalyse, Grenzbelastung und Szenarien. Kostenlos, ohne Tracking, im Browser.`,
  metadataBase: new URL(SEITE.url),
  // './' wird je Seite gegen deren eigenen Pfad aufgelöst. Unterseiten, die
  // einen eigenen Wert setzen, müssen absolute Pfade ('/faq') verwenden -
  // ein relativer Wert './faq' ergab auf /faq das Canonical /faq/faq.
  alternates: {
    canonical: './',
  },
  // Rückfall für Seiten ohne eigene Angaben. Jede Seite des Registers
  // (lib/seiten.ts) setzt Titel, Beschreibung und og:url selbst - ohne og:url
  // hier, damit nichts die Adresse der Startseite erbt.
  openGraph: {
    title: `Brutto-Netto-Rechner ${JAHR} – Was bleibt vom Brutto?`,
    description: 'Netto nach dem amtlichen Verfahren berechnen und die Abgabenlast der kommenden Jahre durchspielen. Kostenlos und anonym.',
    siteName: SEITE.name,
    locale: 'de_DE',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `Brutto-Netto-Rechner ${JAHR}`,
    description: 'Was bleibt vom Brutto? Nach dem amtlichen Verfahren gerechnet.',
  },
  robots: {
    index: true,
    follow: true,
  },
  authors: [{ name: SEITE.betreiber.name, url: SEITE.betreiber.url }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {/* Maschinenlesbare Beschreibung der Rechenschnittstelle (RFC 8631). */}
        <link rel="service-desc" type="application/json" href="/openapi.json" />
        <WebMcpWerkzeug />
        <RechnerProvider>{children}</RechnerProvider>
        <Herkunft />
      </body>
    </html>
  );
}
