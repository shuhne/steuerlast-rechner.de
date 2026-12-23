/**
 * Links auf den vorausgefuellten Rechner: "/#rechner?feld=wert&…".
 *
 * Die Angaben stehen im Fragment hinter "#" - das sendet der Browser nie an den
 * Server. Ohne 'use client' und ohne React, damit Serverkomponenten solche Links
 * bauen koennen.
 *
 * Zwei Arten: geteilte Links (`vollstaendig`) ersetzen den Zustand und nennen
 * nur Abweichungen vom Standard. Links von Inhaltsseiten legen sich ueber den
 * Zustand und nennen deshalb ALLE uebergebenen Werte, auch Standardwerte.
 */
import { alsEingabe, BUNDESLAENDER, parseFaktor, parseZahl, STANDARD, type RechnerZustand } from '../components/rechner/zustand';
import { RECHTSSTAENDE } from './tax';

const PRAEFIX = '#rechner?';
const GETEILT = 'geteilt';

type Feld = keyof RechnerZustand;
/** Liefert den gueltigen Wert oder `undefined`. */
type Leser<K extends Feld> = (text: string) => RechnerZustand[K] | undefined;

const zahl = (min: number, max: number, schritt?: number) => (text: string) => {
    if (!/^\d+(\.\d+)?$/.test(text)) return undefined;
    const v = Number(text);
    if (v < min || v > max) return undefined;
    if (schritt && !Number.isInteger(v / schritt)) return undefined;
    return v;
};
const eins = <T extends string>(erlaubt: readonly T[]) => (text: string) => erlaubt.find((e) => e === text);
const janein = (text: string) => (text === '1' ? true : text === '0' ? false : undefined);
/** Gehaltsfelder: in der URL als schlichte Zahl, im Zustand in deutscher Schreibweise. */
const betrag = (max: number) => (text: string) => {
    const v = zahl(0, max)(text);
    return v ? alsEingabe(v) : undefined;
};

const LESER: { [K in Feld]: Leser<K> } = {
    bruttoEingabe: betrag(10_000_000),
    periode: eins(['jahr', 'monat'] as const),
    steuerklasse: zahl(1, 6, 1),
    bundesland: eins(BUNDESLAENDER.map(([k]) => k)),
    kirchensteuer: janein,
    alter: zahl(14, 100, 1),
    kinderfreibetraege: zahl(0, 20, 0.5),
    hatKinder: janein,
    kinderUnter25: zahl(0, 20, 1),
    eigenerZusatzbeitrag: janein,
    krankenversicherung: eins(['gesetzlich', 'privat'] as const),
    kvZusatzProzent: zahl(0, 10),
    pkvMonatsbeitrag: zahl(0, 100_000),
    wochenstunden: zahl(1, 80),
    sonstigeBezuege: zahl(0, 10_000_000),
    jahresfreibetrag: zahl(0, 10_000_000),
    kirchensteuerKappungProzent: zahl(2, 4.5),
    szenarioId: (text) => RECHTSSTAENDE.find((r) => r.id === text)?.id,
    bereinigung1958: eins(['lohn', 'preis'] as const),
    lohnerhoehungProzent: zahl(0, 50),
    arbeitszeitProzent: zahl(10, 100),
    partnerBrutto: betrag(10_000_000),
    mehrBrutto: betrag(1_000_000),
    wunschNetto: betrag(10_000_000),
    // In der URL mit Punkt, im Zustand mit Komma.
    faktor: (text) => (parseFaktor(text) ? text.replace('.', ',') : undefined),
    geldwerterVorteilMonat: zahl(0, 100_000),
    regelaltersgrenzeErreicht: janein,
    vollrente: janein,
    aktivrente: janein,
    minijobRvBefreiung: janein,
};

const GEHALTSFELDER: ReadonlySet<Feld> = new Set(['bruttoEingabe', 'partnerBrutto', 'mehrBrutto', 'wunschNetto']);

export function rechnerLink(
    werte: Partial<RechnerZustand>,
    { vollstaendig = false }: { vollstaendig?: boolean } = {}
): string {
    const q = new URLSearchParams();
    if (vollstaendig) q.set(GETEILT, '1');
    // Ein Betrag ohne Einheit waere mehrdeutig, sobald der Link sich ueber
    // einen Zustand mit anderer Einheit legt.
    const mitBetrag = !!(werte.bruttoEingabe || werte.partnerBrutto || werte.wunschNetto);
    const alle: Partial<RechnerZustand> = mitBetrag ? { periode: STANDARD.periode, ...werte } : werte;

    for (const feld of Object.keys(LESER) as Feld[]) {
        const wert = alle[feld];
        if (wert === undefined || wert === null) continue;
        if (vollstaendig && wert === STANDARD[feld] && !(feld === 'periode' && mitBetrag)) continue;
        let text = typeof wert === 'boolean' ? (wert ? '1' : '0') : String(wert);
        if (GEHALTSFELDER.has(feld)) {
            const v = parseZahl(text);
            if (!(v > 0)) continue;
            text = String(Math.round(v * 100) / 100);
        }
        if (feld === 'faktor') text = text.trim().replace(',', '.');
        if (LESER[feld](text) === undefined) continue;
        q.set(feld, text);
    }
    return `/${PRAEFIX}${q.toString()}`;
}

/** `null`, wenn das Fragment kein Rechnerlink ist. Unbekanntes und Ungueltiges entfaellt. */
export function lesen(hash: string): { werte: Partial<RechnerZustand>; vollstaendig: boolean } | null {
    if (!hash.startsWith(PRAEFIX)) return null;
    const q = new URLSearchParams(hash.slice(PRAEFIX.length));
    const werte: Partial<Record<Feld, unknown>> = {};
    for (const feld of Object.keys(LESER) as Feld[]) {
        const text = q.get(feld);
        if (text === null) continue;
        const wert = LESER[feld](text);
        if (wert !== undefined) werte[feld] = wert;
    }
    return { werte: werte as Partial<RechnerZustand>, vollstaendig: q.get(GETEILT) === '1' };
}
