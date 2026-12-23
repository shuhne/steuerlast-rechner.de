import { Parameter, Quelle } from './typen';

/**
 * Einkommensteuerreform 2027: geplante Beträge. Kabinettsbeschluss vom
 * 02.09.2026, Bundestag und Bundesrat müssen noch zustimmen.
 *
 * NUR ZUR ANZEIGE. Kein Wert aus dieser Datei darf in eine Berechnung
 * eingehen (AGENTS.md, Regel 4).
 */
export const REFORM_2027_QUELLE: Quelle = {
    herausgeber: 'Bundesregierung',
    titel: 'Einkommensteuerreform 2027',
    fundstelle: 'Kabinettsbeschluss 02.09.2026; Zustimmung von Bundestag und Bundesrat steht aus',
    url: 'https://www.bundesregierung.de/breg-de/aktuelles/einkommensteuerreform-2027-2451192',
    stand: '2026-12-18',
};

function geplant(wert: number, einheit: string): Parameter<number> {
    return { wert, einheit, rechtsstatus: 'regierungsentwurf', belastbarkeit: 'belegt', quelle: REFORM_2027_QUELLE, gueltigAb: 2027 };
}

export const REFORM_2027 = {
    grundfreibetrag: geplant(12_564, 'EUR/Jahr'),
    kindergeld: geplant(267, 'EUR/Monat'),
    /** Heutiger Betrag (geltendes Recht), nur zum Vergleich. */
    kindergeldBisher: { ...geplant(259, 'EUR/Monat'), rechtsstatus: 'geltendes_recht', gueltigAb: 2026 } as Parameter<number>,
    kinderfreibetrag: geplant(10_056, 'EUR/Jahr'),
    arbeitnehmerPauschbetrag: geplant(1_430, 'EUR/Jahr'),
} as const;
