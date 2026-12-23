import { Parameter, Quelle, Rechtsstatus } from './typen';
import { runden } from '../runden';
import {
    SV_2026,
    SV_2027,
    SV_2027_ENTWURF,
    SVBEZGRV_2027,
    PNOG_ENTWURF,
    PNOG_BESCHLUSS,
    SvParameter,
} from './sozialversicherung';
import { REFORM_2027_QUELLE } from './reform2027';
import type { SvSaetze } from '../sozialabgaben';

/**
 * Rechtsstände und Zukunftsszenarien
 * ==================================
 *
 * Ein "Rechtsstand" ist ein vollstaendiger Parametersatz mit einem
 * ausgewiesenen rechtlichen Status. Die Oberflaeche zeigt diesen Status
 * sichtbar an; alles unterhalb von `geltendes_recht` wird als unsicher
 * gekennzeichnet.
 *
 * WICHTIG FUER AKTUALISIERUNGEN
 * -----------------------------
 * Politische Ankuendigungen werden hier NICHT als kuenftige Rechtslage
 * abgebildet. Wenn ein Vorhaben nicht quantifizierbar ist, wird es unter
 * `nichtModelliert` benannt statt geschaetzt.
 *
 * Siehe docs/wissensspeicher/reformmonitor.md
 */

const RVB_2025: Quelle = {
    herausgeber: 'Bundesregierung / BMAS',
    titel: 'Rentenversicherungsbericht 2025',
    fundstelle: 'BT-Drs. 21/3080, Übersicht B 2.1 (Beitragssätze 2025-2039, neun Modellvarianten)',
    url: 'https://dserver.bundestag.de/btd/21/030/2103080.pdf',
    stand: '2025-11-26',
};

const GKV_LUECKE_2027: Quelle = {
    herausgeber: 'IGES-Institut / BMG',
    titel: 'Finanzlücke der GKV 2027 und GKV-Beitragssatzstabilisierungsgesetz',
    fundstelle:
        'IGES: 11,8 Mrd. EUR ungedeckter Bedarf 2027 (rund +0,6 Punkte); BMG-Kabinettsentwurf: bis 15 Mrd. EUR (rund +0,75 Punkte)',
    stand: '2026-06-01',
};

const KOALITIONSAUSSCHUSS_2026: Quelle = {
    herausgeber: 'Koalitionsausschuss CDU/CSU und SPD',
    titel: 'Beschluss zur Einkommensteuerreform 2027',
    fundstelle:
        'Beschluss vom 01.07.2026: Entlastungsvolumen rund 10 Mrd. EUR/Jahr, Anhebung von ' +
        'Grundfreibetrag, Kinderfreibetrag, Kindergeld und Arbeitnehmer-Pauschbetrag, Abflachung ' +
        'der zweiten Progressionszone; Reichensteuersatz 45 % bereits ab 250.000 EUR, neue Stufe ' +
        '47 % ab 280.000 EUR; Minijob-Pauschsteuer 2 % auf 5 %',
    stand: '2026-07-01',
};

export interface Annahme {
    text: string;
    rechtsstatus: Rechtsstatus;
    quelle: Quelle;
}

export interface Rechtsstand {
    id: string;
    bezeichnung: string;
    /** Kurzlabel fuer Buttons und Chips. */
    kurz: string;
    jahr: number;
    rechtsstatus: Rechtsstatus;
    beschreibung: string;
    sv: SvParameter;
    svUeberschreibungen?: Partial<Omit<SvSaetze, 'kvZusatz'>> & { kvZusatz?: number };
    /** Multiplikator auf Lohnsteuer und Soli. Nur fuer eigene Annahmen. */
    steuerfaktor?: number;
    annahmen: Annahme[];
    /** Was dieses Szenario bewusst NICHT abbildet. */
    nichtModelliert: string[];
}

/**
 * Leitet einen Parametersatz kuenftiger Jahre ab: Beitragsbemessungsgrenzen
 * und Durchschnittsentgelt wachsen mit der unterstellten Lohnentwicklung.
 * Diese Fortschreibung ist eine eigene Annahme und wird so gekennzeichnet.
 */
function fortgeschrieben(
    basis: SvParameter,
    jahr: number,
    lohnwachstumProzentProJahr: number
): SvParameter {
    const jahre = jahr - basis.jahr;
    const faktor = Math.pow(1 + lohnwachstumProzentProJahr / 100, jahre);
    const skaliere = (p: Parameter<number>, rundeAuf: number): Parameter<number> => ({
        ...p,
        wert: Math.round((p.wert * faktor) / rundeAuf) * rundeAuf,
        rechtsstatus: 'eigene_annahme',
        belastbarkeit: 'hergeleitet',
        gueltigAb: jahr,
        hinweis:
            `Fortgeschrieben aus ${basis.jahr} mit ${lohnwachstumProzentProJahr} % Lohnwachstum p. a. ` +
            `Die tatsächlichen Werte legt die Sozialversicherungsrechengrößen-Verordnung jeweils ` +
            `im Herbst des Vorjahres fest.`,
    });

    return {
        ...basis,
        jahr,
        bbgRvAv: skaliere(basis.bbgRvAv, 600),
        bbgKv: skaliere(basis.bbgKv, 450),
        bbgPv: skaliere(basis.bbgPv, 450),
        jaeg: skaliere(basis.jaeg, 450),
        durchschnittsentgelt: skaliere(basis.durchschnittsentgelt, 1),
    };
}

/** Kinderlosenzuschlag der Fernszenarien: mindestens der beschlossene Satz des PNOG. */
const PNOG_ZUSCHLAG = SV_2027_ENTWURF.pvZuschlagKinderlose.wert;

/**
 * Werte, die das Gesetz an die Beitragssätze koppelt, aus den Sätzen des
 * Szenarios ableiten: Minijob-Pauschale der Krankenversicherung (§ 249b SGB V)
 * und Faktor F (§ 20 Abs. 2a SGB IV in der Fassung ab 2027).
 */
function mitFernWerten(
    p: SvParameter,
    s: { rvSatz: number; avSatz: number; kvZusatz: number; pvSatz: number }
): SvParameter {
    const kv = p.kvAllgemein.wert + s.kvZusatz;
    const faktorF = (kv + p.minijobRvPauschaleAg.wert) / (s.rvSatz + s.avSatz + kv + s.pvSatz);
    const abgeleitet = (basis: Parameter<number>, wert: number): Parameter<number> => ({
        ...basis,
        wert,
        rechtsstatus: 'eigene_annahme',
        belastbarkeit: 'hergeleitet',
        gueltigAb: p.jahr,
        hinweis: 'Nach der Formel des geltenden Rechts aus den Beitragssätzen des Szenarios abgeleitet.',
    });
    return {
        ...p,
        minijobKvPauschaleAg: abgeleitet(p.minijobKvPauschaleAg, runden(kv, 4)),
        faktorF: abgeleitet(p.faktorF, runden(faktorF, 4)),
    };
}

/** Annahmen, die für alle Fernszenarien gelten. */
const FERN_ANNAHMEN: Annahme[] = [
    {
        text: 'Zuschlag für Kinderlose mindestens 0,9 Punkte: Das beschlossene, noch nicht verkündete Pflegeneuordnungsgesetz wird fortgeschrieben. Dass das PNOG ab 2028 den Pflegesatz in den Zähler des Faktors F einrechnet (Art. 4), ist nicht modelliert.',
        rechtsstatus: 'eigene_annahme',
        quelle: PNOG_BESCHLUSS,
    },
];

/** Durchschnittliche Lohnentwicklung der letzten Jahre, als Fortschreibungsbasis. */
const LOHNWACHSTUM_ANNAHME = 4.0;

// ---------------------------------------------------------------------------
// S0 - Geltendes Recht (nur Verkündetes)
// ---------------------------------------------------------------------------

/**
 * Übergangsregelung des BMF für den Lohnsteuerabzug ab Januar 2027. Keine Zahl,
 * sondern Rechtsstand: Solange die Programmablaufpläne 2027 nicht bekannt
 * gemacht sind, gilt der PAP 2026 weiter.
 */
export const BMF_UEBERGANG_LSTABZUG_2027: Quelle = {
    herausgeber: 'Bundesministerium der Finanzen',
    titel: 'Berechnung bzw. Ermittlung der Lohnsteuer ab Januar 2027 (BMF-Schreiben vom 04.12.2026)',
    fundstelle:
        'GZ IV C 5 - S 2361/00025/017/034: Arbeitgeber berechnen die Lohnsteuer bis zu einem noch zu bestimmenden ' +
        'Zeitpunkt nach Bekanntmachung der Programmablaufpläne 2027 nach den Programmablaufplänen 2026; ' +
        'danach in der Regel Korrektur nach § 41c EStG',
    url: 'https://www.bundesfinanzministerium.de/Content/DE/Downloads/Steuern/Steuerarten/Lohnsteuer/Programmablaufplan/2026-12-04-berechnung-ermittlung-LSt-ab-Januar-2027.pdf?__blob=publicationFile&v=3',
    stand: '2026-12-04',
};

/** Der Übergangshinweis, wortgleich in Rechtsstand und Ergebnis. */
export const UEBERGANG_LOHNSTEUER_HINWEIS =
    'Die Lohnsteuer wird nach dem amtlichen Programmablaufplan 2026 berechnet: Er gilt laut BMF-Schreiben vom ' +
    '04.12.2026 ab Januar 2027 vorläufig weiter. Nach Bekanntmachung des Plans 2027 wird der Abzug in der Regel ' +
    'rückwirkend korrigiert (§ 41c EStG). Die Rechengrößen 2027 fließen noch nicht in die steuerliche ' +
    'Vorsorgepauschale ein.';

const NICHT_IN_2027 = [
    UEBERGANG_LOHNSTEUER_HINWEIS,
    'Die Einkommensteuerreform 2027 (Kabinettsbeschluss 02.09.2026): Bundestag und Bundesrat müssen noch zustimmen, ' +
        'die geplanten Beträge sind nicht eingerechnet.',
    'Die besonderen Versicherungspflichtgrenzen für privat versicherte Bestandsfälle nach § 6 Abs. 7 und 8 SGB V; ' +
        'angezeigt wird die allgemeine Grenze nach Abs. 6.',
];

export const RECHTSSTAND_GELTEND: Rechtsstand = {
    id: '2027',
    bezeichnung: 'Rechtsstand 2027 (gültig ab 01.01.2027)',
    kurz: '2027',
    jahr: 2027,
    rechtsstatus: 'geltendes_recht',
    beschreibung:
        'Verkündetes Recht für 2027 (Stand 23.12.2026): Sozialversicherungsrechengrößen-Verordnung 2027, gesetzliche ' +
        'Beitragssätze und der amtliche Programmablaufplan 2026, der laut BMF vorläufig weiter gilt. ' +
        'Die beschlossene Pflegereform ist noch nicht verkündet und deshalb nicht enthalten.',
    sv: SV_2027,
    annahmen: [
        {
            text: `Beitragsbemessungsgrenzen: Rente/Arbeitslosigkeit ${SV_2027.bbgRvAv.wert.toLocaleString('de-DE')} €/Jahr, Krankenversicherung ${SV_2027.bbgKv.wert.toLocaleString('de-DE')} €/Jahr, Pflege ${SV_2027.bbgPv.wert.toLocaleString('de-DE')} €/Jahr.`,
            rechtsstatus: 'geltendes_recht',
            quelle: SVBEZGRV_2027,
        },
        {
            text: UEBERGANG_LOHNSTEUER_HINWEIS,
            rechtsstatus: 'geltendes_recht',
            quelle: BMF_UEBERGANG_LSTABZUG_2027,
        },
    ],
    nichtModelliert: NICHT_IN_2027,
};

export const RECHTSSTAND_2026: Rechtsstand = {
    id: '2026',
    bezeichnung: 'Rechtsstand 2026 (bis 31.12.2026)',
    kurz: '2026',
    jahr: 2026,
    rechtsstatus: 'geltendes_recht',
    beschreibung:
        'Rechtslage 2026: amtlicher Programmablaufplan des BMF, Sozialversicherungsrechengrößen-Verordnung 2026 ' +
        'und die gesetzlichen Beitragssätze.',
    sv: SV_2026,
    annahmen: [],
    nichtModelliert: [],
};

// ---------------------------------------------------------------------------
// S1 - 2027 mit der beschlossenen Pflegereform
// ---------------------------------------------------------------------------

/** Die ID `2027-entwurf` bleibt aus Kompatibilität der öffentlichen Schnittstelle. */
export const RECHTSSTAND_2027: Rechtsstand = {
    id: '2027-entwurf',
    bezeichnung: '2027 mit Pflegereform (beschlossen, noch nicht verkündet)',
    kurz: '2027 + Pflege',
    jahr: 2027,
    rechtsstatus: 'beschlossen',
    beschreibung:
        'Rechtsstand 2027 zuzüglich des Pflegeneuordnungsgesetzes (Bundestag 11.12.2026, Bundesrat 18.12.2026, ' +
        'Verkündung nicht belegt): höherer Zuschlag für Kinderlose und höhere Beitragsbemessungsgrenze der Pflege.',
    sv: SV_2027_ENTWURF,
    annahmen: [
        {
            text: 'Zuschlag für Kinderlose in der Pflegeversicherung steigt von 0,6 auf 0,9 Punkte.',
            rechtsstatus: 'beschlossen',
            quelle: PNOG_BESCHLUSS,
        },
        {
            text: `Pflege-Beitragsbemessungsgrenze ${SV_2027_ENTWURF.bbgPv.wert.toLocaleString('de-DE')} €/Jahr (wie Krankenversicherung).`,
            rechtsstatus: 'beschlossen',
            quelle: PNOG_BESCHLUSS,
        },
    ],
    nichtModelliert: NICHT_IN_2027,
};

// ---------------------------------------------------------------------------
// S2/S3 - Amtliche Vorausberechnungen
// ---------------------------------------------------------------------------

function projektion(
    id: string,
    jahr: number,
    rvVariante: { mittel: number; min: number; max: number },
    kvZusatz: number,
    pvSatz: number,
    kvBegruendung: string
): Rechtsstand {
    return {
        id,
        bezeichnung: `Amtliche Vorausberechnung ${jahr}`,
        kurz: String(jahr),
        jahr,
        rechtsstatus: 'amtliche_projektion',
        beschreibung:
            `Beitragssätze aus der mittleren Variante des Rentenversicherungsberichts 2025. ` +
            `Über alle neun Modellvarianten reicht die Spanne ${jahr} von ` +
            `${rvVariante.min.toLocaleString('de-DE', { minimumFractionDigits: 1 })} % bis ` +
            `${rvVariante.max.toLocaleString('de-DE', { minimumFractionDigits: 1 })} %.`,
        sv: mitFernWerten(
            fortgeschrieben(SV_2027, jahr, LOHNWACHSTUM_ANNAHME),
            { rvSatz: rvVariante.mittel / 100, avSatz: 0.026, kvZusatz: kvZusatz / 100, pvSatz: pvSatz / 100 }
        ),
        svUeberschreibungen: {
            rvSatz: rvVariante.mittel / 100,
            avSatz: 0.026,
            kvZusatz: kvZusatz / 100,
            pvSatz: pvSatz / 100,
            pvZuschlagKinderlose: PNOG_ZUSCHLAG,
        },
        annahmen: [
            ...FERN_ANNAHMEN,
            {
                text: `Rentenbeitrag ${rvVariante.mittel.toLocaleString('de-DE', { minimumFractionDigits: 1 })} % (mittlere Variante; Spanne ${rvVariante.min.toLocaleString('de-DE', { minimumFractionDigits: 1 })}–${rvVariante.max.toLocaleString('de-DE', { minimumFractionDigits: 1 })} %).`,
                rechtsstatus: 'amtliche_projektion',
                quelle: RVB_2025,
            },
            {
                text: kvBegruendung,
                rechtsstatus: 'eigene_annahme',
                quelle: GKV_LUECKE_2027,
            },
            {
                text: `Pflegebeitrag ${pvSatz.toLocaleString('de-DE', { minimumFractionDigits: 1 })} %. Für die Pflegeversicherung gibt es keine amtliche Langfristvorausberechnung; der Wert ist eine Fortschreibung des bisherigen Anstiegs.`,
                rechtsstatus: 'eigene_annahme',
                quelle: PNOG_ENTWURF,
            },
        ],
        nichtModelliert: [
            'Änderungen am Einkommensteuertarif. Der Tarif wird regelmäßig an die Inflation ' +
                'angepasst; ohne diese Anpassung würde die Belastung deutlich höher ausfallen als hier gezeigt.',
            'Strukturreformen auf der Leistungsseite von Renten-, Kranken- und Pflegeversicherung.',
        ],
    };
}

export const RECHTSSTAND_2030 = projektion(
    '2030-projektion',
    2030,
    { mittel: 20.1, min: 19.8, max: 20.4 },
    4.5,
    4.2,
    'Zusatzbeitrag 4,5 %: Fortschreibung der für 2027 prognostizierten Lücke ohne strukturelle Gegenmaßnahmen.'
);

export const RECHTSSTAND_2035 = projektion(
    '2035-projektion',
    2035,
    { mittel: 21.0, min: 20.6, max: 21.4 },
    5.5,
    4.8,
    'Zusatzbeitrag 5,5 %: Fortschreibung des demografiebedingten Ausgabenanstiegs.'
);

export const RECHTSSTAND_2039 = projektion(
    '2039-projektion',
    2039,
    { mittel: 21.2, min: 20.7, max: 21.6 },
    6.0,
    5.2,
    'Zusatzbeitrag 6,0 %: Ende des Vorausberechnungszeitraums des Rentenversicherungsberichts.'
);

// ---------------------------------------------------------------------------
// S5 - Belastungsstress (ausdrueckliche eigene Annahme)
// ---------------------------------------------------------------------------

export const RECHTSSTAND_STRESS: Rechtsstand = {
    id: 'stress',
    bezeichnung: 'Belastungsszenario (eigene Annahme)',
    kurz: 'Stress',
    jahr: 2035,
    rechtsstatus: 'eigene_annahme',
    beschreibung:
        'Bewusst pessimistischer Rand: Alle Beitragssätze am oberen Ende oder darüber, ' +
        'zusätzlich ein Steueraufschlag von 10 %. Dieses Szenario ist KEINE Prognose. Der ' +
        'Rentenbeitrag liegt hier oberhalb der gesamten amtlichen Bandbreite.',
    sv: mitFernWerten(fortgeschrieben(SV_2027, 2035, 2.5), { rvSatz: 0.222, avSatz: 0.03, kvZusatz: 0.07, pvSatz: 0.06 }),
    svUeberschreibungen: {
        rvSatz: 0.222,
        avSatz: 0.03,
        kvZusatz: 0.07,
        pvSatz: 0.06,
        pvZuschlagKinderlose: PNOG_ZUSCHLAG,
    },
    steuerfaktor: 1.1,
    annahmen: [
        ...FERN_ANNAHMEN,
        {
            text: 'Rentenbeitrag 22,2 % - oberhalb der amtlichen Spanne von 20,6 bis 21,4 % für 2035.',
            rechtsstatus: 'eigene_annahme',
            quelle: RVB_2025,
        },
        {
            text: 'Zusatzbeitrag 7,0 % und Pflegebeitrag 6,0 % ohne strukturelle Reformen.',
            rechtsstatus: 'eigene_annahme',
            quelle: GKV_LUECKE_2027,
        },
        {
            text: 'Steuerbelastung pauschal 10 % höher. Grober Platzhalter, kein Tarifmodell.',
            rechtsstatus: 'eigene_annahme',
            quelle: KOALITIONSAUSSCHUSS_2026,
        },
        {
            text: 'Bemessungsgrenzen nur mit 2,5 % p. a. fortgeschrieben (schwache Lohnentwicklung).',
            rechtsstatus: 'eigene_annahme',
            quelle: RVB_2025,
        },
    ],
    nichtModelliert: [
        'Jede Form von Entlastung. Die tatsächliche Politik der letzten Jahrzehnte hat den Tarif ' +
            'regelmäßig an die Inflation angepasst; dieses Szenario unterstellt das Gegenteil.',
    ],
};

export const RECHTSSTAENDE: Rechtsstand[] = [
    RECHTSSTAND_GELTEND,
    RECHTSSTAND_2026,
    RECHTSSTAND_2027,
    RECHTSSTAND_2030,
    RECHTSSTAND_2035,
    RECHTSSTAND_2039,
    RECHTSSTAND_STRESS,
];

export function rechtsstandFuer(id: string): Rechtsstand {
    return RECHTSSTAENDE.find((r) => r.id === id) ?? RECHTSSTAND_GELTEND;
}

export const KOALITIONSAUSSCHUSS_QUELLE = KOALITIONSAUSSCHUSS_2026;
export { REFORM_2027_QUELLE };
