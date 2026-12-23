import { euroRunden, runden } from './runden';
import { berechneLohnsteuer, LohnsteuerEingabe, PAP_META } from './lohnsteuer';
import { berechneSozialabgaben, maximalerPkvZuschuss, BeitragsTragung, SvErgebnis } from './sozialabgaben';
import { KIRCHENSTEUER } from './parameter/kirchensteuer';
import { SV_2026, werte } from './parameter/sozialversicherung';
import {
    Rechtsstand,
    RECHTSSTAND_GELTEND,
    rechtsstandFuer,
    UEBERGANG_LOHNSTEUER_HINWEIS,
} from './parameter/rechtsstaende';

/**
 * Zentrale Berechnung
 * ===================
 *
 * Kombiniert Lohnsteuer (amtlicher PAP) und Sozialabgaben zu einem
 * vollstaendigen Brutto-Netto-Ergebnis - inklusive Arbeitgeberanteilen,
 * Grenzabgabenquote und Rechtsstands-Metadaten fuer die Oberflaeche.
 *
 * Diese Datei enthaelt bewusst keine Zahlen aus Gesetzen. Alle Parameter
 * kommen aus `parameter/`, die Steuerlogik aus `generated/`.
 */

export interface RechnerEingabe {
    bruttoJahr: number;
    steuerklasse: number;
    bundesland: string;
    kirchensteuer: boolean;
    /**
     * Optionaler Kappungssatz der Kirchensteuer in Prozent des zu
     * versteuernden Einkommens. Standard: keine Kappung (entspricht dem
     * laufenden Lohnsteuerabzug).
     */
    kirchensteuerKappungProzent?: number | null;
    alter: number;
    /** Zahl der Kinderfreibetraege lt. ELStAM (steuerlich). */
    kinderfreibetraege: number;
    /** Zahl der Kinder unter 25 fuer die Pflegeversicherung. */
    kinderFuerPflege: number;
    /** Elterneigenschaft bleibt auch nach dem 25. Geburtstag bestehen. */
    hatKinder?: boolean;
    /** Eigener Kassenbeitrag hat Vorrang vor der Szenarioannahme. */
    eigenerZusatzbeitrag?: boolean;
    krankenversicherung: 'gesetzlich' | 'privat';
    /** Kassenindividueller Zusatzbeitrag in Prozentpunkten. */
    kvZusatzProzent: number;
    pkvMonatsbeitrag?: number;
    /** Arbeitgeberzuschuss zur PKV in Euro/Monat, oder 'maximal'. */
    pkvArbeitgeberzuschussMonat?: number | 'maximal';
    /** Jahresfreibetrag lt. ELStAM in Euro. */
    jahresfreibetrag?: number;
    /** Sonstige Bezuege (Bonus, Weihnachtsgeld) in Euro pro Jahr. */
    sonstigeBezuege?: number;
    rentenversicherungspflichtig?: boolean;
    arbeitslosenversicherungspflichtig?: boolean;
    /** Faktor nach § 39f EStG: nur Steuerklasse IV, 0 < f < 1, höchstens drei Nachkommastellen. */
    faktor?: number;
    /** Steuer- und beitragspflichtiger Sachbezug laut Lohnzettel, Euro/Monat. */
    geldwerterVorteilMonat?: number;
    regelaltersgrenzeErreicht?: boolean;
    /** Bezug einer Vollrente wegen Alters. */
    vollrente?: boolean;
    /** Aktivrente nach § 3 Nr. 21 EStG, nur ab der Regelaltersgrenze. */
    aktivrente?: boolean;
    /** Minijob: Befreiung von der Rentenversicherungspflicht; Standard true. */
    minijobRvBefreiung?: boolean;
    /** Kennung eines Zukunftsszenarios aus parameter/rechtsstaende.ts. */
    szenarioId?: string | null;
}

export interface RechnerErgebnis {
    /** Barlohn einschließlich Einmalzahlungen, ohne geldwerten Vorteil. */
    brutto: number;
    /** Sachbezug im Jahr: versteuert und verbeitragt, nicht ausgezahlt. */
    geldwerterVorteil: number;
    /** Nach § 3 Nr. 21 EStG steuerfrei gestellter Lohn im Jahr. */
    aktivrenteSteuerfrei: number;
    /** Entgeltpunkte der Rentenversicherung aus diesem Jahresentgelt. */
    entgeltpunkte: number;
    /** Nur beim Minijob gesetzt. */
    minijob?: { rvBefreit: boolean };
    steuern: {
        lohnsteuer: number;
        soli: number;
        kirchensteuer: number;
        lohnsteuerSonstigeBezuege: number;
        soliSonstigeBezuege: number;
        kirchensteuerSonstigeBezuege: number;
        summe: number;
    };
    sozialabgaben: {
        rv: number;
        av: number;
        kv: number;
        pv: number;
        summe: number;
        art: SvErgebnis['art'];
        saetze: SvErgebnis['saetzeArbeitnehmer'];
    };
    arbeitgeber: {
        rv: number;
        av: number;
        kv: number;
        pv: number;
        summe: number;
        /** Bruttolohn plus Arbeitgeberanteile. */
        gesamtkosten: number;
    };
    netto: { jahr: number; monat: number };
    quoten: {
        /** Steuern + Arbeitnehmerbeitraege in Prozent des Bruttos. */
        abgabenquote: number;
        steuerquote: number;
        sozialabgabenquote: number;
        /** Anteil des naechsten Euro, der als Steuern und Beitraege abgeht. */
        grenzabgabenquote: number;
        /** Davon nur Steuern. */
        grenzsteuerquote: number;
    };
    rechtsstand: {
        id: string;
        bezeichnung: string;
        rechtsstatus: string;
        jahr: number;
    };
    hinweise: string[];
}

const r2 = euroRunden;

/**
 * Schrittweite fuer die numerische Grenzabgabenquote.
 * 1.200 EUR/Jahr entspricht 100 EUR mehr im Monat - gross genug, um die
 * Cent-Rundungen des Programmablaufplans nicht zu verstaerken, und klein
 * genug, um lokal aussagekraeftig zu bleiben.
 */
const GRENZ_DELTA = 1200;

function standVon(e: Pick<RechnerEingabe, 'szenarioId'>): Rechtsstand {
    return e.szenarioId ? rechtsstandFuer(e.szenarioId) : RECHTSSTAND_GELTEND;
}

/** Laufender beitragspflichtiger Jahreslohn: Barlohn plus Sachbezug. */
function pflichtBrutto(e: RechnerEingabe): number {
    return e.bruttoJahr + (e.geldwerterVorteilMonat ?? 0) * 12;
}

/** Wer trägt RV und AV (§ 5 Abs. 4, § 172 Abs. 1 SGB VI; § 28, § 346 Abs. 3 SGB III). */
function tragung(e: RechnerEingabe): { rv: BeitragsTragung; av: BeitragsTragung } {
    return {
        rv: e.rentenversicherungspflichtig === false
            ? 'keine'
            : e.vollrente && e.regelaltersgrenzeErreicht ? 'nurArbeitgeber' : 'voll',
        av: e.arbeitslosenversicherungspflichtig === false
            ? 'keine'
            : e.regelaltersgrenzeErreicht ? 'nurArbeitgeber' : 'voll',
    };
}

function berechneRoh(e: RechnerEingabe, stand: Rechtsstand) {
    const kvArt = e.krankenversicherung;
    const ueberschreibungen = { ...stand.svUeberschreibungen };
    if (e.eigenerZusatzbeitrag) delete ueberschreibungen.kvZusatz;
    const kvZusatz = (ueberschreibungen.kvZusatz ?? e.kvZusatzProzent / 100) * 100;
    const zuschuss =
        kvArt === 'privat'
            ? e.pkvArbeitgeberzuschussMonat === 'maximal' ||
              e.pkvArbeitgeberzuschussMonat === undefined
                ? maximalerPkvZuschuss(e.bundesland, kvZusatz, stand.sv).summe
                : e.pkvArbeitgeberzuschussMonat
            : 0;

    const { rv, av } = tragung(e);
    const laufend = pflichtBrutto(e);
    const bonus = e.sonstigeBezuege ?? 0;
    // § 3 Nr. 21 EStG: nur steuerfrei, die Beiträge bleiben auf dem vollen Entgelt.
    const freibetrag = e.aktivrente ? stand.sv.aktivrenteFreibetrag.wert : 0;
    const freiLaufend = Math.min(laufend, freibetrag);
    const freiBonus = Math.min(bonus, freibetrag - freiLaufend);
    const steuerBrutto = r2(laufend - freiLaufend);

    const sv = berechneSozialabgaben({
        rv,
        av,
        kvErmaessigt: e.vollrente,
        minijobRvBefreiung: e.minijobRvBefreiung,
        bruttoJahr: laufend,
        bundesland: e.bundesland,
        kvZusatzProzent: e.kvZusatzProzent,
        kinderFuerPflege: e.kinderFuerPflege,
        hatKinder: e.hatKinder,
        bonusDezember: e.sonstigeBezuege,
        alter: e.alter,
        krankenversicherung:
            kvArt === 'privat'
                ? {
                      art: 'privat',
                      monatsbeitrag: e.pkvMonatsbeitrag ?? 0,
                      arbeitgeberzuschussMonat: zuschuss,
                  }
                : { art: 'gesetzlich' },
        ueberschreibungen,
        parameter: stand.sv,
    });

    const steuerEingabe: LohnsteuerEingabe = {
        bruttoJahr: steuerBrutto,
        faktor: e.faktor,
        kalenderjahr: stand.jahr,
        steuerklasse: e.steuerklasse,
        kinderfreibetraege: e.kinderfreibetraege,
        alter: e.alter,
        bundesland: e.bundesland,
        kirchensteuer: e.kirchensteuer,
        kvZusatzbeitragProzent: kvZusatz,
        kinderFuerPflegeversicherung: e.kinderFuerPflege,
        hatKinder: e.hatKinder,
        krankenversicherung:
            kvArt === 'privat'
                ? {
                      art: 'privat',
                      monatsbeitrag: e.pkvMonatsbeitrag ?? 0,
                      arbeitgeberzuschussMonat: sv.arbeitgeber.kv / 12,
                  }
                : { art: 'gesetzlich' },
        // Die PAP-Merker beschreiben den Arbeitnehmeranteil.
        arbeitslosenversicherungspflichtig: av === 'voll',
        rentenversicherungspflichtig: rv === 'voll',
        jahresfreibetrag: e.jahresfreibetrag ?? 0,
        sonstigeBezuege: r2(bonus - freiBonus),
    };

    const steuer = berechneLohnsteuer(steuerEingabe);

    // Steuerfaktor eines Szenarios wirkt auf Lohnsteuer und Soli gemeinsam.
    const faktor = stand.steuerfaktor ?? 1;
    const lohnsteuer = r2(steuer.lohnsteuer * faktor);
    const soli = r2(steuer.soli * faktor);
    const lstSonst = r2(steuer.lohnsteuerSonstigeBezuege * faktor);
    const soliSonst = r2(steuer.soliSonstigeBezuege * faktor);

    // Kirchensteuer ggf. kappen. Bemessungsgrundlage der Kappung ist das zu
    // versteuernde Einkommen; naeherungsweise Brutto minus Vorsorgeaufwand.
    let kirchensteuer = r2(steuer.kirchensteuer * faktor);
    let kirchensteuerSonst = r2(steuer.kirchensteuerSonstigeBezuege * faktor);
    if (e.kirchensteuer && e.kirchensteuerKappungProzent) {
        const zvE = Math.max(0, steuerBrutto - sv.arbeitnehmer.summe - 1230 - 36);
        const gekappt = KIRCHENSTEUER.kappung.anwenden(
            kirchensteuer + kirchensteuerSonst,
            zvE,
            e.kirchensteuerKappungProzent
        );
        const anteil = kirchensteuer + kirchensteuerSonst > 0
            ? gekappt / (kirchensteuer + kirchensteuerSonst)
            : 1;
        kirchensteuer = r2(kirchensteuer * anteil);
        kirchensteuerSonst = r2(kirchensteuerSonst * anteil);
    }

    const steuerSumme = r2(lohnsteuer + soli + kirchensteuer + lstSonst + soliSonst + kirchensteuerSonst);

    return { sv, aktivrenteSteuerfrei: r2(freiLaufend + freiBonus), steuerSumme, lohnsteuer, soli, kirchensteuer, lstSonst, soliSonst, kirchensteuerSonst };
}

/** Das Bonusmodell setzt eine reguläre, ganzjährige Beschäftigung voraus. */
export function bonusModellUnterstuetzt(e: RechnerEingabe): boolean {
    return !(e.sonstigeBezuege && e.sonstigeBezuege > 0) ||
        pflichtBrutto(e) / 12 > werte(standVon(e).sv).uebergangsbereichObergrenze;
}

/** Liegt das laufende Entgelt im Mini- oder Midijob-Bereich? */
function imMiniOderMidijob(e: RechnerEingabe): boolean {
    return pflichtBrutto(e) / 12 <= werte(standVon(e).sv).uebergangsbereichObergrenze;
}

/** Warum eine Eingabe nicht modelliert ist, oder null. */
export function eingabeFehlerFuer(e: RechnerEingabe): string | null {
    if (!bonusModellUnterstuetzt(e)) return 'Bonus bei Mini- und Midijobs ist nicht modelliert.';
    if (e.faktor !== undefined) {
        if (e.steuerklasse !== 4) return 'Ein Faktor ist nur in Steuerklasse IV möglich (§ 39f EStG).';
        if (!(e.faktor > 0 && e.faktor < 1) || Math.abs(e.faktor * 1000 - Math.round(e.faktor * 1000)) > 1e-9) {
            return 'Der Faktor muss größer als 0 und kleiner als 1 sein, mit höchstens drei Nachkommastellen.';
        }
    }
    if (e.geldwerterVorteilMonat && imMiniOderMidijob(e)) {
        return 'Ein geldwerter Vorteil bei Mini- und Midijobs ist nicht modelliert.';
    }
    if (e.aktivrente && !e.regelaltersgrenzeErreicht) {
        return 'Die Aktivrente setzt das Erreichen der Regelaltersgrenze voraus (§ 3 Nr. 21 EStG).';
    }
    if (e.regelaltersgrenzeErreicht || e.vollrente || e.aktivrente) {
        if (e.krankenversicherung === 'privat') return 'Rente und Aktivrente mit privater Krankenversicherung sind nicht modelliert.';
        if (imMiniOderMidijob(e)) return 'Rente und Aktivrente in Mini- und Midijobs sind nicht modelliert.';
    }
    if (e.aktivrente && tragung(e).rv === 'keine') {
        return 'Die Aktivrente setzt Rentenversicherungsbeiträge des Arbeitgebers voraus (§ 3 Nr. 21 EStG).';
    }
    const werteStand = werte(standVon(e).sv);
    const monat = pflichtBrutto(e) / 12;
    if (
        (e.rentenversicherungspflichtig === false || e.arbeitslosenversicherungspflichtig === false) &&
        e.krankenversicherung === 'gesetzlich' &&
        monat > werteStand.geringfuegigkeitsgrenze &&
        monat <= werteStand.uebergangsbereichObergrenze
    ) {
        return 'Midijob ohne volle Renten- und Arbeitslosenversicherungspflicht ist nicht modelliert.';
    }
    return null;
}

/**
 * Entgeltpunkte eines Jahres. Bei befreitem Minijob nur im Verhältnis des
 * Arbeitgeberbeitrags zum vollen Beitrag (§ 76b Abs. 2 SGB VI).
 */
export function entgeltpunkteFuer(e: RechnerEingabe, durchschnittsentgelt?: number): number {
    const stand = standVon(e);
    const basis = werte(stand.sv);
    const entgelt = durchschnittsentgelt ?? basis.durchschnittsentgelt;
    if (!entgelt || tragung(e).rv !== 'voll') return 0;
    const brutto = pflichtBrutto(e) + (e.sonstigeBezuege ?? 0);
    const bbg = stand.svUeberschreibungen?.bbgRvAv ?? basis.bbgRvAv;
    const minijob = pflichtBrutto(e) / 12 <= basis.geringfuegigkeitsgrenze;
    const quote = minijob && (e.minijobRvBefreiung ?? true)
        ? basis.minijobRvPauschaleAg / (stand.svUeberschreibungen?.rvSatz ?? basis.rvSatz)
        : 1;
    return runden((Math.min(brutto, bbg) / entgelt) * quote, 4);
}

export function berechne(e: RechnerEingabe): RechnerErgebnis {
    const stand = standVon(e);
    const fehler = eingabeFehlerFuer(e);
    if (fehler) throw new RangeError(fehler);
    const roh = berechneRoh(e, stand);
    const { sv } = roh;

    // bruttoGesamt ist die Abgabenbasis; der Sachbezug wird nicht ausgezahlt.
    const geldwerterVorteil = r2((e.geldwerterVorteilMonat ?? 0) * 12);
    const bruttoGesamt = pflichtBrutto(e) + (e.sonstigeBezuege ?? 0);
    const netto = r2(bruttoGesamt - geldwerterVorteil - sv.arbeitnehmer.summe - roh.steuerSumme);

    // Grenzabgabenquote: numerisch, inklusive Sozialabgaben.
    const oben = berechneRoh({ ...e, bruttoJahr: e.bruttoJahr + GRENZ_DELTA }, stand);
    const nettoOben =
        bruttoGesamt + GRENZ_DELTA - geldwerterVorteil -
        oben.sv.arbeitnehmer.summe -
        oben.steuerSumme;
    const grenzabgabenquote = bruttoGesamt > 0 ? ((GRENZ_DELTA - (nettoOben - netto)) / GRENZ_DELTA) * 100 : 0;
    const grenzsteuerquote =
        bruttoGesamt > 0 ? ((oben.steuerSumme - roh.steuerSumme) / GRENZ_DELTA) * 100 : 0;

    const hinweise = [...sv.hinweise];
    if (e.steuerklasse === 5 || e.steuerklasse === 6) {
        hinweise.push(
            'In den Steuerklassen V und VI ist der Lohnsteuerabzug bewusst hoch. Die endgültige ' +
                'Steuer ergibt sich erst aus der Einkommensteuerveranlagung; häufig entsteht eine Erstattung.'
        );
    }
    if (e.steuerklasse === 3) {
        hinweise.push(
            'Steuerklasse III führt zu einem niedrigen laufenden Abzug. Bei der Kombination III/V ' +
                'besteht Pflicht zur Einkommensteuererklärung; Nachzahlungen sind möglich.'
        );
    }
    if (e.kirchensteuerKappungProzent) {
        hinweise.push(KIRCHENSTEUER.kappung.hinweis);
    }
    if (stand.jahr > PAP_META.jahr && stand.jahr === RECHTSSTAND_GELTEND.jahr) {
        hinweise.push(UEBERGANG_LOHNSTEUER_HINWEIS);
    }
    if (e.faktor !== undefined) {
        hinweise.push('Faktorverfahren: angesetzt ist der eingegebene Faktor laut Finanzamt (§ 39f EStG).');
    }
    if (geldwerterVorteil > 0) {
        hinweise.push('Der geldwerte Vorteil erhöht Steuer- und Beitragsbemessung und wird nicht ausgezahlt.');
    }
    if (e.vollrente) {
        hinweise.push('Vollrente: ermäßigter Krankenversicherungssatz ohne Krankengeldanspruch (§ 243 SGB V). Die Rente selbst und ihre Besteuerung sind nicht enthalten.');
    }
    if (e.regelaltersgrenzeErreicht) {
        hinweise.push('Ab der Regelaltersgrenze entfällt dein Beitrag zur Arbeitslosenversicherung; mit Vollrente auch dein Rentenbeitrag. Der Arbeitgeberanteil bleibt.');
    }
    if (e.aktivrente) {
        hinweise.push(
            `Aktivrente (§ 3 Nr. 21 EStG): Bis ${stand.sv.aktivrenteFreibetrag.wert.toLocaleString('de-DE')} € Lohn im Jahr sind steuerfrei, nicht beitragsfrei. ` +
                'Vereinfachung: Jahresbetrag statt monatsweiser Prüfung; die Vorsorgepauschale wird nur aus dem steuerpflichtigen Teil berechnet.' +
                (e.steuerklasse === 6 ? ' In Steuerklasse VI nur mit Bestätigung gegenüber dem Arbeitgeber.' : '')
        );
    }

    return {
        brutto: r2(bruttoGesamt - geldwerterVorteil),
        geldwerterVorteil,
        aktivrenteSteuerfrei: roh.aktivrenteSteuerfrei,
        entgeltpunkte: entgeltpunkteFuer(e),
        ...(sv.art === 'minijob' ? { minijob: { rvBefreit: e.minijobRvBefreiung ?? true } } : {}),
        steuern: {
            lohnsteuer: roh.lohnsteuer,
            soli: roh.soli,
            kirchensteuer: roh.kirchensteuer,
            lohnsteuerSonstigeBezuege: roh.lstSonst,
            soliSonstigeBezuege: roh.soliSonst,
            kirchensteuerSonstigeBezuege: roh.kirchensteuerSonst,
            summe: roh.steuerSumme,
        },
        sozialabgaben: {
            rv: sv.arbeitnehmer.rv,
            av: sv.arbeitnehmer.av,
            kv: sv.arbeitnehmer.kv,
            pv: sv.arbeitnehmer.pv,
            summe: sv.arbeitnehmer.summe,
            art: sv.art,
            saetze: sv.saetzeArbeitnehmer,
        },
        arbeitgeber: {
            rv: sv.arbeitgeber.rv,
            av: sv.arbeitgeber.av,
            kv: sv.arbeitgeber.kv,
            pv: sv.arbeitgeber.pv,
            summe: sv.arbeitgeber.summe,
            gesamtkosten: r2(bruttoGesamt + sv.arbeitgeber.summe),
        },
        netto: { jahr: netto, monat: r2(netto / 12) },
        quoten: {
            abgabenquote: bruttoGesamt > 0 ? r2(((roh.steuerSumme + sv.arbeitnehmer.summe) / bruttoGesamt) * 100) : 0,
            steuerquote: bruttoGesamt > 0 ? r2((roh.steuerSumme / bruttoGesamt) * 100) : 0,
            sozialabgabenquote: bruttoGesamt > 0 ? r2((sv.arbeitnehmer.summe / bruttoGesamt) * 100) : 0,
            grenzabgabenquote: r2(grenzabgabenquote),
            grenzsteuerquote: r2(grenzsteuerquote),
        },
        rechtsstand: {
            id: stand.id,
            bezeichnung: stand.bezeichnung,
            rechtsstatus: stand.rechtsstatus,
            jahr: stand.jahr,
        },
        hinweise,
    };
}

/** Jahresarbeitsentgeltgrenze des aktiven Rechtsstands. */
export function jaeg(szenarioId?: string | null): number {
    return standVon({ szenarioId }).sv.jaeg.wert;
}

export { SV_2026 };
