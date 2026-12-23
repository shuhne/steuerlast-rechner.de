import { runden, steuerklassenvergleich } from '../tax';
import { datumDeutsch } from '../herkunft';
import { euro, musterfall } from '../schnittstelle/nettoabfrage';
import { eur0 } from './gemeinsam';
import type { FaqEintrag } from './gemeinsam';

// ---------------------------------------------------------------------------
// /steuerklassen-paare
// ---------------------------------------------------------------------------

/** Einkommenspaare der Beispiele (Monatsbrutto Person A, Person B). Gestaltungswahl. */
export const PAAR_BEISPIELE: ReadonlyArray<readonly [number, number]> = [
    [5000, 2000],
    [3500, 3000],
];

/**
 * Stand der Reformfrage III/V laut docs/wissensspeicher/reformmonitor.md,
 * Abschnitt C. Bei Änderung dort UND hier nachführen.
 */
export const REFORMSTAND_STEUERKLASSE_V = {
    stand: '2026-07-27',
    status: 'nicht in Umsetzung',
    historie:
        'Das Steuerfortentwicklungsgesetz sah eine Überführung zum 01.01.2030 vor; nach dem Bruch der Ampelkoalition wurde die Regelung gestrichen. ' +
        'Die Koalition aus CDU/CSU und SPD setzt die Reform nicht um.',
} as const;

export function steuerklassenPaare() {
    const beispiele = PAAR_BEISPIELE.map(([a, b]) => {
        const vergleich = steuerklassenvergleich(musterfall(a, 1).eingabe, musterfall(b, 1).eingabe);
        const iv = vergleich.varianten.find((v) => v.bezeichnung === 'IV / IV')!;
        const zeilen = vergleich.varianten.map((v) => ({
            bezeichnung: v.bezeichnung,
            klassen: v.steuerklassen,
            nettoA: runden(v.nettoA / 12, 2),
            nettoB: runden(v.nettoB / 12, 2),
            nettoGesamt: runden(v.nettoGesamt / 12, 2),
            gegenIV: runden((v.nettoGesamt - iv.nettoGesamt) / 12, 2),
        }));
        const beste = zeilen.find((z) => z.bezeichnung === vergleich.beste)!;
        return { a, b, zeilen, beste, iv: zeilen.find((z) => z.bezeichnung === 'IV / IV')!, hinweis: vergleich.hinweis };
    });

    const [erstes, zweites] = beispiele;
    const alleVarianten = (bsp: (typeof beispiele)[number]) =>
        bsp.zeilen
            .map((z) => `${euro(z.nettoGesamt)} bei ${z.bezeichnung}`)
            .reduce((text, teil, i, alle) => (i === 0 ? teil : `${text}${i === alle.length - 1 ? ' und ' : ', '}${teil}`), '');
    const hoechstes = (bsp: (typeof beispiele)[number]) =>
        bsp.beste.bezeichnung === 'IV / IV'
            ? 'IV / IV liefert das höchste gemeinsame Netto im laufenden Abzug'
            : `${bsp.beste.bezeichnung} liefert im laufenden Abzug ${euro(bsp.beste.gegenIV)} im Monat mehr als IV / IV` +
              (bsp.beste.bezeichnung === 'III / V' ? ' (die Person mit dem höheren Gehalt in Klasse III)' : '');

    const antwort =
        `Bei ${eur0(erstes.a)} und ${eur0(erstes.b)} brutto im Monat ergibt sich im laufenden Abzug ein gemeinsames Netto von ${alleVarianten(erstes)}; ` +
        `${hoechstes(erstes)}. ` +
        `Das ist nur eine Verschiebung des Abzugs über das Jahr, keine Ersparnis: Die Jahressteuer ergibt sich erst aus der gemeinsamen Einkommensteuerveranlagung, ` +
        `und bei III / V kann eine Nachzahlung entstehen.`;

    const zweitesText =
        `Bei ähnlichen Gehältern (${eur0(zweites.a)} und ${eur0(zweites.b)} brutto im Monat) liegt das gemeinsame Netto bei ${alleVarianten(zweites)}; ` +
        `${hoechstes(zweites)}.`;

    const faktorText =
        'Das Faktorverfahren (IV / IV mit Faktor) verteilt die Last verursachungsgerecht auf beide Partner. ' +
        'Die Ermittlung des Faktors ist nicht abgebildet; das Finanzamt nennt ihn auf Antrag, und im Rechner kannst du ihn in Steuerklasse IV eintragen. Die Beispiele hier rechnen ohne Faktor und gelten nur für die Klassenkombinationen IV / IV und III / V.';

    const abschaffungText =
        `Eine Abschaffung der Steuerklassen III und V ist nach dem Reformmonitor dieses Projekts (Stand ${datumDeutsch(REFORMSTAND_STEUERKLASSE_V.stand)}) ` +
        `${REFORMSTAND_STEUERKLASSE_V.status}. ${REFORMSTAND_STEUERKLASSE_V.historie}`;

    const veranlagungText =
        'Die Steuerklasse bestimmt nur, wie viel Lohnsteuer der Arbeitgeber jeden Monat einbehält. Die tatsächliche Jahressteuer des Paares berechnet das Finanzamt in der ' +
        'Einkommensteuerveranlagung, bei Ehepaaren meist mit Splittingtarif. Die Veranlagung ist in diesem Rechner nicht modelliert: Alle Beträge hier sind laufender Abzug, ' +
        'keine Jahressteuer. Die Pflicht zur Steuererklärung bei III / V und mögliche Nachzahlungen weist der Rechenkern als Hinweis aus.';

    const faq: FaqEintrag[] = [
        {
            question: 'Ist III/V oder IV/IV besser?',
            answer:
                `Das hängt vom Einkommensverhältnis ab, und es betrifft nur den laufenden Abzug. ${antwort} ${zweitesText}`,
        },
        { question: 'Ändert die Steuerklassenwahl meine Jahressteuer?', answer: veranlagungText },
        { question: 'Was ist das Faktorverfahren?', answer: faktorText },
        { question: 'Werden die Steuerklassen III und V abgeschafft?', answer: abschaffungText },
    ];

    return { beispiele, antwort, zweitesText, faktorText, abschaffungText, veranlagungText, faq };
}
