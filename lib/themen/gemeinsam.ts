import { euro } from '../schnittstelle/nettoabfrage';

/**
 * Inhalte der vier Themenseiten (/teilzeit, /steuerklassen-paare, /midijob, /2027).
 *
 * Jeder Satz, der eine Zahl nennt, wird hier aus `berechne()` (über
 * `musterfall`, `teilzeitanalyse`, `steuerklassenvergleich`) oder aus
 * `lib/tax/parameter` gebaut - die Seiten reichen nur Zeichenketten durch.
 * Das hat zwei Gründe: Der erste Absatz jeder Seite ist zugleich die
 * zitierfähige Antwort, die ein Crawler liest, und die FAQ-Antworten im
 * JSON-LD müssen wörtlich mit dem sichtbaren Text übereinstimmen. Außerdem
 * gehen in JSX Leerzeichen an Zeilenumbrüchen neben {Ausdrücken} verloren;
 * fertige Zeichenketten sind davor sicher.
 *
 * Beim Jahreswechsel: Die Beispiele rechnen mit dem geltenden Recht
 * (`SV_2026` bzw. dem Rechtsstand des Kerns); `/2027` vergleicht `SV_2026`
 * mit `SV_2027` und dem Szenario `2027-entwurf`. Dort Jahre und Verweise
 * nachführen, siehe docs/wissensspeicher/runbook-jahreswechsel.md.
 */

export interface FaqEintrag {
    question: string;
    answer: string;
}

/** Datum der letzten Recherche für Rechtsstand-Aussagen der Themenseiten (JJJJ-MM-TT). */
export const RECHERCHESTAND = '2026-12-10';

export const pct = (wert: number, nachkomma = 1): string =>
    `${wert.toLocaleString('de-DE', { minimumFractionDigits: nachkomma, maximumFractionDigits: nachkomma })} %`;
export const eur0 = (betrag: number): string => euro(betrag, 0);

/** Nächste Themenseiten für Fußzeile und „Weiterlesen“. Reihenfolge = Anzeige. */
export const THEMEN_PFADE = ['/teilzeit', '/steuerklassen-paare', '/midijob', '/2027'] as const;
