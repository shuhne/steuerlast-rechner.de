/**
 * Zustandsform und reine Ableitungen des Rechners.
 *
 * Bewusst ohne 'use client' und ohne React: `lib/rechner-link.ts` wird auch von
 * Serverkomponenten benutzt.
 */
import { RECHTSSTAND_GELTEND, SV_GELTEND } from '../../lib/tax';
import type { RechnerEingabe } from '../../lib/tax';

export interface RechnerZustand {
    bruttoEingabe: string;
    periode: 'jahr' | 'monat';
    steuerklasse: number;
    bundesland: string;
    kirchensteuer: boolean;
    alter: number;
    kinderfreibetraege: number;
    hatKinder: boolean;
    kinderUnter25: number;
    eigenerZusatzbeitrag: boolean;
    krankenversicherung: 'gesetzlich' | 'privat';
    kvZusatzProzent: number;
    pkvMonatsbeitrag: number;
    wochenstunden: number;
    sonstigeBezuege: number;
    jahresfreibetrag: number;
    kirchensteuerKappungProzent: number | null;
    szenarioId: string;
    bereinigung1958: 'lohn' | 'preis';
    /** Was-waere-wenn: Gehaltserhoehung in Prozent auf das eingegebene Brutto. */
    lohnerhoehungProzent: number;
    /** Was-waere-wenn: Arbeitszeitanteil in Prozent. Wirkt auf Brutto und Stunden. */
    arbeitszeitProzent: number;
    /** Brutto Partner/in in derselben Einheit wie oben; leer = 60-%-Beispiel. */
    partnerBrutto: string;
    /** "Mehr Gehalt": zusaetzliches Brutto in Euro je Monat. */
    mehrBrutto: string;
    /** Netto -> Brutto: Wunschnetto in derselben Einheit wie das Gehalt. */
    wunschNetto: string;
    /** Faktor nach § 39f EStG, nur in Steuerklasse IV; leer = ohne. */
    faktor: string;
    geldwerterVorteilMonat: number;
    regelaltersgrenzeErreicht: boolean;
    vollrente: boolean;
    aktivrente: boolean;
    minijobRvBefreiung: boolean;
}

export const STANDARD: RechnerZustand = {
    bruttoEingabe: '',
    periode: 'jahr',
    steuerklasse: 1,
    bundesland: 'BE',
    kirchensteuer: false,
    alter: 30,
    kinderfreibetraege: 0,
    hatKinder: false,
    kinderUnter25: 0,
    eigenerZusatzbeitrag: false,
    krankenversicherung: 'gesetzlich',
    kvZusatzProzent: Math.round(SV_GELTEND.kvZusatzDurchschnitt.wert * 1000) / 10,
    pkvMonatsbeitrag: 0,
    wochenstunden: 40,
    sonstigeBezuege: 0,
    jahresfreibetrag: 0,
    kirchensteuerKappungProzent: null,
    szenarioId: RECHTSSTAND_GELTEND.id,
    bereinigung1958: 'lohn',
    lohnerhoehungProzent: 0,
    arbeitszeitProzent: 100,
    partnerBrutto: '',
    mehrBrutto: '300',
    wunschNetto: '',
    faktor: '',
    geldwerterVorteilMonat: 0,
    regelaltersgrenzeErreicht: false,
    vollrente: false,
    aktivrente: false,
    minijobRvBefreiung: true,
};

/** Ab diesem Alter werden die Rentenfragen gezeigt. Anzeigehilfe, keine Altersgrenze. */
export const RENTENFRAGEN_AB_ALTER = 60;

/** Faktor mit hoechstens drei Nachkommastellen zwischen 0 und 1; leer = `undefined`. */
export function parseFaktor(text: string): number | undefined {
    const t = text.trim();
    if (!t) return undefined;
    if (!/^0[,.]\d{1,3}$/.test(t)) return Number.NaN;
    const v = Number(t.replace(',', '.'));
    return v > 0 ? v : Number.NaN;
}

/**
 * Zustand -> Eingabe des Rechenkerns. Angaben, deren Feld gerade nicht sichtbar
 * ist (Faktor ausserhalb Klasse IV, Rentenfragen bei Juengeren), wirken nicht.
 */
export function eingabeAus(z: RechnerZustand, bruttoJahr: number): RechnerEingabe {
    const rente = z.alter >= RENTENFRAGEN_AB_ALTER && z.regelaltersgrenzeErreicht;
    return {
        bruttoJahr,
        steuerklasse: z.steuerklasse,
        bundesland: z.bundesland,
        kirchensteuer: z.kirchensteuer,
        kirchensteuerKappungProzent: z.kirchensteuerKappungProzent,
        alter: z.alter,
        kinderfreibetraege: z.kinderfreibetraege,
        kinderFuerPflege: z.hatKinder ? z.kinderUnter25 : 0,
        hatKinder: z.hatKinder,
        eigenerZusatzbeitrag: z.eigenerZusatzbeitrag,
        krankenversicherung: z.krankenversicherung,
        kvZusatzProzent: z.kvZusatzProzent,
        pkvMonatsbeitrag: z.pkvMonatsbeitrag,
        pkvArbeitgeberzuschussMonat: 'maximal',
        jahresfreibetrag: z.jahresfreibetrag,
        sonstigeBezuege: z.sonstigeBezuege,
        faktor: z.steuerklasse === 4 ? parseFaktor(z.faktor) : undefined,
        geldwerterVorteilMonat: z.geldwerterVorteilMonat || undefined,
        regelaltersgrenzeErreicht: rente,
        vollrente: rente && z.vollrente,
        aktivrente: rente && z.aktivrente,
        minijobRvBefreiung: z.minijobRvBefreiung,
        szenarioId: z.szenarioId === RECHTSSTAND_GELTEND.id ? null : z.szenarioId,
    };
}

export const BUNDESLAENDER: Array<[string, string]> = [
    ['BW', 'Baden-Württemberg'], ['BY', 'Bayern'], ['BE', 'Berlin'], ['BB', 'Brandenburg'],
    ['HB', 'Bremen'], ['HH', 'Hamburg'], ['HE', 'Hessen'], ['MV', 'Mecklenburg-Vorpommern'],
    ['NI', 'Niedersachsen'], ['NW', 'Nordrhein-Westfalen'], ['RP', 'Rheinland-Pfalz'],
    ['SL', 'Saarland'], ['SN', 'Sachsen'], ['ST', 'Sachsen-Anhalt'],
    ['SH', 'Schleswig-Holstein'], ['TH', 'Thüringen'],
];

export function parseZahl(text: string): number {
    // Ein nachgestelltes Waehrungszeichen ist eindeutig und darf stehen.
    const wert = text.trim().replace(/\s*(?:€|EUR)$/i, '');
    if (!wert) return text.trim() ? Number.NaN : 0;
    // Deutsche Gruppierung (Punkt oder auch geschuetztes/schmales Leerzeichen)
    // oder Dezimalpunkt mit höchstens zwei Centstellen.
    // Ungültige Eingaben bleiben sichtbar; niemals Zeichen still entfernen.
    if (/^\d+(?:,\d{1,2})?$/.test(wert)) return Number(wert.replace(',', '.'));
    if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(wert)) return Number(wert.replace(/\./g, '').replace(',', '.'));
    if (/^\d{1,3}(?:[ \u00a0\u2009\u202f]\d{3})+(?:,\d{1,2})?$/.test(wert)) return Number(wert.replace(/[ \u00a0\u2009\u202f]/g, '').replace(',', '.'));
    if (/^\d+\.\d{1,2}$/.test(wert)) return Number(wert);
    return Number.NaN;
}

/** Zahl so, wie sie im Eingabefeld steht. */
export const alsEingabe = (v: number) => v.toLocaleString('de-DE', { maximumFractionDigits: 2 });

/**
 * Anzeigehilfe gegen Verwechslung Monat/Jahr. KEINE Rechtswerte: nur
 * Groessenordnungen, bei denen die Rueckfrage lohnt. Die Untergrenze 100
 * verhindert, dass der Hinweis schon bei den ersten Ziffern erscheint.
 */
const JAHR_AUFFAELLIG_KLEIN = 12_000;
const MONAT_AUFFAELLIG_GROSS = 20_000;
const HINWEIS_AB = 100;

export function einheitenHinweis(
    text: string,
    periode: 'jahr' | 'monat'
): { betrag: number; periode: 'jahr' | 'monat' } | null {
    const v = parseZahl(text);
    if (!Number.isFinite(v)) return null;
    if (periode === 'jahr' && v >= HINWEIS_AB && v < JAHR_AUFFAELLIG_KLEIN) return { betrag: v, periode: 'monat' };
    if (periode === 'monat' && v > MONAT_AUFFAELLIG_GROSS) return { betrag: v, periode: 'jahr' };
    return null;
}

/** Jahresbrutto der Eingabe (`basis`) und nach den Was-waere-wenn-Werten (`jahr`). */
export function bruttoAus(z: RechnerZustand): { basis: number; jahr: number } {
    const v = parseZahl(z.bruttoEingabe);
    const basis = z.periode === 'monat' ? v * 12 : v;
    return { basis, jahr: basis * (1 + z.lohnerhoehungProzent / 100) * (z.arbeitszeitProzent / 100) };
}

/** Wochenstunden nach der Reduktion, auf hundertstel Stunden gerundet. */
export function wochenstundenAus(z: RechnerZustand): number {
    return Math.round(z.wochenstunden * z.arbeitszeitProzent) / 100;
}

/** Arbeitszeitanteil fuer eine Ziel-Stundenzahl; krumme Werte bleiben krumm. */
export function prozentFuerStunden(ziel: number, wochenstunden: number): number {
    if (!(ziel > 0) || !(wochenstunden > 0)) return 100;
    return Math.min(100, Math.max(10, (ziel / wochenstunden) * 100));
}

/** Elternteil "Ja" belegt ein Kind unter 25 vor; 0 bleibt danach einstellbar. */
export function elternteilSetzen(z: RechnerZustand, ja: boolean): RechnerZustand {
    return { ...z, hatKinder: ja, kinderUnter25: ja && !z.hatKinder && z.kinderUnter25 === 0 ? 1 : z.kinderUnter25 };
}

/** Anteil fuer die Beispielrechnung, solange kein Partnerbrutto eingegeben ist. */
export const PARTNER_BEISPIEL_ANTEIL = 0.6;

/**
 * Eingabe fuer Partner/in; `null` bei ungueltigem Betrag.
 *
 * Ohne Eingabe: Beispiel mit 60 % und sonst gleichen Angaben. Mit Eingabe:
 * gleiche persoenliche Angaben, aber ohne unseren Bonus, Freibetrag und
 * PKV-Beitrag - die gehoeren nicht der anderen Person.
 */
export function partnerEingabe(eingabe: RechnerEingabe, z: RechnerZustand): RechnerEingabe | null {
    if (!z.partnerBrutto.trim()) return { ...eingabe, bruttoJahr: eingabe.bruttoJahr * PARTNER_BEISPIEL_ANTEIL };
    const v = parseZahl(z.partnerBrutto);
    const jahr = z.periode === 'monat' ? v * 12 : v;
    if (!(jahr > 0) || jahr > 10_000_000) return null;
    return {
        ...eingabe,
        bruttoJahr: jahr,
        sonstigeBezuege: 0,
        jahresfreibetrag: 0,
        krankenversicherung: 'gesetzlich',
        pkvMonatsbeitrag: 0,
        faktor: undefined,
        geldwerterVorteilMonat: undefined,
        regelaltersgrenzeErreicht: false,
        vollrente: false,
        aktivrente: false,
    };
}
