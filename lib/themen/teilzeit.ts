import { berechne, runden, stundenlohn, SV_GELTEND, teilzeitanalyse } from '../tax';
import { euro, musterfall } from '../schnittstelle/nettoabfrage';
import { eur0, pct } from './gemeinsam';
import type { FaqEintrag } from './gemeinsam';

// ---------------------------------------------------------------------------
// /teilzeit
// ---------------------------------------------------------------------------

/** Gestaltungswahl der Beispielrechnung, kein Rechtswert. */
export const TEILZEIT_BRUTTO_MONAT = 4000;
export const TEILZEIT_WOCHENSTUNDEN = 40;
export const TEILZEIT_STUFEN = [100, 80, 50];

export function teilzeit() {
    const muster = musterfall(TEILZEIT_BRUTTO_MONAT, 1);
    const punkte = teilzeitanalyse(muster.eingabe, TEILZEIT_WOCHENSTUNDEN, TEILZEIT_STUFEN);
    const zeilen = punkte.map((p) => {
        const stunden = (TEILZEIT_WOCHENSTUNDEN * p.anteilProzent) / 100;
        const r = berechne({ ...muster.eingabe, bruttoJahr: p.bruttoJahr });
        const s = stundenlohn(r, stunden, SV_GELTEND.mindestlohn.wert);
        return {
            anteil: p.anteilProzent,
            stunden,
            bruttoMonat: runden(p.bruttoJahr / 12, 2),
            nettoMonat: p.nettoMonat,
            nettoverlustProzent: p.nettoverlustProzent,
            nettoJeStunde: s.nettoJeStunde,
            grenzabgabenquote: r.quoten.grenzabgabenquote,
            entgeltpunkte: p.entgeltpunkte,
        };
    });
    const [vz, t80, t50] = zeilen;
    const brutto = eur0(TEILZEIT_BRUTTO_MONAT);

    const antwort =
        `Teilzeit bringt pro Arbeitsstunde mehr Netto als Vollzeit, in Summe bleibt aber weniger übrig: ` +
        `Bei ${brutto} brutto im Monat in Vollzeit (${TEILZEIT_WOCHENSTUNDEN} Wochenstunden, Steuerklasse I) bleiben ${euro(vz.nettoMonat)} netto. ` +
        `Bei ${t80.anteil} % Arbeitszeit sinkt das Brutto um ${100 - t80.anteil} %, das Netto aber nur um ${pct(t80.nettoverlustProzent)} ` +
        `auf ${euro(t80.nettoMonat)} im Monat; je bezahlter Stunde bleiben ${euro(t80.nettoJeStunde)} statt ${euro(vz.nettoJeStunde)}. ` +
        `Bei ${t50.anteil} % sind es ${euro(t50.nettoMonat)} netto im Monat und ${euro(t50.nettoJeStunde)} je Stunde.`;

    const grenzabgabenText =
        `Die Grenzabgabenquote sagt, welcher Anteil des nächsten verdienten Euro als Steuern und Sozialabgaben abgeht. ` +
        `In diesem Beispiel sind das bei ${vz.anteil} % Arbeitszeit ${pct(vz.grenzabgabenquote)}, bei ${t80.anteil} % ` +
        `${pct(t80.grenzabgabenquote)} und bei ${t50.anteil} % ${pct(t50.grenzabgabenquote)}. ` +
        `Wer weniger arbeitet, gibt vom letzten Euro also weniger ab, und das ist der Grund, warum das Netto langsamer sinkt als das Brutto. ` +
        `Zum Vergleich: Die Abgabenquote – alle Abzüge geteilt durch das gesamte Brutto – ist ein Durchschnitt und sagt nichts darüber, was vom nächsten Euro bleibt.`;

    const rentenText =
        `In der Rentenversicherung sinkt der Anspruch im gleichen Maß wie das Brutto: Aus dem Jahresbrutto ergeben sich bei ` +
        `${vz.anteil} % ${vz.entgeltpunkte.toLocaleString('de-DE', { minimumFractionDigits: 2 })} Entgeltpunkte, bei ` +
        `${t80.anteil} % ${t80.entgeltpunkte.toLocaleString('de-DE', { minimumFractionDigits: 2 })} und bei ` +
        `${t50.anteil} % ${t50.entgeltpunkte.toLocaleString('de-DE', { minimumFractionDigits: 2 })} ` +
        `(Brutto geteilt durch das vorläufige Durchschnittsentgelt von ${eur0(SV_GELTEND.durchschnittsentgelt.wert)}).`;

    const faq: FaqEintrag[] = [
        {
            question: 'Lohnt sich Teilzeit finanziell?',
            answer:
                `Pro Stunde ja, in Summe nein. ${antwort.split(': ').slice(1).join(': ')} ` +
                `Ob sich Teilzeit lohnt, hängt zusätzlich von Dingen ab, die dieser Rechner nicht abbildet, etwa Betreuungskosten oder Rentenansprüchen.`,
        },
        {
            question: `Wie viel Netto bleibt bei ${t80.anteil} % Arbeitszeit?`,
            answer:
                `Bei einem Vollzeitgehalt von ${brutto} brutto im Monat sind ${t80.anteil} % ${eur0(t80.bruttoMonat)} brutto. ` +
                `In Steuerklasse I bleiben davon ${euro(t80.nettoMonat)} netto im Monat, ${pct(t80.nettoverlustProzent)} weniger als in Vollzeit (${euro(vz.nettoMonat)}).`,
        },
        { question: 'Was ist die Grenzabgabenquote?', answer: grenzabgabenText },
        {
            question: 'Wie wirkt sich Teilzeit auf die Rente aus?',
            answer: rentenText + ' Zuschläge oder Ausgleichszeiten sind nicht berücksichtigt.',
        },
    ];

    return { muster, zeilen, antwort, grenzabgabenText, rentenText, faq };
}
