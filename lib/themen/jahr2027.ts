import {
    BMF_UEBERGANG_LSTABZUG_2027,
    PAP_META,
    PNOG_REGIERUNGSENTWURF,
    RECHTSSTAND_2027,
    RECHTSSTATUS_LABEL,
    runden,
    SV_2026,
    SV_2027,
    SVBEZGRV_2027,
} from '../tax';
import type { Parameter, Rechtsstatus } from '../tax';
import { datumDeutsch } from '../herkunft';
import { beantworte, euro, musterfall, NettoAbfrageSchema } from '../schnittstelle/nettoabfrage';
import { eur0, pct, RECHERCHESTAND } from './gemeinsam';
import type { FaqEintrag } from './gemeinsam';

// ---------------------------------------------------------------------------
// /2027
// ---------------------------------------------------------------------------

type Format = 'jahr' | 'monat' | 'stunde' | 'prozent' | 'faktor';

function zahlText(wert: number, format: Format): string {
    switch (format) {
        case 'jahr':
        case 'monat': return eur0(wert);
        case 'stunde': return euro(wert);
        case 'faktor': return wert.toLocaleString('de-DE', { minimumFractionDigits: 4 });
        case 'prozent': return pct(runden(wert * 100, 3), 1);
    }
}

const EINHEIT: Record<Format, string> = { jahr: ' im Jahr', monat: ' im Monat', stunde: ' je Stunde', faktor: '', prozent: '' };

function formatiere(wert: number, format: Format): string {
    return zahlText(wert, format) + EINHEIT[format];
}

/**
 * Sichtbares Etikett eines Parameters. Grundlage ist immer `RECHTSSTATUS_LABEL`
 * des Rechtsstatus aus den Metadaten. Werte aus der SVBezGrV 2027 tragen
 * zusätzlich den Verfahrensstand (Bundesrat zugestimmt, Verkündung nicht
 * belegt); sobald sie auf `geltendes_recht` stehen, entfällt der Zusatz von selbst.
 */
export function statusEtikett(status: Rechtsstatus, quelle: Parameter<unknown>['quelle']): string {
    const basis = RECHTSSTATUS_LABEL[status];
    if (status === 'regierungsentwurf' && quelle === SVBEZGRV_2027) {
        return `${basis} (vom Bundesrat beschlossen, Verkündung nicht belegt)`;
    }
    return basis;
}

export interface Zeile2027 {
    bezeichnung: string;
    wert2027: string;
    wert2026: string;
    status: string;
    rechtsstatus: Rechtsstatus;
    belastbarkeit: string;
    quelle: { titel: string; fundstelle?: string; url?: string; stand: string };
    anmerkung?: string;
}

const PARAMETER_2027: ReadonlyArray<[string, keyof typeof SV_2026 & keyof typeof SV_2027, Format]> = [
    ['Beitragsbemessungsgrenze Renten- und Arbeitslosenversicherung', 'bbgRvAv', 'jahr'],
    ['Beitragsbemessungsgrenze Krankenversicherung', 'bbgKv', 'jahr'],
    ['Beitragsbemessungsgrenze Pflegeversicherung', 'bbgPv', 'jahr'],
    ['Versicherungspflichtgrenze (allgemeine Jahresarbeitsentgeltgrenze)', 'jaeg', 'jahr'],
    ['Vorläufiges Durchschnittsentgelt Rentenversicherung', 'durchschnittsentgelt', 'jahr'],
    ['Beitragssatz Rentenversicherung (gesamt)', 'rvSatz', 'prozent'],
    ['Beitragssatz Arbeitslosenversicherung (gesamt)', 'avSatz', 'prozent'],
    ['Allgemeiner Beitragssatz Krankenversicherung (gesamt)', 'kvAllgemein', 'prozent'],
    ['Durchschnittlicher Zusatzbeitrag Krankenversicherung (gesamt)', 'kvZusatzDurchschnitt', 'prozent'],
    ['Beitragssatz Pflegeversicherung (gesamt)', 'pvSatz', 'prozent'],
    ['Geringfügigkeitsgrenze (Minijob)', 'geringfuegigkeitsgrenze', 'monat'],
    ['Obergrenze des Übergangsbereichs (Midijob)', 'uebergangsbereichObergrenze', 'monat'],
    ['Faktor F des Übergangsbereichs', 'faktorF', 'faktor'],
    ['Gesetzlicher Mindestlohn', 'mindestlohn', 'stunde'],
];

function zeileAusParameter(bezeichnung: string, key: (typeof PARAMETER_2027)[number][1], format: Format): Zeile2027 {
    const neu = SV_2027[key] as Parameter<number>;
    const alt = SV_2026[key] as Parameter<number>;
    return {
        bezeichnung,
        wert2027: formatiere(neu.wert, format),
        wert2026: formatiere(alt.wert, format),
        status: statusEtikett(neu.rechtsstatus, neu.quelle),
        rechtsstatus: neu.rechtsstatus,
        belastbarkeit: neu.belastbarkeit,
        quelle: neu.quelle,
        // Hergeleitete und geschätzte Werte erklären ihre Herleitung sichtbar (AGENTS.md, Regel 3).
        anmerkung: neu.belastbarkeit === 'belegt' ? undefined : neu.hinweis,
    };
}

/** Zeile des Pflege-Zuschlags für Kinderlose: im Szenario nach Regierungsentwurf, in `SV_2027` nach geltendem Recht. */
function zeileKinderlosenzuschlag(): Zeile2027 {
    const entwurf = RECHTSSTAND_2027.svUeberschreibungen?.pvZuschlagKinderlose;
    const annahme = RECHTSSTAND_2027.annahmen.find((x) => x.quelle === PNOG_REGIERUNGSENTWURF);
    if (entwurf === undefined || !annahme) throw new Error('Rechtsstand 2027 hat keinen Pflegezuschlag nach PNOG mehr; /2027 anpassen.');
    return {
        bezeichnung: 'Pflegeversicherung: Zuschlag für Kinderlose (nur Arbeitnehmer)',
        wert2027: pct(runden(entwurf * 100, 3), 1),
        wert2026: pct(runden(SV_2026.pvZuschlagKinderlose.wert * 100, 3), 1),
        status: statusEtikett(annahme.rechtsstatus, annahme.quelle),
        rechtsstatus: annahme.rechtsstatus,
        belastbarkeit: 'belegt',
        quelle: annahme.quelle,
        anmerkung: `Nur im Szenario „${RECHTSSTAND_2027.bezeichnung}“; nach geltendem Recht bleibt es bei ${pct(runden(SV_2027.pvZuschlagKinderlose.wert * 100, 3), 1)}.`,
    };
}

/** Verbphrase für eine Gegenüberstellung: „steigt von A auf B im Jahr“ bzw. „bleibt bei A“. */
function veraenderung(neu: Parameter<number>, alt: Parameter<number>, format: Format): string {
    if (neu.wert === alt.wert) return `bleibt bei ${formatiere(neu.wert, format)}`;
    return `${neu.wert > alt.wert ? 'steigt' : 'sinkt'} von ${zahlText(alt.wert, format)} auf ${formatiere(neu.wert, format)}`;
}

export const BEISPIELE_2027 = [3000, 4000, 6000, 8000] as const;

export function jahr2027() {
    const jahr = SV_2027.jahr;
    const zeilen: Zeile2027[] = [
        ...PARAMETER_2027.map(([b, k, f]) => zeileAusParameter(b, k, f)),
        zeileKinderlosenzuschlag(),
    ];

    const beispiele = BEISPIELE_2027.map((brutto) => {
        const a = musterfall(brutto, 1);
        const s = beantworte(NettoAbfrageSchema.parse({ bruttoMonat: brutto, rechtsstand: RECHTSSTAND_2027.id }));
        const sv26 = runden(a.ergebnis.sozialabgaben.summe / 12, 2);
        const sv27 = runden(s.ergebnis.sozialabgaben.summe / 12, 2);
        return { brutto, sv26, sv27, differenz: runden(sv27 - sv26, 2), annahmen: s.annahmen };
    });

    const p = SV_2027;
    const o = SV_2026;
    const etikettRechengroessen = statusEtikett(p.bbgRvAv.rechtsstatus, p.bbgRvAv.quelle);
    const antwort =
        `Für ${jahr} gilt: Die Beitragsbemessungsgrenze der Rentenversicherung ${veraenderung(p.bbgRvAv, o.bbgRvAv, 'jahr')}, ` +
        `die der Krankenversicherung ${veraenderung(p.bbgKv, o.bbgKv, 'jahr')}. ` +
        `Der Mindestlohn ${veraenderung(p.mindestlohn, o.mindestlohn, 'stunde')}, ` +
        `der durchschnittliche Zusatzbeitrag ${veraenderung(p.kvZusatzDurchschnitt, o.kvZusatzDurchschnitt, 'prozent')}. ` +
        `Rechtsstatus der Rechengrößen am ${datumDeutsch(RECHERCHESTAND)}: ${etikettRechengroessen}. ` +
        `Die Lohnsteuer rechnet bis zur Bekanntmachung der Programmablaufpläne ${jahr} weiter nach dem Plan ${PAP_META.jahr}.`;

    const papText =
        `Der Programmablaufplan ${jahr} ist am ${datumDeutsch(RECHERCHESTAND)} nicht bekannt gemacht: Der jüngste Eintrag auf der BMF-Seite zum Programmablaufplan ` +
        `ist das BMF-Schreiben vom ${datumDeutsch(BMF_UEBERGANG_LSTABZUG_2027.stand)}. Danach berechnen Arbeitgeber die Lohnsteuer ab Januar ${jahr} bis zu einem noch zu bestimmenden Zeitpunkt ` +
        `nach den Programmablaufplänen ${PAP_META.jahr}; danach ist der Lohnsteuerabzug in der Regel zu korrigieren (§ 41c EStG). ` +
        `Dieser Rechner nutzt bis zur Bekanntmachung ebenfalls den Plan ${PAP_META.jahr} (Version ${PAP_META.version}).`;

    const reformText =
        `Zur Einkommensteuerreform ${jahr} nennt das BMF-Schreiben: Der Regierungsentwurf zum Einkommensteuerreformgesetz ${jahr} sieht ein Inkrafttreten zum 1. Januar ${jahr} vor, ` +
        `die parlamentarischen Beratungen laufen. Konkrete Beträge zu Grundfreibetrag, Kinderfreibetrag oder Tarif konnten aus einer Primärquelle nicht belegt werden. ` +
        `Die Reform ist deshalb nicht modelliert (nichtModelliert), statt Zahlen zu schätzen. Die tatsächliche Belastung dürfte niedriger ausfallen als im ${jahr}-Szenario gezeigt.`;

    const beispielText =
        `Für ${beispiele.map((b) => eur0(b.brutto)).join(', ')} brutto im Monat (Steuerklasse I, kinderlos) vergleicht die Tabelle die Sozialabgaben nach geltendem Recht ${PAP_META.jahr} ` +
        `mit dem Szenario „${RECHTSSTAND_2027.bezeichnung}“. Die Lohnsteuer ist dort noch nach dem Plan ${PAP_META.jahr} gerechnet und deshalb nicht in den Vergleich aufgenommen.`;

    const faq: FaqEintrag[] = [
        { question: `Was ändert sich ${jahr} bei den Sozialabgaben?`, answer: antwort.split(' Rechtsstatus der Rechengrößen')[0] },
        {
            question: `Steigt der Mindestlohn ${jahr}?`,
            answer:
                `Der gesetzliche Mindestlohn ${veraenderung(p.mindestlohn, o.mindestlohn, 'stunde')}. ` +
                `Rechtsstatus: ${statusEtikett(p.mindestlohn.rechtsstatus, p.mindestlohn.quelle)}; Quelle: ${p.mindestlohn.quelle.titel}. ` +
                `Die Geringfügigkeitsgrenze (Minijob) ${veraenderung(p.geringfuegigkeitsgrenze, o.geringfuegigkeitsgrenze, 'monat')} (${p.geringfuegigkeitsgrenze.belastbarkeit}; Rechtsstatus: ${statusEtikett(p.geringfuegigkeitsgrenze.rechtsstatus, p.geringfuegigkeitsgrenze.quelle)}).`,
        },
        { question: `Gibt es ${jahr} neue Lohnsteuertabellen?`, answer: papText },
        { question: `Kommt ${jahr} die Einkommensteuerreform?`, answer: reformText },
        {
            question: `Wie belastbar sind die ${jahr}-Werte?`,
            answer:
                `Jeder Wert trägt Rechtsstatus und Quelle. Die Rechengrößen sind ${etikettRechengroessen}; ` +
                `der Rentenbeitrag ${jahr} ist eine amtliche Projektion, der Pflegezuschlag für Kinderlose ein Regierungsentwurf, der noch nicht beschlossen ist. ` +
                `Alles unterhalb von geltendem Recht ist in der Tabelle ausdrücklich gekennzeichnet.`,
        },
    ];

    return {
        jahr,
        zeilen,
        beispiele,
        antwort,
        papText,
        reformText,
        beispielText,
        nichtModelliert: RECHTSSTAND_2027.nichtModelliert,
        faq,
    };
}
