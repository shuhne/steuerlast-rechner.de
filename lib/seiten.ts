import type { Metadata, MetadataRoute } from 'next';
import { RECHTSSTAND_GELTEND, SV_GELTEND, SV_2027 } from './tax';
import { MIDIJOB_BEISPIELE } from './themen/midijob';
import { SEITE } from './seite';
import { rechtsstandDatum } from './herkunft';
import { euro, TABELLEN_STUFEN_MONAT } from './schnittstelle/nettoabfrage';
import { STUFEN, stufenDaten, ueberschrift } from './stufen';

/**
 * Zentrales Seitenregister.
 *
 * Sitemap, der Abschnitt „Seiten“ in llms.txt, Brotkrumen, Metadaten
 * (Titel, Beschreibung, Canonical, Open Graph) und strukturierte Daten lesen
 * von hier. Vorher standen Pfade, Titel und Prioritäten in vier Dateien, und
 * `lastModified` der Sitemap war das Build-Datum - ein Datum, das einem
 * Crawler nichts über den Inhalt sagt.
 *
 * Neue Seite = ein Eintrag hier. Seiten, die zur Laufzeit des Builds aus Daten
 * entstehen (Gehaltsstufen, Themenseiten), hängen sich über
 * `GENERIERTE_SEITEN` an, ohne dieses Register umzubauen.
 */

export interface Seite {
    /** Pfad mit führendem Schrägstrich, `/` für die Startseite. */
    pfad: string;
    /** Anzeigename: Brotkrumen, og:title, Linktext in llms.txt. */
    titel: string;
    /** Inhalt des <title>-Tags (ohne Seitennamen-Suffix); Standard: `titel`. */
    seitentitel?: string;
    /** Meta-Description, og:description und `description` der strukturierten Daten. */
    beschreibung: string;
    /** Kürzere Zeile für llms.txt; Standard: `beschreibung`. */
    llms?: string;
    /** Thema der Seite für `about` in den strukturierten Daten. */
    thema: string;
    /** Pfad der übergeordneten Seite (Brotkrumen); fehlt bei der Startseite. */
    eltern?: string;
    /**
     * Datum der letzten inhaltlichen Änderung (JJJJ-MM-TT). Bei jeder Änderung
     * am Text der Seite von Hand nachziehen. Ändert sich nur die Rechtslage,
     * zieht `letzteAenderung` über das Rechtsstand-Datum von selbst nach.
     */
    stand: string;
    changeFrequency: NonNullable<MetadataRoute.Sitemap[number]['changeFrequency']>;
    /** Sitemap-Priorität 0 bis 1. */
    priority: number;
    /** false: noindex, nicht in Sitemap und llms.txt. */
    indexierbar: boolean;
    /**
     * false: in der Sitemap, aber nicht einzeln in der Seitenliste von llms.txt
     * (Standard: aufgeführt). Für Seitenfamilien, die dort als Linkmuster stehen.
     */
    inLlms?: boolean;
}

const JAHR = RECHTSSTAND_GELTEND.jahr;

const STATISCHE_SEITEN: Seite[] = [
    {
        pfad: '/',
        titel: `Brutto-Netto-Rechner ${JAHR}`,
        seitentitel: `Brutto-Netto-Rechner ${JAHR}: Netto, Teilzeit & Prognose | ${SEITE.name}`,
        beschreibung: `Netto ${JAHR} nach dem amtlichen Verfahren des Bundesfinanzministeriums berechnen – mit Teilzeitanalyse, Grenzbelastung und Szenarien. Kostenlos, ohne Tracking, im Browser.`,
        llms: 'interaktiv mit Teilzeitanalyse, Grenzbelastung, Paarvergleich und Szenarien; rechnet vollständig im Browser',
        thema: 'Brutto-Netto-Berechnung in Deutschland',
        stand: '2026-12-23',
        changeFrequency: 'weekly',
        priority: 1,
        indexierbar: true,
    },
    {
        pfad: '/brutto-netto-tabelle',
        titel: `Brutto-Netto-Tabelle ${JAHR}`,
        seitentitel: `Brutto-Netto-Tabelle ${JAHR}: Netto nach Steuerklasse`,
        beschreibung:
            `Was bleibt ${JAHR} netto vom Brutto? Monatsnetto für ${euro(TABELLEN_STUFEN_MONAT[0], 0)} bis ` +
            `${euro(TABELLEN_STUFEN_MONAT[TABELLEN_STUFEN_MONAT.length - 1], 0)} brutto in den Steuerklassen I, III, V und VI – ` +
            `nach dem amtlichen Verfahren des Bundesfinanzministeriums.`,
        llms: 'Netto für typische Gehälter nach Steuerklasse',
        thema: `Monatsnetto ${JAHR} nach Steuerklasse`,
        eltern: '/',
        stand: '2026-12-23',
        changeFrequency: 'monthly',
        priority: 0.9,
        indexierbar: true,
    },
    {
        pfad: '/faq',
        titel: 'Häufige Fragen zum Brutto-Netto-Rechner',
        seitentitel: 'Häufige Fragen (FAQ)',
        beschreibung: `Antworten zu Steuerklassen, Sozialabgaben ${JAHR}, Grenzabgabenquote, Teilzeit und der Berechnung des Netto-Gehalts – mit Quellen.`,
        llms: 'Methode, Sozialabgaben, Grenzabgabenquote, Teilzeit',
        thema: 'Fragen zu Lohnsteuer, Sozialabgaben und Netto',
        eltern: '/',
        stand: '2026-12-23',
        changeFrequency: 'monthly',
        priority: 0.8,
        indexierbar: true,
    },
    {
        // Pflichtangaben stehen auf noindex: nicht in Sitemap und llms.txt.
        pfad: '/impressum',
        titel: 'Impressum',
        beschreibung: `Anbieterkennzeichnung nach § 5 DDG und Kontakt für ${SEITE.name}.`,
        thema: 'Anbieterkennzeichnung',
        eltern: '/',
        stand: '2026-10-23',
        changeFrequency: 'yearly',
        priority: 0.1,
        indexierbar: false,
    },
    {
        pfad: '/teilzeit',
        titel: `Lohnt sich Teilzeit? Netto ${JAHR}`,
        seitentitel: `Lohnt sich Teilzeit? Netto ${JAHR} im Vergleich zu Vollzeit`,
        beschreibung: `Teilzeit bringt pro Stunde mehr Netto, in Summe aber weniger: gerechnete Beispiele für ${JAHR} mit Netto je Stunde und Grenzabgabenquote, nach dem amtlichen Verfahren des BMF.`,
        llms: 'Netto bei Vollzeit, 80 % und 50 %, Netto je Stunde, Grenzabgabenquote',
        thema: `Netto und Grenzabgabenquote bei Teilzeit ${JAHR}`,
        eltern: '/',
        stand: '2026-12-23',
        changeFrequency: 'monthly',
        priority: 0.8,
        indexierbar: true,
    },
    {
        pfad: '/steuerklassen-paare',
        titel: `III/V oder IV/IV? Steuerklassen für Paare ${JAHR}`,
        seitentitel: `III/V oder IV/IV? Steuerklassen für Paare ${JAHR}: gerechnete Beispiele`,
        beschreibung: `Welche Steuerklassenkombination bringt Paaren ${JAHR} monatlich mehr Netto? Gerechnete Beispiele für III/V und IV/IV – und warum die Wahl nur den laufenden Abzug ändert, nicht die Jahressteuer.`,
        llms: 'III/V gegen IV/IV mit gerechneten Beispielen; Faktorverfahren und Reformstand',
        thema: `Steuerklassenkombinationen für Ehepaare ${JAHR}`,
        eltern: '/',
        stand: '2026-12-23',
        changeFrequency: 'monthly',
        priority: 0.8,
        indexierbar: true,
    },
    {
        pfad: '/midijob',
        titel: `Midijob ${JAHR}: Übergangsbereich und Faktor F`,
        seitentitel: `Midijob ${JAHR}: Grenzen, Faktor F und Netto im Übergangsbereich`,
        beschreibung:
            `Zwischen ${euro(SV_GELTEND.geringfuegigkeitsgrenze.wert, 0)} und ${euro(SV_GELTEND.uebergangsbereichObergrenze.wert, 0)} brutto im Monat zahlst du ${JAHR} reduzierte Sozialabgaben: ` +
            `Grenzen, Faktor F und gerechnete Beispiele für ${MIDIJOB_BEISPIELE.map((b) => euro(b, 0)).join(', ')}.`,
        llms: 'Grenzen und Faktor F des Übergangsbereichs, Netto und reduzierte Sozialabgaben an Beispielen',
        thema: `Übergangsbereich (Midijob) ${JAHR}`,
        eltern: '/',
        stand: '2026-12-23',
        changeFrequency: 'monthly',
        priority: 0.8,
        indexierbar: true,
    },
    {
        pfad: '/2027',
        titel: `Was ändert sich ${SV_2027.jahr}? Sozialabgaben und Lohnsteuer`,
        seitentitel: `Was ändert sich ${SV_2027.jahr} bei Netto und Sozialabgaben?`,
        beschreibung:
            `Alle bekannten Werte für ${SV_2027.jahr} mit Vorjahr, Rechtsstatus und Quelle: Beitragsbemessungsgrenzen (Rente ${euro(SV_2027.bbgRvAv.wert, 0)}), ` +
            `Mindestlohn, Zusatzbeitrag, Lohnsteuer-Programmablaufplan und Einkommensteuerreform – was feststeht und was nicht modelliert ist.`,
        llms: 'Rechengrößen 2027 mit Rechtsstatus und Quelle; Stand von Programmablaufplan und Einkommensteuerreform',
        thema: `Änderungen bei Sozialabgaben und Lohnsteuer ${SV_2027.jahr}`,
        eltern: '/',
        stand: '2026-12-23',
        changeFrequency: 'weekly',
        priority: 0.8,
        indexierbar: true,
    },
];

/**
 * Einhängepunkt für generierte Seiten (Gehaltsstufen, Themenseiten): das Array
 * hier aus der jeweiligen Datenquelle befüllen, z. B.
 * `export const GENERIERTE_SEITEN: Seite[] = gehaltsstufen.map(...)`.
 * Jeder Eintrag braucht dieselben Felder wie ein statischer; `eltern` muss auf
 * eine vorhandene Seite zeigen (`seiten.test.ts` prüft das).
 */
export const GENERIERTE_SEITEN: Seite[] = [
    ...stufenSeiten(),
];

/**
 * Gehaltsstufen-Seiten `/brutto-netto/<stufe>` (lib/stufen.ts). Beschreibung
 * und Titel nennen das Netto der Steuerklasse I aus `berechne()`.
 */
function stufenSeiten(): Seite[] {
    return STUFEN.map((s) => {
        const d = stufenDaten(s);
        const nettoMonat = euro(d.standard.ergebnis.netto.monat);
        const nettoJahr = euro(d.standard.ergebnis.netto.jahr);
        const brutto = euro(s.brutto, 0);
        return {
            pfad: s.pfad,
            titel: ueberschrift(s),
            seitentitel: `${ueberschrift(s).replace(`(${JAHR})`, JAHR.toString())} – Steuerklasse I bis VI`,
            beschreibung:
                s.zeitraum === 'monat'
                    ? `${brutto} brutto im Monat: ${JAHR} bleiben in Steuerklasse I ${nettoMonat} netto (${nettoJahr} im Jahr). ` +
                      `Mit Steuerklasse II bis VI, Kirchensteuer, Kind, Abzügen und Grenzbelastung.`
                    : `${brutto} brutto im Jahr: ${JAHR} bleiben in Steuerklasse I ${nettoJahr} netto (${nettoMonat} im Monat). ` +
                      `Mit Steuerklasse II bis VI, Kirchensteuer, Kind, Abzügen und Grenzbelastung.`,
            thema: `${s.zeitraum === 'monat' ? 'Monatsnetto' : 'Jahresnetto'} ${JAHR} bei ${brutto} brutto`,
            eltern: '/brutto-netto-tabelle',
            stand: '2026-12-23',
            changeFrequency: 'monthly' as const,
            priority: 0.6,
            indexierbar: true,
            inLlms: false,
        };
    });
}

/** Alle Seiten, statische zuerst. */
export function alleSeiten(): Seite[] {
    return [...STATISCHE_SEITEN, ...GENERIERTE_SEITEN];
}

export function indexierbareSeiten(): Seite[] {
    return alleSeiten().filter((s) => s.indexierbar);
}

export function seite(pfad: string): Seite {
    const treffer = alleSeiten().find((s) => s.pfad === pfad);
    if (!treffer) throw new Error(`Seite ${pfad} fehlt in lib/seiten.ts`);
    return treffer;
}

/** Brotkrumen von der Startseite bis zur Seite selbst. */
export function brotkrumen(pfad: string): Seite[] {
    const kette: Seite[] = [];
    for (let s: Seite | undefined = seite(pfad); s; s = s.eltern ? seite(s.eltern) : undefined) {
        kette.unshift(s);
        if (kette.length > 10) throw new Error(`Brotkrumen von ${pfad} sind zyklisch.`);
    }
    return kette;
}

/**
 * Datum der letzten inhaltlichen Änderung: das spätere aus Seiten-`stand` und
 * Rechtsstand-Datum (PAP-Stand bzw. jüngste Quelle der geltenden Parameter).
 * Nie das Build-Datum.
 */
export function letzteAenderung(pfad: string): string {
    const s = seite(pfad).stand;
    const r = rechtsstandDatum();
    return s >= r ? s : r;
}

/** Next.js-Metadaten einer Seite: Titel, Beschreibung, Canonical, Open Graph, Twitter. */
export function metadatenFuer(pfad: string): Metadata {
    const s = seite(pfad);
    const titel = s.seitentitel ?? s.titel;
    return {
        // Die Startseite trägt den Seitennamen bereits im Titel.
        title: pfad === '/' ? { absolute: titel } : titel,
        description: s.beschreibung,
        alternates: { canonical: pfad },
        // Eine Seite mit eigenem openGraph ersetzt den des Layouts vollständig.
        openGraph: {
            title: s.titel,
            description: s.beschreibung,
            url: pfad,
            siteName: SEITE.name,
            locale: 'de_DE',
            type: 'website',
        },
        twitter: {
            card: 'summary_large_image',
            title: s.titel,
            description: s.beschreibung,
        },
        robots: { index: s.indexierbar, follow: true },
    };
}
