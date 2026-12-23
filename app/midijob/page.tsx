import React from 'react';
import type { Metadata } from 'next';
import { Layers } from 'lucide-react';
import { KARTE, QuellenZeile, Tabelle, Themenseite } from '../../components/themen/Bausteine';
import { Balkendiagramm } from '../../components/themen/Nettobalken';
import { ANTEIL_FARBEN } from '../../components/themen/Bildmarke';
import { midijobVerlauf } from '../../lib/themen/diagramme';
import { beispielLink } from '../../lib/themen/rechner-links';
import { StructuredData } from '../../components/StructuredData';
import { PAP_QUELLE } from '../../lib/herkunft';
import { euro, musterfall } from '../../lib/schnittstelle/nettoabfrage';
import { metadatenFuer } from '../../lib/seiten';
import { PAP_META, RECHTSSTATUS_LABEL, SV_GELTEND, RECHTSSTAND_GELTEND } from '../../lib/tax';
import { midijob, MIDIJOB_BEISPIELE } from '../../lib/themen';

/**
 * Midijob: der Übergangsbereich der Sozialversicherung.
 *
 * Grenzen und Faktor F stehen in `SV_GELTEND` (lib/tax/parameter) mit Rechtsstatus
 * und Quelle; die Beispiele kommen aus `midijob()` und damit aus `berechne()`.
 */

const PFAD = '/midijob';
const JAHR = RECHTSSTAND_GELTEND.jahr;

export const metadata: Metadata = metadatenFuer(PFAD);

export default function MidijobSeite() {
    const m = midijob();
    const verlauf = midijobVerlauf();
    const muster = musterfall(MIDIJOB_BEISPIELE[0], 1);
    const parameter = [
        { name: 'Untere Grenze (Geringfügigkeitsgrenze)', wert: `${euro(m.g, 0)} im Monat`, p: SV_GELTEND.geringfuegigkeitsgrenze },
        { name: 'Obere Grenze des Übergangsbereichs', wert: `${euro(m.a, 0)} im Monat`, p: SV_GELTEND.uebergangsbereichObergrenze },
        { name: 'Faktor F', wert: m.fText, p: SV_GELTEND.faktorF },
    ];

    const results = (
        <>
            <Balkendiagramm
                id="diagramm-midijob"
                titel="Sozialabgaben im Übergangsbereich"
                kernaussage="Dein Anteil im Monat steigt von der unteren zur oberen Grenze an und erreicht dort die normalen Beitragssätze."
                maximum={Math.max(...verlauf.map((v) => v.regulaer))}
                zeilen={verlauf.map((v) => ({
                    titel: `${euro(v.brutto, 0)} brutto`,
                    balken: [
                        { name: 'Midijob', wert: v.midijob, text: euro(v.midijob), farbe: ANTEIL_FARBEN.sozial },
                        { name: 'bei normalen Sätzen', wert: v.regulaer, text: euro(v.regulaer), farbe: ANTEIL_FARBEN.steuern },
                    ],
                }))}
                quelle={`eigene Berechnung, Parameter ${JAHR}, Steuerklasse I.`}
            />
            <Tabelle
                id="tabelle-midijob"
                titel={`Midijob ${JAHR}: Abzüge und Netto im Monat`}
                erlaeuterung="Steuerklasse I. Sozialabgaben des Arbeitnehmers im Übergangsbereich, verglichen mit normalen Beitragssätzen auf dasselbe Brutto."
                kopf={['Brutto', 'Sozialabgaben Midijob', 'bei normalen Sätzen', 'Entlastung', 'Steuern', 'Netto']}
                zeilen={m.zeilen.map((z) => ({
                    schluessel: String(z.brutto),
                    zellen: [euro(z.brutto, 0), euro(z.svMidijob), euro(z.svRegulaer), euro(z.entlastung), euro(z.steuern), euro(z.netto)],
                }))}
                fuss="Entlastung: Sozialabgaben bei normalen Sätzen minus Sozialabgaben im Übergangsbereich. Mit steigendem Brutto schmilzt sie ab und endet an der oberen Grenze."
            />
            <Tabelle
                id="tabelle-parameter-midijob"
                titel={`Grenzen und Faktor F ${JAHR}`}
                kopf={['Größe', 'Wert', 'Rechtsstatus', 'Quelle']}
                textSpalten={[2, 3]}
                zeilen={parameter.map((x) => ({
                    schluessel: x.name,
                    zellen: [
                        x.name,
                        x.wert,
                        `${RECHTSSTATUS_LABEL[x.p.rechtsstatus]} (${x.p.belastbarkeit})`,
                        <QuellenZeile key="q" quelle={x.p.quelle} />,
                    ],
                }))}
            />
            <section className={`${KARTE} space-y-3`} aria-labelledby="annahmen-midijob">
                <h2 id="annahmen-midijob" className="text-xl font-semibold text-white">Annahmen und Quellen</h2>
                <p className="text-sm leading-relaxed text-slate-300">{`${muster.annahmen}. Keine Einmalzahlungen, keine Freibeträge. Rechtsstand: ${muster.rechtsstand.bezeichnung}.`}</p>
                <p className="text-sm leading-relaxed text-slate-400">
                    {'Lohnsteuer: '}
                    <QuellenZeile quelle={{ ...PAP_QUELLE, fundstelle: `Version ${PAP_META.version}`, stand: PAP_META.stand.slice(0, 10) }} />
                    {'.'}
                </p>
            </section>
        </>
    );

    const inhalt = (
        <>
            <article className="space-y-4">
                <h2 className="text-2xl font-bold text-white">So funktioniert der Übergangsbereich</h2>
                <p className="leading-relaxed text-slate-400">{m.grenzenText}</p>
                <p className="leading-relaxed text-slate-400">{m.faktorText}</p>
                <p className="leading-relaxed text-slate-400">{m.rentenHinweis}</p>
            </article>
            <article className="space-y-4">
                <h2 className="text-2xl font-bold text-white">Was hier nicht abgebildet ist</h2>
                <p className="leading-relaxed text-slate-400">
                    Bis zur unteren Grenze liegt ein Minijob vor: Der Arbeitgeber zahlt Pauschalbeiträge, und die Steuer läuft üblicherweise
                    pauschal über den Arbeitgeber. Das rechnet dieser Rechner nicht über die Steuerklasse. Einmalzahlungen bei Mini- und
                    Midijobs sind nicht modelliert. Der Übergangsbereich ist hier nur für gesetzlich Versicherte abgebildet. Keine Steuerberatung.
                </p>
            </article>
        </>
    );

    return (
        <>
            <StructuredData pfad={PFAD} />
            <Themenseite
                pfad={PFAD}
                kicker={`Midijob ${JAHR}`}
                icon={<Layers className="h-5 w-5" aria-hidden="true" />}
                h1={`Midijob ${JAHR}: Grenzen, Faktor F und Netto im Übergangsbereich`}
                antwort={m.antwort}
                rechnerHref={beispielLink(musterfall(MIDIJOB_BEISPIELE[1], 1).eingabe, MIDIJOB_BEISPIELE[1], 'monat')}
                results={results}
                inhalt={inhalt}
                faq={m.faq}
            />
        </>
    );
}
