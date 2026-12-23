'use client';

import { createContext, createElement, useCallback, useContext, useMemo, useState } from 'react';
import {
    berechne,
    berechne1958,
    gehaltskurve,
    steuerklassenvergleich,
    stundenlohn,
    teilzeitanalyse,
    jaeg,
    eingabeFehlerFuer,
    monatsvergleich,
    nettoZuBrutto,
    rechtsstandFuer,
    RECHTSSTAND_GELTEND,
    RECHTSSTAND_2026,
    RECHTSSTAND_2027,
} from '../../lib/tax';
import type { RechnerEingabe } from '../../lib/tax';
import { einordnen } from '../../lib/statistik/verdienste';
import { kaufkraftreihe } from '../../lib/statistik/kaufkraft';
import {
    alsEingabe,
    bruttoAus,
    eingabeAus,
    elternteilSetzen,
    parseFaktor,
    parseZahl,
    partnerEingabe,
    STANDARD,
    wochenstundenAus,
    type RechnerZustand,
} from './zustand';

export { parseZahl, STANDARD };
export type { RechnerZustand };

/**
 * Zustand und Berechnung des Rechners.
 *
 * ALLES LAEUFT IM BROWSER. Es gibt keinen Netzwerkaufruf. Damit stimmt die
 * Datenschutzaussage der Seite wieder - vorher wurden Gehalt, Steuerklasse,
 * Bundesland, Alter und Kinderzahl bei jeder Eingabeaenderung an drei
 * Server-Endpunkte geschickt, waehrend die Oberflaeche "Berechnung im
 * Browser" versprach.
 */

export type Ansicht = 'rechner' | 'historisch';

/**
 * Wechselt die Einheit, in der ueber das Gehalt gesprochen wird.
 *
 * Das Gehalt selbst bleibt dabei gleich - nur die Zahl im Eingabefeld wird
 * umgerechnet. 60.000 EUR jaehrlich und 5.000 EUR monatlich sind dasselbe
 * Gehalt.
 *
 * Als reine Funktion herausgezogen, damit beide Umschalter (Eingabefeld und
 * Ergebniskarte) zwingend denselben Code benutzen. Genau das war vorher nicht
 * der Fall: Der Umschalter in der Ergebniskarte setzte nur die Einheit, ohne
 * den Betrag umzurechnen. Aus 60.000 EUR im Jahr wurden dadurch 60.000 EUR im
 * Monat - der Rechner rechnete anschliessend mit 720.000 EUR Jahresgehalt.
 */
export function periodeWechseln(
    zustand: RechnerZustand,
    neuePeriode: 'jahr' | 'monat'
): RechnerZustand {
    if (zustand.periode === neuePeriode) return zustand;

    // Beide Gehaltsfelder teilen sich die Einheit und werden gemeinsam umgerechnet.
    const umrechnen = (text: string) => {
        const wert = parseZahl(text);
        if (!Number.isFinite(wert) || wert <= 0) return text;
        return alsEingabe(neuePeriode === 'monat' ? wert / 12 : wert * 12);
    };

    return {
        ...zustand,
        periode: neuePeriode,
        bruttoEingabe: umrechnen(zustand.bruttoEingabe),
        partnerBrutto: umrechnen(zustand.partnerBrutto),
        wunschNetto: umrechnen(zustand.wunschNetto),
    };
}

export function formatEuro(v: number, nachkomma = 2): string {
    return new Intl.NumberFormat('de-DE', {
        style: 'currency',
        currency: 'EUR',
        minimumFractionDigits: nachkomma,
        maximumFractionDigits: nachkomma,
    }).format(v);
}

export function formatProzent(v: number, nachkomma = 1): string {
    return `${v.toLocaleString('de-DE', {
        minimumFractionDigits: nachkomma,
        maximumFractionDigits: nachkomma,
    })} %`;
}

function useRechnerZustand() {
    const [z, setZ] = useState<RechnerZustand>(STANDARD);
    const [ansicht, setAnsicht] = useState<Ansicht>('rechner');
    return { z, setZ, ansicht, setAnsicht };
}
const RechnerKontext = createContext<ReturnType<typeof useRechnerZustand> | null>(null);
/** Nur im Arbeitsspeicher des Tabs; kein Storage und keine Übertragung. */
export function RechnerProvider({ children }: { children: React.ReactNode }) {
    return createElement(RechnerKontext.Provider, { value: useRechnerZustand() }, children);
}

export function useRechner() {
    const kontext = useContext(RechnerKontext);
    if (!kontext) throw new Error('RechnerProvider fehlt');
    const { z, setZ, ansicht, setAnsicht } = kontext;

    const setzen = <K extends keyof RechnerZustand>(schluessel: K, wert: RechnerZustand[K]) =>
        setZ((alt) => ({ ...alt, [schluessel]: wert }));

    const zuruecksetzen = () => {
        setZ(STANDARD);
        setAnsicht('rechner');
    };

    /**
     * Die Regler veraendern nicht das Eingabefeld, sondern nur das Ergebnis.
     * Frueher wurde der berechnete Wert in das Feld zurueckgeschrieben - damit
     * ging die urspruengliche Eingabe verloren und ein Zuruecksetzen der Regler
     * fuehrte nicht mehr zum Ausgangswert.
     */
    const hatAnpassung = z.lohnerhoehungProzent !== 0 || z.arbeitszeitProzent !== 100;

    /** `basis`: Eingabe ohne Regler; `jahr`: womit gerechnet wird. */
    const { basis: bruttoBasisJahr, jahr: bruttoJahr } = bruttoAus(z);

    /** Wochenstunden, auf die sich der Stundenlohn bezieht. */
    const wochenstundenEffektiv = wochenstundenAus(z);

    const setElternteil = (ja: boolean) => setZ((alt) => elternteilSetzen(alt, ja));

    /** Ein geoeffneter Link: geteilte ersetzen den Zustand, andere legen sich darueber. */
    const linkAnwenden = useCallback((werte: Partial<RechnerZustand>, vollstaendig: boolean) => {
        setZ((alt) => ({
            ...(vollstaendig ? STANDARD : alt),
            // Ein neues Gehalt aus einem Link soll nicht durch alte Regler verzerrt werden.
            ...(werte.bruttoEingabe ? { lohnerhoehungProzent: 0, arbeitszeitProzent: 100 } : {}),
            ...werte,
        }));
        setAnsicht('rechner');
    }, [setZ, setAnsicht]);

    const bruttoFehler = z.bruttoEingabe.trim() && (!Number.isFinite(bruttoJahr) || bruttoJahr <= 0 || bruttoJahr > 10_000_000)
        ? 'Bitte ein positives Gehalt eingeben, z. B. 5.000,00 oder 5000.00 (höchstens 10 Mio. € pro Jahr).' : null;
    const eingabe: RechnerEingabe = useMemo(() => eingabeAus(z, bruttoJahr), [bruttoJahr, z]);

    const formFehler = bruttoFehler
        || (z.krankenversicherung === 'privat' && !(z.pkvMonatsbeitrag > 0) ? 'Bitte deinen PKV-Monatsbeitrag inklusive Pflegepflichtversicherung ergänzen.' : null)
        || (![z.alter, z.wochenstunden, z.kvZusatzProzent, z.kinderUnter25, z.kinderfreibetraege].every(Number.isFinite) ? 'Bitte die leeren Zahlenfelder ergänzen.' : null)
        || (!Number.isInteger(z.alter) || z.alter < 14 || z.alter > 100 || z.wochenstunden < 1 || z.wochenstunden > 80 || z.kvZusatzProzent < 0 || z.kvZusatzProzent > 10 || !Number.isInteger(z.kinderUnter25) || z.kinderUnter25 < 0 || z.kinderUnter25 > 20 || z.kinderfreibetraege < 0 || z.kinderfreibetraege > 20 || !Number.isInteger(z.kinderfreibetraege * 2) ? 'Bitte die gültigen Wertebereiche beachten: Alter und Kinder unter 25 in ganzen Zahlen, Kinderfreibeträge in halben Schritten.' : null)
        || (z.steuerklasse === 4 && Number.isNaN(parseFaktor(z.faktor)) ? 'Der Faktor steht zwischen 0 und 1 mit höchstens drei Nachkommastellen, z. B. 0,957.' : null);
    // Was der Rechenkern nicht abbildet, meldet er selbst - sonst wuerfe berechne() einen RangeError.
    const eingabeFehler = formFehler || (bruttoJahr > 0 ? eingabeFehlerFuer(eingabe) : null);
    const hatEingabe = bruttoJahr > 0 && !eingabeFehler;

    /**
     * Einheit, in der ueber Betraege gesprochen wird - geteilt zwischen
     * Eingabefeld und Ergebnis. Beide Umschalter rufen dieselbe Funktion.
     */
    const monatlich = z.periode === 'monat';
    const setPeriode = (neue: 'jahr' | 'monat') => setZ((alt) => periodeWechseln(alt, neue));
    const setMonatlich = (m: boolean) => setPeriode(m ? 'monat' : 'jahr');

    const ergebnis = useMemo(
        () => (hatEingabe ? berechne(eingabe) : null),
        [hatEingabe, eingabe]
    );

    /** Vergleichsergebnis nach dem Standard-Rechtsstand, wenn ein anderer gewaehlt ist. */
    const referenz = useMemo(
        () =>
            hatEingabe && z.szenarioId !== RECHTSSTAND_GELTEND.id && !eingabeFehlerFuer({ ...eingabe, szenarioId: null })
                ? berechne({ ...eingabe, szenarioId: null })
                : null,
        [hatEingabe, eingabe, z.szenarioId]
    );

    /** Ergebnis ohne die Regler, als Vergleichsmassstab. */
    const basisErgebnis = useMemo(
        () =>
            hatEingabe && hatAnpassung && bruttoBasisJahr > 0 && !eingabeFehlerFuer({ ...eingabe, bruttoJahr: bruttoBasisJahr })
                ? berechne({ ...eingabe, bruttoJahr: bruttoBasisJahr })
                : null,
        [hatEingabe, hatAnpassung, bruttoBasisJahr, eingabe]
    );

    /**
     * Ergebnis nach geltendem Recht - unabhaengig vom gewaehlten Rechtsstand.
     * Die Zeitreise nach 1958 muss dagegen vergleichen: Ein Vergleich "1958
     * gegen eine Modellrechnung fuer 2035" waere unter der Ueberschrift
     * "heutiges Recht" schlicht falsch beschriftet.
     */
    const ergebnisGeltendesRecht = z.szenarioId === RECHTSSTAND_GELTEND.id ? ergebnis : referenz;

    const teilzeit = useMemo(
        () =>
            hatEingabe
                ? teilzeitanalyse(
                      eingabe,
                      wochenstundenEffektiv,
                      [100, 90, 80, 75, 70, 60, 50]
                  )
                : null,
        [hatEingabe, eingabe, wochenstundenEffektiv]
    );

    const kurve = useMemo(
        () => (hatEingabe ? gehaltskurve(eingabe, 50, 160, 22) : null),
        [hatEingabe, eingabe]
    );

    const stunden = useMemo(
        () =>
            ergebnis
                ? stundenlohn(ergebnis, wochenstundenEffektiv, rechtsstandFuer(z.szenarioId).sv.mindestlohn.wert)
                : null,
        [ergebnis, wochenstundenEffektiv, z.szenarioId]
    );

    const einordnung = useMemo(
        () => (hatEingabe ? einordnen(bruttoJahr, z.alter) : null),
        [hatEingabe, bruttoJahr, z.alter]
    );

    const kaufkraft = useMemo(
        () => (hatEingabe && ergebnis ? kaufkraftreihe(ergebnis.netto.jahr, 2000, 2050) : null),
        [hatEingabe, ergebnis]
    );

    const partner = useMemo(() => (hatEingabe ? partnerEingabe(eingabe, z) : null), [hatEingabe, eingabe, z]);
    const partnerFehler = hatEingabe && !partner
        ? 'Bitte ein positives Gehalt eingeben (höchstens 10 Mio. € pro Jahr) oder das Feld leeren.' : null;
    const paarvergleich = useMemo(
        () => (partner && !eingabeFehlerFuer(partner) ? steuerklassenvergleich(eingabe, partner) : null),
        [partner, eingabe]
    );

    /** Netto-Plus fuer ein erhoehtes Brutto, voll durchgerechnet statt aus der Grenzquote. */
    const mehrGehalt = useMemo(() => {
        const plus = parseZahl(z.mehrBrutto);
        if (!ergebnis || !(plus > 0) || plus > 1_000_000) return null;
        const erhoeht = { ...eingabe, bruttoJahr: eingabe.bruttoJahr + plus * 12 };
        if (eingabeFehlerFuer(erhoeht)) return null;
        const neu = berechne(erhoeht);
        return { plusMonat: plus, nettoMehrMonat: (neu.netto.jahr - ergebnis.netto.jahr) / 12 };
    }, [z.mehrBrutto, ergebnis, eingabe]);

    /** Januar-Check: immer 2026 gegen den Standard-Rechtsstand, unabhaengig von der Auswahl. */
    const januar = useMemo(() => {
        if (!hatEingabe) return null;
        const fehler = [RECHTSSTAND_2026.id, RECHTSSTAND_GELTEND.id]
            .map((szenarioId) => eingabeFehlerFuer({ ...eingabe, szenarioId }))
            .find(Boolean);
        return fehler
            ? { fehler, vergleich: null }
            : { fehler: null, vergleich: monatsvergleich(eingabe, RECHTSSTAND_2026.id, RECHTSSTAND_GELTEND.id) };
    }, [hatEingabe, eingabe]);

    /** Kinderlose: Monatswirkung der beschlossenen, noch nicht verkuendeten Pflegereform. */
    const pflegeMehr = useMemo(() => {
        if (!ergebnis || z.hatKinder || z.szenarioId !== RECHTSSTAND_GELTEND.id) return null;
        const mitReform = { ...eingabe, szenarioId: RECHTSSTAND_2027.id };
        if (eingabeFehlerFuer(mitReform)) return null;
        const weniger = ergebnis.netto.monat - berechne(mitReform).netto.monat;
        return weniger >= 0.005 ? weniger : null;
    }, [ergebnis, eingabe, z.hatKinder, z.szenarioId]);

    /** Netto -> Brutto: `null` ohne Wunsch, `{ brutto: null }` wenn nicht erreichbar. */
    const wunsch = useMemo(() => {
        const v = parseZahl(z.wunschNetto);
        if (!hatEingabe || !(v > 0) || eingabeFehlerFuer({ ...eingabe, bruttoJahr: 10_000_000 })) return null;
        return { brutto: nettoZuBrutto(z.periode === 'monat' ? v * 12 : v, eingabe) };
    }, [hatEingabe, eingabe, z.wunschNetto, z.periode]);

    const wunschUebernehmen = () => {
        const b = wunsch?.brutto;
        if (!b) return;
        setZ((alt) => ({
            ...alt,
            bruttoEingabe: alsEingabe(alt.periode === 'monat' ? b.bruttoMonat : b.bruttoJahr),
            lohnerhoehungProzent: 0,
            arbeitszeitProzent: 100,
        }));
    };

    const historisch = useMemo(
        () =>
            hatEingabe
                ? berechne1958({
                      bruttoJahrEur: bruttoJahr,
                      bereinigung: z.bereinigung1958,
                      veranlagung: z.steuerklasse === 3 ? 'zusammen' : 'einzel',
                      kirchensteuer: z.kirchensteuer,
                      bundesland: z.bundesland,
                  })
                : null,
        [hatEingabe, bruttoJahr, z.bereinigung1958, z.steuerklasse, z.kirchensteuer, z.bundesland]
    );

    const rechtsstand = rechtsstandFuer(z.szenarioId);
    const pkvMoeglich = bruttoJahr > jaeg(z.szenarioId);

    return {
        z,
        setzen,
        eingabe,
        ergebnisMinijob: bruttoJahr > 0 && bruttoJahr / 12 + z.geldwerterVorteilMonat <= rechtsstand.sv.geringfuegigkeitsgrenze.wert,
        setElternteil,
        linkAnwenden,
        zuruecksetzen,
        ansicht,
        setAnsicht,
        bruttoJahr,
        bruttoBasisJahr,
        wochenstundenEffektiv,
        hatAnpassung,
        basisErgebnis,
        monatlich,
        setPeriode,
        setMonatlich,
        hatEingabe,
        bruttoFehler,
        eingabeFehler,
        ergebnis,
        referenz,
        ergebnisGeltendesRecht,
        teilzeit,
        kurve,
        stunden,
        einordnung,
        kaufkraft,
        paarvergleich,
        partnerFehler,
        mehrGehalt,
        januar,
        pflegeMehr,
        wunsch,
        wunschUebernehmen,
        historisch,
        rechtsstand,
        pkvMoeglich,
    };
}
