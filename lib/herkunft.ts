import { PAP_META, SV_GELTEND } from './tax';
import type { Parameter, Quelle } from './tax';
import pruftabelle2026 from './tax/__tests__/fixtures/pruftabelle-2026.json';
import { SEITE } from './seite';

/**
 * Herkunft der Zahlen: alles, was Oberfläche, llms.txt und strukturierte Daten
 * über Quellen, Prüfung und Stand sagen, kommt von hier - und damit aus
 * `PAP_META`, `parameter/` und der Prüftabellen-Fixture. Eine Quellenangabe
 * kann so nicht veralten, ohne dass auch der Wert veraltet (AGENTS.md, Regel 2).
 */

/**
 * Prüftabellen je Jahr. Beim Jahreswechsel fehlt hier der Eintrag, bis die neue
 * Fixture eingebunden ist; `anzahlPruefwerte` bricht dann den Build ab, statt
 * stillschweigend eine Zahl des Vorjahres zu behaupten.
 */
const PRUEFTABELLEN: Record<number, typeof pruftabelle2026> = {
    2026: pruftabelle2026,
};

/** Steuerklassen, die `pruftabelle.test.ts` je Zeile prüft. */
const GEPRUEFTE_STEUERKLASSEN = ['1', '2', '3', '4', '5', '6'];

/**
 * Anzahl der Werte, die `lib/tax/__tests__/pruftabelle.test.ts` tatsächlich
 * vergleicht: je Variante (allgemein, besonders) und Zeile ein Wert pro
 * Steuerklasse, Toleranz 0 Euro. Gezählt aus der Fixture, nicht hart codiert.
 */
export function anzahlPruefwerte(jahr: number = PAP_META.jahr): number {
    const tabelle = PRUEFTABELLEN[jahr];
    if (!tabelle) throw new Error(`Keine Prüftabellen-Fixture für ${jahr} eingebunden (lib/herkunft.ts).`);
    let summe = 0;
    for (const variante of [tabelle.allgemein, tabelle.besonders]) {
        for (const zeile of variante.zeilen) {
            summe += GEPRUEFTE_STEUERKLASSEN.filter((k) => k in zeile.lst).length;
        }
    }
    return summe;
}

/**
 * Fundstelle des Programmablaufplans beim BMF (docs/wissensspeicher/quellenregister.md).
 * Der Plan selbst steht nicht in `parameter/`, weil er nicht als Einzelwert
 * eingeht, sondern den Rechenkern erzeugt (`lib/tax/generated`).
 */
export const PAP_QUELLE = {
    herausgeber: 'Bundesministerium der Finanzen',
    titel: `Programmablaufplan für den Lohnsteuerabzug ${PAP_META.jahr}`,
    url: 'https://www.bundesfinanzministerium.de/Web/DE/Themen/Steuern/Steuerarten/Lohnsteuer/Programmablaufplan/programmablaufplan.html',
} as const;

/** Sozialversicherungs-Quelle der Rechengrößen (Beitragsbemessungsgrenzen). */
export const RECHENGROESSEN_QUELLE: Quelle = SV_GELTEND.bbgRvAv.quelle;

function istParameter(x: unknown): x is Parameter<unknown> {
    return typeof x === 'object' && x !== null && 'rechtsstatus' in x && 'quelle' in x;
}

/** Alle Parameter des geltenden Rechts der Sozialversicherung. */
function geltendeParameter(): Parameter<unknown>[] {
    return Object.values(SV_GELTEND).filter(istParameter).filter((p) => p.rechtsstatus === 'geltendes_recht');
}

/**
 * Rechtsstand-Datum (JJJJ-MM-TT): das jüngere von PAP-Stand und jüngstem
 * `quelle.stand` der geltenden Parameter. Es ändert sich nur, wenn sich die
 * Rechtsgrundlage ändert - nie mit dem Build.
 */
export function rechtsstandDatum(): string {
    const daten = [PAP_META.stand.slice(0, 10), ...geltendeParameter().map((p) => p.quelle.stand)];
    return daten.reduce((a, b) => (a >= b ? a : b));
}

/** Amtliche Quellen der Rechengrundlagen, je URL einmal. */
export function amtlicheQuellen(): Array<{ herausgeber: string; titel: string; url: string }> {
    const quellen = new Map<string, { herausgeber: string; titel: string; url: string }>();
    quellen.set(PAP_QUELLE.url, { ...PAP_QUELLE });
    for (const p of geltendeParameter()) {
        const { url, titel, herausgeber } = p.quelle;
        if (url && !quellen.has(url)) quellen.set(url, { herausgeber, titel, url });
    }
    return [...quellen.values()];
}

/** `2026-01-01` -> `01.01.2026`. */
export function datumDeutsch(iso: string): string {
    const [j, m, t] = iso.slice(0, 10).split('-');
    return `${t}.${m}.${j}`;
}

export interface Herkunft {
    /** Jahr des Programmablaufplans. */
    jahr: number;
    /** Jahr der Sozialversicherungs-Rechengrößen. */
    svJahr: number;
    pap: { version: string; stand: string; quelleUrl: string };
    pruefwerte: number;
    sv: { titel: string; url: string | undefined };
    stand: string;
    quellcode: string;
}

export function herkunft(): Herkunft {
    return {
        jahr: PAP_META.jahr,
        svJahr: SV_GELTEND.jahr,
        pap: { version: PAP_META.version, stand: PAP_META.stand.slice(0, 10), quelleUrl: PAP_QUELLE.url },
        pruefwerte: anzahlPruefwerte(),
        sv: { titel: RECHENGROESSEN_QUELLE.titel, url: RECHENGROESSEN_QUELLE.url },
        stand: rechtsstandDatum(),
        quellcode: SEITE.quellcode,
    };
}

/** Derselbe Vertrauensnachweis als Absatz für llms.txt. */
export function herkunftAbsatz(): string {
    const h = herkunft();
    return (
        `Die Lohnsteuer folgt dem amtlichen [Programmablaufplan ${h.jahr} des BMF](${h.pap.quelleUrl}) ` +
        `(Version ${h.pap.version}, Stand ${datumDeutsch(h.pap.stand)}) und wird vor jeder Veröffentlichung automatisch ` +
        `gegen ${h.pruefwerte.toLocaleString('de-DE')} Werte der amtlichen Prüftabelle geprüft, Toleranz 0 €. ` +
        `Die Sozialversicherung folgt den Rechengrößen ${h.svJahr}` +
        (h.sv.url ? ` ([${h.sv.titel}](${h.sv.url}))` : ` (${h.sv.titel})`) +
        `. Stand: ${datumDeutsch(h.stand)}. [Quellcode und Tests](${h.quellcode}).`
    );
}
