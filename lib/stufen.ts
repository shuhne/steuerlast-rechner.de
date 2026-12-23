import { RECHTSSTAND_GELTEND, runden } from './tax';
import {
    annahmenText,
    beantworte,
    euro,
    NettoAbfrageSchema,
} from './schnittstelle/nettoabfrage';
import type { NettoAntwort } from './schnittstelle/nettoabfrage';

/**
 * Gehaltsstufen-Seiten `/brutto-netto/<stufe>`: je eine Seite pro Brutto-Betrag,
 * die die Frage „Wie viel netto bleibt von X € brutto?“ in einem eigenständig
 * zitierfähigen Absatz beantwortet.
 *
 * Gerechnet wird ausschließlich über `beantworte()` und damit `berechne()`;
 * dieses Modul wählt nur Fälle aus und formuliert Sätze. Es importiert das
 * Seitenregister nicht - das Register importiert dieses Modul.
 */

/**
 * Redaktionelle Auswahl der Monatsbrutto-Stufen, für die es eine eigene Seite
 * gibt. Kein Rechtswert: Die Beträge sind die häufig gesuchten Gehälter. Alle
 * Stufen stehen auch in `TABELLEN_STUFEN_MONAT` (die Tabelle hat zusätzlich
 * 9.000 €), damit jede Seite aus einer Tabellenzeile erreichbar ist; ein Test
 * hält das fest.
 */
export const STUFEN_MONAT = [
    1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000, 7000, 8000, 10000,
] as const;

/** Redaktionelle Auswahl der Jahresbrutto-Stufen. Kein Rechtswert. */
export const STUFEN_JAHR = [40000, 50000, 60000, 70000, 80000, 100000] as const;

export const STUFEN_PFAD = '/brutto-netto';

export type Zeitraum = 'monat' | 'jahr';

export interface Stufe {
    zeitraum: Zeitraum;
    /** Brutto in Euro je Monat bzw. je Jahr. */
    brutto: number;
    slug: string;
    pfad: string;
}

function stufe(zeitraum: Zeitraum, brutto: number): Stufe {
    const slug = zeitraum === 'monat' ? `${brutto}-euro` : `${brutto}-euro-jahr`;
    return { zeitraum, brutto, slug, pfad: `${STUFEN_PFAD}/${slug}` };
}

/** Alle Stufen: erst die Monats-, dann die Jahresstufen, jeweils aufsteigend. */
export const STUFEN: readonly Stufe[] = [
    ...STUFEN_MONAT.map((b) => stufe('monat', b)),
    ...STUFEN_JAHR.map((b) => stufe('jahr', b)),
];

export function stufeAusSlug(slug: string): Stufe | undefined {
    return STUFEN.find((s) => s.slug === slug);
}

export function stufeAusPfad(pfad: string): Stufe | undefined {
    return pfad.startsWith(`${STUFEN_PFAD}/`) ? stufeAusSlug(pfad.slice(STUFEN_PFAD.length + 1)) : undefined;
}

export function stufeFuerMonatsbrutto(brutto: number): Stufe | undefined {
    return STUFEN.find((s) => s.zeitraum === 'monat' && s.brutto === brutto);
}

/** Monats- und Jahresbrutto einer Stufe in Euro. */
function bruttoMonatJahr(s: Stufe): { monat: number; jahr: number } {
    return s.zeitraum === 'monat'
        ? { monat: s.brutto, jahr: s.brutto * 12 }
        : { monat: runden(s.brutto / 12, 2), jahr: s.brutto };
}

/** Steuerklasse II setzt ein Kind voraus; die Zeile rechnet mit einem Kind. */
const KIND = { kinderUnter25: 1, kinderfreibetraege: 0.5 } as const;

export const STEUERKLASSEN_ALLE = [1, 2, 3, 4, 5, 6] as const;

function fall(s: Stufe, extra: Record<string, unknown> = {}): NettoAntwort {
    const eingabe = s.zeitraum === 'monat' ? { bruttoMonat: s.brutto } : { bruttoJahr: s.brutto };
    return beantworte(NettoAbfrageSchema.parse({ ...eingabe, ...extra }));
}

export interface Variante {
    bezeichnung: string;
    antwort: NettoAntwort;
}

export interface StufenDaten {
    stufe: Stufe;
    jahr: number;
    brutto: { monat: number; jahr: number };
    /** Steuerklasse I, kinderlos, ohne Kirchensteuer: der Standardfall. */
    standard: NettoAntwort;
    klassen: Array<{ steuerklasse: number; mitKind: boolean; antwort: NettoAntwort }>;
    varianten: Variante[];
    /** Von 100 € mehr Brutto im Monat bleiben so viel (Steuerklasse I). */
    vonHundert: number;
}

export function stufenDaten(s: Stufe): StufenDaten {
    const standard = fall(s);
    return {
        stufe: s,
        jahr: RECHTSSTAND_GELTEND.jahr,
        brutto: bruttoMonatJahr(s),
        standard,
        klassen: STEUERKLASSEN_ALLE.map((k) => {
            const mitKind = k === 2;
            return { steuerklasse: k, mitKind, antwort: fall(s, { steuerklasse: k, ...(mitKind ? KIND : {}) }) };
        }),
        varianten: [
            { bezeichnung: 'Ohne Kirchensteuer, kinderlos', antwort: standard },
            { bezeichnung: 'Mit Kirchensteuer', antwort: fall(s, { kirchensteuer: true }) },
            { bezeichnung: 'Mit 1 Kind (Kinderfreibetragszähler 0,5)', antwort: fall(s, KIND) },
        ],
        // Die Grenzabgabenquote misst 100 € mehr im Monat (1.200 € im Jahr).
        vonHundert: runden(100 - standard.ergebnis.quoten.grenzabgabenquote, 2),
    };
}

/** „3.500 € brutto im Monat“ bzw. „50.000 € brutto im Jahr“. */
export function bruttoText(s: Stufe): string {
    return `${euro(s.brutto, 0)} brutto im ${s.zeitraum === 'monat' ? 'Monat' : 'Jahr'}`;
}

/** Überschrift: „3.500 € brutto in netto (2026)“. */
export function ueberschrift(s: Stufe): string {
    return `${euro(s.brutto, 0)} brutto${s.zeitraum === 'jahr' ? ' im Jahr' : ''} in netto (${RECHTSSTAND_GELTEND.jahr})`;
}

/**
 * Der Antwortsatz: eigenständig zitierbar, mit Betrag, Jahr, Steuerklasse und
 * den Annahmen im selben Absatz.
 */
export function antwortsatz(d: StufenDaten): string {
    const { stufe: s, standard } = d;
    const r = standard.ergebnis;
    const kopf = s.zeitraum === 'monat'
        ? `Bei ${bruttoText(s)} bleiben ${d.jahr} in Steuerklasse I ${euro(r.netto.monat)} netto (Jahr: ${euro(r.netto.jahr)}).`
        : `Bei ${bruttoText(s)} (${euro(d.brutto.monat)} im Monat) bleiben ${d.jahr} in Steuerklasse I ` +
          `${euro(r.netto.jahr)} netto (Monat: ${euro(r.netto.monat)}).`;
    return `${kopf} Annahmen: ${annahmenText(standard.eingabe)}.`;
}

/** Titel für Registerseite und Frage: „3.500 € brutto in netto (2026)“. */
export function frage(s: Stufe): string {
    return `Wie viel netto bleibt von ${bruttoText(s)} (${RECHTSSTAND_GELTEND.jahr})?`;
}

/** Nachbarstufen gleichen Zeitraums, aufsteigend. */
export function nachbarn(s: Stufe): { zurueck?: Stufe; weiter?: Stufe } {
    const gleiche = STUFEN.filter((x) => x.zeitraum === s.zeitraum);
    const i = gleiche.findIndex((x) => x.slug === s.slug);
    return { zurueck: gleiche[i - 1], weiter: gleiche[i + 1] };
}

/**
 * Entsprechung im anderen Zeitraum: die Stufe mit dem nächstliegenden
 * Jahresbrutto. `genau` ist wahr, wenn Monatsbrutto mal zwölf der Jahresstufe
 * entspricht.
 */
export function entsprechung(s: Stufe): { stufe: Stufe; genau: boolean } {
    const ziel: Zeitraum = s.zeitraum === 'monat' ? 'jahr' : 'monat';
    const jahr = bruttoMonatJahr(s).jahr;
    const kandidaten = STUFEN.filter((x) => x.zeitraum === ziel);
    const abstand = (x: Stufe) => Math.abs(bruttoMonatJahr(x).jahr - jahr);
    const naechste = kandidaten.reduce((a, b) => (abstand(b) < abstand(a) ? b : a));
    return { stufe: naechste, genau: abstand(naechste) < 0.5 };
}
