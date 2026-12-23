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
    /** Arbeitgeber-Pauschale Krankenversicherung im Minijob. */
    minijobKvPauschaleAg: Parameter<number>;
    /** Arbeitgeber-Pauschale Rentenversicherung im Minijob. */
    minijobRvPauschaleAg: Parameter<number>;
    /** Ermäßigter Beitragssatz der Krankenversicherung (ohne Krankengeldanspruch). */
    kvErmaessigt: Parameter<number>;
    /** Steuerfreibetrag der Aktivrente, Euro/Jahr. */
    aktivrenteFreibetrag: Parameter<number>;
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
    minijobKvPauschaleAg: belegt(0.13, {
        herausgeber: 'Gesetzgeber',
        titel: 'Pauschalbeitrag des Arbeitgebers zur Krankenversicherung bei geringfügiger Beschäftigung',
        fundstelle: '§ 249b Satz 1 SGB V (Fassung bis 31.12.2026)',
        url: 'https://www.gesetze-im-internet.de/sgb_5/__249b.html',
        stand: '2026-01-01',
    }, 2006, { gueltigBis: 2026 }),
    minijobRvPauschaleAg: belegt(0.15, {
        herausgeber: 'Gesetzgeber',
        titel: 'Arbeitgeberanteil zur Rentenversicherung bei geringfügiger Beschäftigung',
        fundstelle: '§ 172 Abs. 3 SGB VI',
        url: 'https://www.gesetze-im-internet.de/sgb_6/__172.html',
        stand: '2026-01-01',
    }, 2006),
    kvErmaessigt: belegt(0.14, {
        herausgeber: 'Gesetzgeber',
        titel: 'Ermäßigter Beitragssatz der Krankenversicherung',
        fundstelle: '§ 243 SGB V',
        url: 'https://www.gesetze-im-internet.de/sgb_5/__243.html',
        stand: '2026-01-01',
    }, 2015),
    aktivrenteFreibetrag: belegt(24_000, {
        herausgeber: 'Gesetzgeber',
        titel: 'Aktivrentengesetz',
        fundstelle: '§ 3 Nr. 21 EStG, BGBl. 2025 I Nr. 361',
        url: 'https://www.gesetze-im-internet.de/estg/__3.html',
        stand: '2026-01-01',
    }, 2026, { einheit: 'EUR/Jahr' }),
};

export const SVBEZGRV_2027: Quelle = {
    herausgeber: 'Bundesregierung',
    titel: 'Sozialversicherungsrechengrößen-Verordnung 2027 (SVBezGrV 2027)',
    fundstelle: 'BGBl. 2026 I Nr. 387, ausgegeben am 18.12.2026',
    url: 'https://www.recht.bund.de/bgbl/1/2026/387/VO.html',
    stand: '2026-12-18',
};

export const PNOG_ENTWURF: Quelle = {
    herausgeber: 'Bundesministerium für Gesundheit',
    titel: 'Referentenentwurf Pflegeneuordnungsgesetz (PNOG)',
    fundstelle: 'Fassung vom 05.06.2026, Artikel 1 Nr. 48, § 55 Abs. 2 und 3 SGB XI (S. 46)',
    url: 'https://www.bundesgesundheitsministerium.de/fileadmin/Dateien/3_Downloads/Gesetze_und_Verordnungen/GuV/P/RefE-Pflegeneuordnungsgesetz_PNOG.pdf',
    stand: '2026-06-05',
};

/** Verkündung im BGBl. am 23.12.2026 nicht belegt - deshalb nicht im geltenden Recht. */
export const PNOG_BESCHLUSS: Quelle = {
    herausgeber: 'Deutscher Bundestag / Bundesrat',
    titel: 'Pflegeneuordnungsgesetz (PNOG), Gesetzesbeschluss',
    fundstelle: 'Bundestag 11.12.2026, BR-Drs. 727/26, Bundesrat 18.12.2026 ohne Vermittlungsausschuss; Art. 1 Nr. 47; BGBl.-Fundstelle noch offen',
    url: 'https://www.bundesrat.de/SharedDocs/beratungsvorgaenge/2026/0701-0800/0727-26.html',
    stand: '2026-12-18',
};

const BMG_ZUSATZBEITRAG_2027: Quelle = {
    herausgeber: 'Bundesministerium für Gesundheit',
    titel: 'Durchschnittlicher Zusatzbeitragssatz 2027 (Pressemitteilung)',
    fundstelle: 'Festlegung 30.10.2026 nach Schätzerkreis vom 14.10.2026; Bundesanzeiger-Fundstelle nicht belegt; § 242a SGB V',
    url: 'https://www.bundesgesundheitsministerium.de/presse/pressemitteilungen/zusatzbeitragssatz-gkv-2027-festgelegt',
    stand: '2026-10-30',
};

const RV_SATZ_2027: Quelle = {
    herausgeber: 'Bundesgesetzblatt',
    titel: 'Beitragssatz der allgemeinen Rentenversicherung 2027: 18,6 %',
    fundstelle: 'BGBl. 2026 I Nr. 375, ausgegeben am 14.12.2026',
    url: 'https://www.recht.bund.de/bgbl/1/2026/375/VO.html',
    stand: '2026-12-14',
};

const MILOAV5_2027: Quelle = {
    herausgeber: 'Bundesministerium für Arbeit und Soziales',
    titel: 'Fünfte Mindestlohnanpassungsverordnung (MiLoAV 5)',
    fundstelle: 'Mindestlohn 14,60 EUR ab 01.01.2027; Minijobgrenze nach § 8 Abs. 1a SGB IV',
    url: 'https://www.bmas.de/DE/Service/Gesetze-und-Gesetzesvorhaben/fuenfte-mindestlohnanpassungsverordnung-milov5.html',
    stand: '2025-10-29',
};

const BMAS_JAHRESWECHSEL_2027: Quelle = {
    herausgeber: 'Bundesministerium für Arbeit und Soziales',
    titel: 'Das ändert sich im neuen Jahr (Pressemitteilung): Faktor F 2027',
    fundstelle: '§ 20 Abs. 2a Satz 2 SGB IV i. d. F. BGBl. 2026 I Nr. 228, Art. 2 Nr. 1; Bundesanzeiger-Fundstelle nicht belegt',
    url: 'https://www.bmas.de/DE/Service/Presse/Pressemitteilungen/2026/das-aendert-sich-im-neuen-jahr.html',
    stand: '2026-12-21',
};

/** Rechengrößen der SVBezGrV 2027 (verkündet, gelten ab 01.01.2027). */
function rechengroesse(wert: number, hinweis?: string): Parameter<number> {
    return belegt(wert, SVBEZGRV_2027, 2027, { einheit: 'EUR/Jahr', hinweis });
}

/**
 * Sozialversicherung 2027, ausschließlich verkündetes Recht (Stand 23.12.2026).
 * Die Pflegereform (PNOG) ist NICHT enthalten, siehe SV_2027_ENTWURF.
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
            'Für die Pflegeversicherung gilt die Grenze nach § 6 Abs. 7 SGB V (2027: 6.075 EUR im Monat = 72.900 EUR im Jahr). ' +
            'Die beschlossene, noch nicht verkündete Pflegereform hebt sie an.',
    },
    jaeg: rechengroesse(84_150, 'Allgemeine Jahresarbeitsentgeltgrenze nach § 6 Abs. 6 SGB V.'),
    durchschnittsentgelt: rechengroesse(53_452, 'Vorläufiges Durchschnittsentgelt 2027 der allgemeinen Rentenversicherung.'),
    rvSatz: belegt(0.186, RV_SATZ_2027, 2027),
    // avSatz, kvAllgemein, pvSatz, pvZuschlagKinderlose (0,6), pvAbschlagJeKind, pvArbeitgeberSachsen: unverändert aus SV_2026.
    kvZusatzDurchschnitt: belegt(0.029, BMG_ZUSATZBEITRAG_2027, 2027, {
        hinweis: 'Rechnerischer Durchschnitt nach § 242a SGB V; der eigene Kassenbeitrag kann deutlich abweichen.',
    }),
    geringfuegigkeitsgrenze: belegt(633, MILOAV5_2027, 2027, {
        einheit: 'EUR/Monat',
        belastbarkeit: 'hergeleitet',
        hinweis: 'Mindestlohn 14,60 × 130 / 3 = 632,67, aufgerundet auf 633 (§ 8 Abs. 1a SGB IV).',
    }),
    faktorF: belegt(0.7683, BMAS_JAHRESWECHSEL_2027, 2027, {
        hinweis:
            'Seit 2027 gilt: (allgemeiner KV-Satz 14,6 % + durchschnittlicher Zusatzbeitrag 2,9 % + 15 %) / ' +
            'Gesamtsozialversicherungsbeitragssatz 42,3 % = 32,5 / 42,3 = 0,7683.',
    }),
    mindestlohn: belegt(14.6, MILOAV5_2027, 2027, { einheit: 'EUR/Stunde' }),
    minijobKvPauschaleAg: belegt(0.175, {
        herausgeber: 'Gesetzgeber',
        titel: 'GKV-Beitragssatzstabilisierungsgesetz: Pauschalbeitrag bei geringfügiger Beschäftigung',
        fundstelle: '§ 249b Satz 1 SGB V i. d. F. BGBl. 2026 I Nr. 228, Art. 1 Nr. 64, ab 01.01.2027',
        url: 'https://www.gesetze-im-internet.de/sgb_5/__249b.html',
        stand: '2026-12-23',
    }, 2027, { hinweis: 'Allgemeiner Beitragssatz 14,6 % + durchschnittlicher Zusatzbeitrag 2,9 % = 17,5 %.' }),
};

/** Die Sozialversicherungsparameter des geltenden Rechts. Beim Jahreswechsel umhängen. */
export const SV_GELTEND: SvParameter = SV_2027;

/** Parameter eines beschlossenen, noch nicht verkündeten Gesetzes. */
function beschlossen(wert: number, extra: Partial<Parameter<number>> = {}): Parameter<number> {
    return belegt(wert, PNOG_BESCHLUSS, 2027, { rechtsstatus: 'beschlossen', ...extra });
}

/** Szenario `2027-entwurf`: SV_2027 plus die beschlossene Pflegereform. */
export const SV_2027_ENTWURF: SvParameter = {
    ...SV_2027,
    bbgPv: beschlossen(76_500, {
        einheit: 'EUR/Jahr',
        hinweis: 'Das PNOG koppelt die Pflege-Grenze an die Grenze der Krankenversicherung (§ 223 Abs. 4 SGB V).',
    }),
    pvZuschlagKinderlose: beschlossen(0.009),
};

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
        minijobKvPauschaleAg: p.minijobKvPauschaleAg.wert,
        minijobRvPauschaleAg: p.minijobRvPauschaleAg.wert,
        kvErmaessigt: p.kvErmaessigt.wert,
        aktivrenteFreibetrag: p.aktivrenteFreibetrag.wert,
    };
}
