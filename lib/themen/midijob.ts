import { RECHTSSTAND_GELTEND, runden, SV_GELTEND } from '../tax';
import { euro, musterfall } from '../schnittstelle/nettoabfrage';
import { eur0 } from './gemeinsam';
import type { FaqEintrag } from './gemeinsam';

// ---------------------------------------------------------------------------
// /midijob
// ---------------------------------------------------------------------------

export const MIDIJOB_BEISPIELE = [700, 1200, 1800] as const;

export function midijob() {
    const g = SV_GELTEND.geringfuegigkeitsgrenze.wert;
    const a = SV_GELTEND.uebergangsbereichObergrenze.wert;
    const f = SV_GELTEND.faktorF.wert;
    const fText = f.toLocaleString('de-DE', { minimumFractionDigits: 4 });

    const zeilen = MIDIJOB_BEISPIELE.map((brutto) => {
        const m = musterfall(brutto, 1);
        const e = m.ergebnis;
        if (e.sozialabgaben.art !== 'uebergangsbereich') {
            throw new Error(`${brutto} € liegt nicht im Übergangsbereich (${g}–${a} €); Beispiele in lib/themen.ts anpassen.`);
        }
        const s = e.sozialabgaben.saetze;
        const regulaer = (e.brutto / 12) * (s.rv + s.av + s.kv + s.pv);
        const midi = e.sozialabgaben.summe / 12;
        return {
            brutto,
            svMidijob: runden(midi, 2),
            svRegulaer: runden(regulaer, 2),
            entlastung: runden(regulaer - midi, 2),
            steuern: runden(e.steuern.summe / 12, 2),
            netto: e.netto.monat,
            hinweise: e.hinweise,
        };
    });
    const mitte = zeilen[1];
    const rentenHinweis = mitte.hinweise.join(' ').match(/Die Rentenanwartschaft[^.]*\./)?.[0] ?? '';

    const antwort =
        `Zwischen ${eur0(g)} und ${eur0(a)} brutto im Monat liegt der Übergangsbereich (Midijob): Du zahlst als Arbeitnehmer reduzierte Sozialabgaben. ` +
        `Bei ${eur0(mitte.brutto)} brutto sind es ${euro(mitte.svMidijob)} statt ${euro(mitte.svRegulaer)} bei normalen Beitragssätzen, ` +
        `netto bleiben ${euro(mitte.netto)} im Monat (Steuerklasse I). Der Faktor F beträgt ${fText}.`;

    const faktorText =
        `Der Faktor F gehört zur Formel, nach der aus dem Bruttoentgelt die beitragspflichtige Einnahme im Übergangsbereich berechnet wird (§ 20 Abs. 2a SGB IV). ` +
        `Er beträgt ${SV_GELTEND.faktorF.wert.toLocaleString('de-DE', { minimumFractionDigits: 4 })}. ${SV_GELTEND.faktorF.hinweis ?? ''}`.trim();

    const grenzenText =
        `Die untere Grenze (Geringfügigkeitsgrenze) liegt bei ${eur0(g)} im Monat, die obere bei ${eur0(a)} im Monat. ` +
        `${SV_GELTEND.geringfuegigkeitsgrenze.hinweis ?? ''} Oberhalb von ${eur0(a)} gelten die normalen Sozialabgaben.`.trim();

    const faq: FaqEintrag[] = [
        {
            question: `Wo liegen die Grenzen des Übergangsbereichs ${RECHTSSTAND_GELTEND.jahr}?`,
            answer: grenzenText,
        },
        { question: 'Was ist der Faktor F beim Midijob?', answer: faktorText },
        {
            question: `Wie viel Netto bleibt bei ${eur0(mitte.brutto)} brutto im Midijob?`,
            answer:
                `In Steuerklasse I bleiben bei ${eur0(mitte.brutto)} brutto im Monat ${euro(mitte.netto)} netto: ` +
                `${euro(mitte.steuern)} Steuern und ${euro(mitte.svMidijob)} Sozialabgaben, statt ${euro(mitte.svRegulaer)} Sozialabgaben bei normalen Sätzen.`,
        },
        {
            question: 'Verliere ich im Midijob Rentenansprüche?',
            answer:
                `${rentenHinweis} Das ist die Auskunft des Rechenkerns; die Entgeltpunkte selbst sind hier nicht nachgerechnet.`,
        },
    ];

    return { g, a, f, fText, zeilen, antwort, faktorText, grenzenText, rentenHinweis, faq };
}
