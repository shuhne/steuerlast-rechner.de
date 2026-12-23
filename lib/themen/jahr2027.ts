import {
    BMF_UEBERGANG_LSTABZUG_2027,
    PAP_META,
    PNOG_BESCHLUSS,
    RECHTSSTAND_2026,
    RECHTSSTAND_2027,
    RECHTSSTAND_GELTEND,
    RECHTSSTATUS_LABEL,
    REFORM_2027,
    REFORM_2027_QUELLE,
    runden,
    SV_2026,
    SV_2027,
    SV_2027_ENTWURF,
} from '../tax';
import type { Parameter, Rechtsstatus } from '../tax';
import { datumDeutsch } from '../herkunft';
import { beantworte, euro, NettoAbfrageSchema } from '../schnittstelle/nettoabfrage';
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

/** Sichtbares Etikett eines Parameters aus seinem Rechtsstatus. */
export function statusEtikett(status: Rechtsstatus, quelle?: Parameter<unknown>['quelle']): string {
    void quelle;
    // Mit Jahreszahl, weil die Seite schon vor dem 1. Januar gelesen wird.
    if (status === 'geltendes_recht') return `${RECHTSSTATUS_LABEL[status]} ${SV_2027.jahr}`;
    return RECHTSSTATUS_LABEL[status];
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

/** Zeile des Pflege-Zuschlags für Kinderlose: Wert der beschlossenen, noch nicht verkündeten Pflegereform. */
function zeileKinderlosenzuschlag(): Zeile2027 {
    const neu = SV_2027_ENTWURF.pvZuschlagKinderlose;
    return {
        bezeichnung: 'Pflegeversicherung: Zuschlag für Kinderlose (nur Arbeitnehmer)',
        wert2027: pct(runden(neu.wert * 100, 3), 1),
        wert2026: pct(runden(SV_2026.pvZuschlagKinderlose.wert * 100, 3), 1),
        status: statusEtikett(neu.rechtsstatus),
        rechtsstatus: neu.rechtsstatus,
        belastbarkeit: neu.belastbarkeit,
        quelle: PNOG_BESCHLUSS,
        anmerkung: `Solange die Pflegereform nicht verkündet ist, gelten ${pct(runden(SV_2027.pvZuschlagKinderlose.wert * 100, 3), 1)}.`,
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
        const eingabe = { bruttoMonat: brutto, steuerklasse: 1 };
        const alt = beantworte(NettoAbfrageSchema.parse({ ...eingabe, rechtsstand: RECHTSSTAND_2026.id }));
        const neu = beantworte(NettoAbfrageSchema.parse({ ...eingabe, rechtsstand: RECHTSSTAND_GELTEND.id }));
        const sv26 = runden(alt.ergebnis.sozialabgaben.summe / 12, 2);
        const sv27 = runden(neu.ergebnis.sozialabgaben.summe / 12, 2);
        const netto26 = alt.netto.monat;
        const netto27 = neu.netto.monat;
        return {
            brutto, sv26, sv27, differenz: runden(sv27 - sv26, 2),
            netto26, netto27, nettoDifferenz: runden(netto27 - netto26, 2),
            annahmen: neu.annahmen,
        };
    });

    const p = SV_2027;
    const o = SV_2026;
    const antwort =
        `${jahr} ${veraenderung(p.mindestlohn, o.mindestlohn, 'stunde').replace(/^(\S+)/, '$1 der Mindestlohn')}, ` +
        `und die Beitragsbemessungsgrenze der Rentenversicherung ${veraenderung(p.bbgRvAv, o.bbgRvAv, 'jahr')}. ` +
        `Die Lohnsteuer wird vorläufig weiter nach dem Programmablaufplan ${PAP_META.jahr} berechnet; ` +
        `die Pflegereform ist beschlossen, aber noch nicht verkündet (Stand ${datumDeutsch(RECHERCHESTAND)}).`;

    const papText =
        `Der Programmablaufplan ${jahr} ist am ${datumDeutsch(RECHERCHESTAND)} nicht bekannt gemacht. Nach dem BMF-Schreiben vom ` +
        `${datumDeutsch(BMF_UEBERGANG_LSTABZUG_2027.stand)} berechnen Arbeitgeber die Lohnsteuer ab Januar ${jahr} bis zu einem noch zu bestimmenden Zeitpunkt ` +
        `nach den Programmablaufplänen ${PAP_META.jahr}; danach ist der Lohnsteuerabzug in der Regel zu korrigieren (§ 41c EStG). ` +
        `Dieser Rechner nutzt bis zur Bekanntmachung ebenfalls den Plan ${PAP_META.jahr} (Version ${PAP_META.version}).`;

    const r = REFORM_2027;
    const reformText =
        `Die Einkommensteuerreform ${jahr} ist am 02.09.2026 vom Kabinett beschlossen worden; Bundestag und Bundesrat müssen noch zustimmen ` +
        `(Stand der Bundesregierung: ${datumDeutsch(REFORM_2027_QUELLE.stand)}). Geplant sind ein Grundfreibetrag von ${eur0(r.grundfreibetrag.wert)}, ` +
        `ein Kindergeld von ${eur0(r.kindergeld.wert)} im Monat (bisher ${eur0(r.kindergeldBisher.wert)}), ein Kinderfreibetrag von ${eur0(r.kinderfreibetrag.wert)} ` +
        `und ein Arbeitnehmer-Pauschbetrag von ${eur0(r.arbeitnehmerPauschbetrag.wert)}. ` +
        `Diese Beträge sind geplant und deshalb nicht eingerechnet.`;

    const beispielText =
        `Verglichen werden ${beispiele.map((b) => eur0(b.brutto)).join(', ')} brutto im Monat (Steuerklasse I, kinderlos) nach dem Rechtsstand ${SV_2026.jahr} ` +
        `und dem Rechtsstand ${jahr}, noch ohne die nicht verkündete Pflegereform. Die Tabelle zeigt die Sozialabgaben, das Diagramm das Netto.`;

    // Zwischen Übergangsbereich und der alten Kranken-Beitragsgrenze greift keine der geänderten Größen.
    const unveraendertVon = eur0(o.uebergangsbereichObergrenze.wert);
    const unveraendertBis = euro(runden(o.bbgKv.wert / 12, 2));
    const nettoText =
        `Zwischen ${unveraendertVon} und ${unveraendertBis} brutto im Monat ändert sich am Netto nichts; darüber kosten die höheren Beitragsgrenzen Netto, ` +
        `im Midijob-Bereich wirkt die höhere Minijobgrenze. Vorläufig: Die Lohnsteuer folgt noch dem Programmablaufplan ${PAP_META.jahr}.`;

    const faq: FaqEintrag[] = [
        { question: `Was ändert sich ${jahr} bei den Sozialabgaben?`, answer: antwort },
        {
            question: `Steigt der Mindestlohn ${jahr}?`,
            answer:
                `Der gesetzliche Mindestlohn ${veraenderung(p.mindestlohn, o.mindestlohn, 'stunde')}. ` +
                `Quelle: ${p.mindestlohn.quelle.titel}. ` +
                `Die Geringfügigkeitsgrenze (Minijob) ${veraenderung(p.geringfuegigkeitsgrenze, o.geringfuegigkeitsgrenze, 'monat')}.`,
        },
        { question: `Gibt es ${jahr} neue Lohnsteuertabellen?`, answer: papText },
        { question: `Kommt ${jahr} die Einkommensteuerreform?`, answer: reformText },
        {
            question: `Wie belastbar sind die ${jahr}-Werte?`,
            answer:
                `Jeder Wert trägt Rechtsstatus und Quelle. Die Rechengrößen sind verkündet und gelten ab 1. Januar ${jahr}. ` +
                `Der höhere Pflegezuschlag für Kinderlose und die höhere Pflege-Beitragsgrenze sind beschlossen, aber noch nicht verkündet. ` +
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
        nettoText,
        nichtModelliert: RECHTSSTAND_2027.nichtModelliert,
        faq,
    };
}
