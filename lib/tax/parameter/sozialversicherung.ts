import { Parameter, Quelle, belegt } from './typen';

/**
 * Sozialversicherungsparameter
 * ============================
 *
 * Alle Werte mit Herkunft. Beim Jahreswechsel wird ausschliesslich diese
 * Datei angefasst - siehe docs/wissensspeicher/runbook-jahreswechsel.md.
 */

const SVBEZGRV_2026: Quelle = {
    herausgeber: 'Bundesregierung',
    titel: 'Verordnung über maßgebende Rechengrößen der Sozialversicherung für 2026 (SVBezGrV 2026)',
    fundstelle: 'BGBl. 2025 I, verkündet am 26.11.2025, in Kraft seit 01.01.2026',
    url: 'https://www.gesetze-im-internet.de/svbezgrv_2026/BJNR1160A0025.html',
    stand: '2026-01-01',
};

const BMG_ZUSATZBEITRAG_2026: Quelle = {
    herausgeber: 'Bundesministerium für Gesundheit',
    titel: 'Bekanntmachung des durchschnittlichen Zusatzbeitragssatzes für 2026',
    fundstelle: '§ 242a SGB V',
    url: 'https://www.bundesgesundheitsministerium.de/beitraege',
    stand: '2025-11-01',
};

const SGB_SAETZE: Quelle = {
    herausgeber: 'Gesetzgeber',
    titel: 'Beitragssätze der Sozialversicherung',
    fundstelle: '§ 157 SGB VI (RV), § 341 SGB III (AV), § 241 SGB V (KV), § 55 SGB XI (PV)',
    stand: '2026-01-01',
};

const BMAS_UEBERGANGSBEREICH_2026: Quelle = {
    herausgeber: 'Bundesministerium für Arbeit und Soziales',
    titel: 'Faktor F für den Übergangsbereich 2026',
    fundstelle: '§ 20 Abs. 2a SGB IV; Faktor F = 28 % / Gesamtsozialversicherungsbeitragssatz',
    stand: '2026-01-01',
};

export interface SvParameter {
    jahr: number;
    /** Beitragsbemessungsgrenze Renten-/Arbeitslosenversicherung, Euro/Jahr. */
    bbgRvAv: Parameter<number>;
    /** Beitragsbemessungsgrenze Krankenversicherung, Euro/Jahr. */
    bbgKv: Parameter<number>;
    /** Beitragsbemessungsgrenze Pflegeversicherung, Euro/Jahr. */
    bbgPv: Parameter<number>;
    /** Jahresarbeitsentgeltgrenze (Versicherungspflichtgrenze GKV), Euro/Jahr. */
    jaeg: Parameter<number>;
    /** Vorläufiges Durchschnittsentgelt der Rentenversicherung, Euro/Jahr. */
    durchschnittsentgelt: Parameter<number>;
    /** Beitragssatz Rentenversicherung, gesamt. */
    rvSatz: Parameter<number>;
    /** Beitragssatz Arbeitslosenversicherung, gesamt. */
    avSatz: Parameter<number>;
    /** Allgemeiner Beitragssatz Krankenversicherung, gesamt. */
    kvAllgemein: Parameter<number>;
    /** Durchschnittlicher Zusatzbeitrag Krankenversicherung, gesamt. */
    kvZusatzDurchschnitt: Parameter<number>;
    /** Allgemeiner Beitragssatz Pflegeversicherung, gesamt. */
    pvSatz: Parameter<number>;
    /** Zuschlag für Kinderlose, allein vom Arbeitnehmer zu tragen. */
    pvZuschlagKinderlose: Parameter<number>;
    /** Abschlag je Kind ab dem 2. bis 5. Kind, allein beim Arbeitnehmer. */
    pvAbschlagJeKind: Parameter<number>;
    /** Arbeitgeberanteil Pflegeversicherung in Sachsen (Buß- und Bettag). */
    pvArbeitgeberSachsen: Parameter<number>;
    /** Geringfügigkeitsgrenze (Minijob), Euro/Monat. */
    geringfuegigkeitsgrenze: Parameter<number>;
    /** Obere Grenze des Übergangsbereichs, Euro/Monat. */
    uebergangsbereichObergrenze: Parameter<number>;
    /** Faktor F des Übergangsbereichs. */
    faktorF: Parameter<number>;
    /** Gesetzlicher Mindestlohn, Euro/Stunde. */
    mindestlohn: Parameter<number>;
}

export const SV_2026: SvParameter = {
    jahr: 2026,
    bbgRvAv: belegt(101_400, SVBEZGRV_2026, 2026, { einheit: 'EUR/Jahr' }),
    bbgKv: belegt(69_750, SVBEZGRV_2026, 2026, { einheit: 'EUR/Jahr' }),
    bbgPv: belegt(69_750, SVBEZGRV_2026, 2026, { einheit: 'EUR/Jahr' }),
    jaeg: belegt(77_400, SVBEZGRV_2026, 2026, { einheit: 'EUR/Jahr' }),
    durchschnittsentgelt: belegt(51_944, SVBEZGRV_2026, 2026, {
        einheit: 'EUR/Jahr',
        hinweis: 'Vorläufiges Durchschnittsentgelt der allgemeinen Rentenversicherung.',
    }),
    rvSatz: belegt(0.186, SGB_SAETZE, 2018),
    avSatz: belegt(0.026, SGB_SAETZE, 2023),
    kvAllgemein: belegt(0.146, SGB_SAETZE, 2015),
    kvZusatzDurchschnitt: belegt(0.029, BMG_ZUSATZBEITRAG_2026, 2026, {
        hinweis:
            'Rechnerischer Durchschnittswert nach § 242a SGB V. Der tatsächlich gewichtete ' +
            'Durchschnitt der Kassen lag im Januar 2026 höher (rund 3,1 %). Der eigene ' +
            'Kassenbeitrag kann deutlich abweichen und ist im Rechner eingebbar.',
    }),
    pvSatz: belegt(0.036, SGB_SAETZE, 2025),
    pvZuschlagKinderlose: belegt(0.006, SGB_SAETZE, 2023, {
        hinweis: 'Ab dem 24. Lebensjahr, allein vom Arbeitnehmer zu tragen.',
    }),
    pvAbschlagJeKind: belegt(0.0025, SGB_SAETZE, 2023, {
        hinweis: 'Ab dem 2. bis zum 5. Kind unter 25 Jahren, also maximal 4 Abschläge.',
    }),
    pvArbeitgeberSachsen: belegt(0.013, SGB_SAETZE, 2025, {
        hinweis:
            'In Sachsen wurde der Buß- und Bettag nicht abgeschafft; der Arbeitgeberanteil ist ' +
            'deshalb um 0,5 Punkte niedriger, der Arbeitnehmeranteil entsprechend höher.',
    }),
    geringfuegigkeitsgrenze: belegt(603, BMAS_UEBERGANGSBEREICH_2026, 2026, {
        einheit: 'EUR/Monat',
        hinweis: 'Dynamisch: Mindestlohn × 130 / 3, aufgerundet. 13,90 × 130 / 3 = 603.',
    }),
    uebergangsbereichObergrenze: belegt(2_000, BMAS_UEBERGANGSBEREICH_2026, 2023, {
        einheit: 'EUR/Monat',
    }),
    faktorF: belegt(0.6619, BMAS_UEBERGANGSBEREICH_2026, 2026, {
        hinweis: '28 % / 42,3 % Gesamtsozialversicherungsbeitragssatz = 0,6619.',
    }),
    mindestlohn: belegt(13.9, {
        herausgeber: 'Bundesministerium für Arbeit und Soziales',
        titel: 'Fünfte Mindestlohnanpassungsverordnung (MiLoAV 5)',
        fundstelle: 'Kabinettsbeschluss 29.10.2025, gültig ab 01.01.2026; ab 01.01.2027: 14,60 EUR',
        url: 'https://www.bmas.de/DE/Service/Gesetze-und-Gesetzesvorhaben/fuenfte-mindestlohnanpassungsverordnung-milov5.html',
        stand: '2026-01-01',
    }, 2026, { einheit: 'EUR/Stunde' }),
};

/** Frühere Entwurfsquelle (BMAS-Tabelle); ersetzt durch den Bundesratsbeschluss. */
export const SVBEZGRV_2027_ENTWURF: Quelle = {
    herausgeber: 'Bundesministerium für Arbeit und Soziales',
    titel: 'Referentenentwurf zur Sozialversicherungsrechengrößen-Verordnung 2027',
    fundstelle: 'BMAS-Tabelle vom 21.09.2026',
    url: 'https://www.bmas.de/DE/Service/Presse/Meldungen/2026/referentenentwurf-zur-sozialversicherungsrechengroessen-verordnung-2027.html',
    stand: '2026-09-21',
};

/**
 * Bundesratsbeschluss zur SVBezGrV 2027. Verkündung im BGBl. am 10.12.2026
 * nicht belegt (Drucksache trägt noch Platzhalter) - daher nicht `geltendes_recht`.
 */
export const SVBEZGRV_2027: Quelle = {
    herausgeber: 'Bundesrat / Bundesregierung',
    titel: 'Sozialversicherungsrechengrößen-Verordnung 2027 (Kabinett 07.10.2026)',
    fundstelle: 'BR-Drs. 576/26 (Beschluss): Zustimmung des Bundesrates am 20.11.2026, 1070. Sitzung; BGBl.-Fundstelle noch offen',
    url: 'https://dserver.bundestag.de/brd/2026/0576-26B.pdf',
    stand: '2026-11-20',
};

export const PNOG_ENTWURF: Quelle = {
    herausgeber: 'Bundesministerium für Gesundheit',
    titel: 'Referentenentwurf Pflegeneuordnungsgesetz (PNOG)',
    fundstelle: 'Fassung vom 05.06.2026, Artikel 1 Nr. 48, § 55 Abs. 2 und 3 SGB XI (S. 46)',
    url: 'https://www.bundesgesundheitsministerium.de/fileadmin/Dateien/3_Downloads/Gesetze_und_Verordnungen/GuV/P/RefE-Pflegeneuordnungsgesetz_PNOG.pdf',
    stand: '2026-06-05',
};

export const PNOG_REGIERUNGSENTWURF: Quelle = {
    herausgeber: 'Bundesministerium für Gesundheit',
    titel: 'Kabinettsbeschluss Pflegeneuordnungsgesetz (PNOG)',
    fundstelle: 'Kabinett 30.09.2026: Kinderlosenzuschlag ab 01.01.2027 von 0,6 auf 0,9 Punkte; Bundestag: erste Lesung, nicht beschlossen',
    url: 'https://www.bundesgesundheitsministerium.de/presse/pressemitteilungen/kabinett-beschliesst-pflegeneuordnungsgesetz',
    stand: '2026-09-30',
};

const BMG_ZUSATZBEITRAG_2027: Quelle = {
    herausgeber: 'Bundesministerium für Gesundheit',
    titel: 'Durchschnittlicher Zusatzbeitragssatz 2027 (Pressemitteilung)',
    fundstelle: 'Festlegung 30.10.2026 nach Schätzerkreis vom 14.10.2026; Bundesanzeiger-Fundstelle nicht belegt; § 242a SGB V',
    url: 'https://www.bundesgesundheitsministerium.de/presse/pressemitteilungen/zusatzbeitragssatz-gkv-2027-festgelegt',
    stand: '2026-10-30',
};

const RVB_2025_QUELLE: Quelle = {
    herausgeber: 'Bundesregierung / BMAS',
    titel: 'Rentenversicherungsbericht 2025',
    fundstelle: 'BT-Drs. 21/3080, Übersicht B 2.1: 18,6 % im Jahr 2027 (mittlere Variante)',
    url: 'https://dserver.bundestag.de/btd/21/030/2103080.pdf',
    stand: '2025-11-26',
};

const MILOAV5_2027: Quelle = {
    herausgeber: 'Bundesministerium für Arbeit und Soziales',
    titel: 'Fünfte Mindestlohnanpassungsverordnung (MiLoAV 5)',
    fundstelle: 'Mindestlohn 14,60 EUR ab 01.01.2027; Minijobgrenze nach § 8 Abs. 1a SGB IV',
    url: 'https://www.bmas.de/DE/Service/Gesetze-und-Gesetzesvorhaben/fuenfte-mindestlohnanpassungsverordnung-milov5.html',
    stand: '2025-10-29',
};

/** Rechengrößen aus dem Bundesratsbeschluss: Inhalt feststehend, Verkündung nicht belegt. */
function rechengroesse(wert: number, hinweis?: string): Parameter<number> {
    return belegt(wert, SVBEZGRV_2027, 2027, {
        einheit: 'EUR/Jahr',
        rechtsstatus: 'regierungsentwurf',
        hinweis:
            'Bundesrat hat am 20.11.2026 zugestimmt; Verkündung im BGBl. nicht belegt. ' +
            'Bei Verkündung auf geltendes_recht hochstufen.' + (hinweis ? ' ' + hinweis : ''),
    });
}

/**
 * Sozialversicherung 2027 nach Rechtslage zum 10.12.2026: Rechengrößen laut
 * Bundesratsbeschluss, Sätze nach geltendem Recht. Pflegereform (PNOG) NICHT enthalten.
 */
export const SV_2027: SvParameter = {
    ...SV_2026,
    jahr: 2027,
    bbgRvAv: rechengroesse(106_200),
    bbgKv: rechengroesse(76_500, 'Enthält bereits die zusätzliche Anhebung um 300 EUR monatlich; nicht erneut addieren.'),
    bbgPv: {
        ...rechengroesse(72_900),
        belastbarkeit: 'hergeleitet',
        hinweis:
            'Ohne PNOG gilt für die Pflegeversicherung die Grenze nach § 6 Abs. 7 SGB V (2026: 5.812,50 EUR/Monat = KV-BBG; ' +
            '2027: besondere JAEG 6.075 EUR/Monat = 72.900 EUR/Jahr laut BR-Drs. 576/26). Hergeleitet, nicht wörtlich in der Verordnung. ' +
            'Das PNOG sieht eine Anhebung vor (Regierungsentwurf: um 300 EUR monatlich, angelehnt an die GKV; Betrag nicht belegt).',
    },
    jaeg: rechengroesse(84_150, 'Allgemeine Jahresarbeitsentgeltgrenze nach § 6 Abs. 6 SGB V.'),
    durchschnittsentgelt: rechengroesse(53_452, 'Vorläufiges Durchschnittsentgelt 2027 der allgemeinen Rentenversicherung.'),
    rvSatz: belegt(0.186, RVB_2025_QUELLE, 2027, {
        rechtsstatus: 'amtliche_projektion',
        belastbarkeit: 'hergeleitet',
        hinweis: 'Projektion mittlere Variante; die Beitragssatzverordnung 2027 wurde nicht geprüft. 2026: 18,6 %.',
    }),
    // avSatz, kvAllgemein, pvSatz, pvZuschlagKinderlose (0,6), pvAbschlagJeKind, pvArbeitgeberSachsen: geltendes Recht aus SV_2026 (SGB_SAETZE), unverändert.
    kvZusatzDurchschnitt: belegt(0.029, BMG_ZUSATZBEITRAG_2027, 2027, {
        hinweis: 'Rechnerischer Durchschnitt nach § 242a SGB V; der eigene Kassenbeitrag kann deutlich abweichen.',
    }),
    geringfuegigkeitsgrenze: belegt(633, MILOAV5_2027, 2027, {
        einheit: 'EUR/Monat',
        rechtsstatus: 'verkuendet',
        belastbarkeit: 'hergeleitet',
        hinweis: 'Mindestlohn 14,60 × 130 / 3 = 632,67, aufgerundet auf 633 (§ 8 Abs. 1a SGB IV).',
    }),
    // uebergangsbereichObergrenze 2.000 und faktorF 0,6619 (28 % / 42,3 %; Summe der Sätze 2027 unverändert) wie 2026.
    faktorF: belegt(0.6619, BMAS_UEBERGANGSBEREICH_2026, 2027, {
        belastbarkeit: 'hergeleitet',
        hinweis: '28 % / 42,3 %: RV 18,6 + AV 2,6 + KV 14,6 + Zusatz 2,9 + PV 3,6 = 42,3 %; offizielle Bekanntgabe 2027 nicht geprüft.',
    }),
    // Verordnet für 2027, tritt aber erst am 01.01.2027 in Kraft: verkuendet, nicht geltendes_recht
    // (wie die Annahme im Rechtsstand 2027-entwurf).
    mindestlohn: belegt(14.6, MILOAV5_2027, 2027, { einheit: 'EUR/Stunde', rechtsstatus: 'verkuendet' }),
};

/**
 * Szenario-Parameter `2027-entwurf`: SV_2027 plus Pflegekinderlosenzuschlag
 * nach Regierungsentwurf PNOG (0,9 statt 0,6) wird über svUeberschreibungen gesetzt.
 */
export const SV_2027_ENTWURF: SvParameter = SV_2027;

/** Bequemer Zugriff auf die reinen Werte. */
export function werte(p: SvParameter) {
    return {
        bbgRvAv: p.bbgRvAv.wert,
        bbgKv: p.bbgKv.wert,
        bbgPv: p.bbgPv.wert,
        jaeg: p.jaeg.wert,
        durchschnittsentgelt: p.durchschnittsentgelt.wert,
        rvSatz: p.rvSatz.wert,
        avSatz: p.avSatz.wert,
        kvAllgemein: p.kvAllgemein.wert,
        kvZusatzDurchschnitt: p.kvZusatzDurchschnitt.wert,
        pvSatz: p.pvSatz.wert,
        pvZuschlagKinderlose: p.pvZuschlagKinderlose.wert,
        pvAbschlagJeKind: p.pvAbschlagJeKind.wert,
        pvArbeitgeberSachsen: p.pvArbeitgeberSachsen.wert,
        geringfuegigkeitsgrenze: p.geringfuegigkeitsgrenze.wert,
        uebergangsbereichObergrenze: p.uebergangsbereichObergrenze.wert,
        faktorF: p.faktorF.wert,
        mindestlohn: p.mindestlohn.wert,
    };
}
