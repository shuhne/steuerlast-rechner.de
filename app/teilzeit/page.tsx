import React from 'react';
import type { Metadata } from 'next';
import { Clock } from 'lucide-react';
import { QuellenZeile, KARTE, Tabelle, Themenseite } from '../../components/themen/Bausteine';
import { StructuredData } from '../../components/StructuredData';
import { PAP_QUELLE } from '../../lib/herkunft';
import { euro } from '../../lib/schnittstelle/nettoabfrage';
import { metadatenFuer } from '../../lib/seiten';
import { PAP_META, SV_2026 } from '../../lib/tax';
import { teilzeit, TEILZEIT_WOCHENSTUNDEN } from '../../lib/themen';

/**
 * Lohnt sich Teilzeit?
 *
 * Alle Zahlen kommen aus `teilzeit()` (lib/themen/teilzeit.ts) und damit aus
 * `teilzeitanalyse()` und `berechne()`; die Seite setzt keinen Betrag selbst.
 */

const PFAD = '/teilzeit';
const JAHR = PAP_META.jahr;

export const metadata: Metadata = metadatenFuer(PFAD);

export default function TeilzeitSeite() {
    const t = teilzeit();
    const [vz] = t.zeilen;

    const results = (
        <>
            <Tabelle
                id="tabelle-teilzeit"
                titel={`Netto bei Vollzeit und Teilzeit ${JAHR}`}
                erlaeuterung={`Steuerklasse I, ${TEILZEIT_WOCHENSTUNDEN} Wochenstunden in Vollzeit. Beträge pro Monat, Netto je bezahlter Stunde (Wochenstunden × 52).`}
                kopf={['Arbeitszeit', 'Brutto', 'Netto', 'Netto gegenüber Vollzeit', 'Netto je Stunde', 'Grenzabgabenquote']}
                zeilen={t.zeilen.map((z) => ({
                    schluessel: String(z.anteil),
                    zellen: [
                        `${z.anteil} % (${z.stunden.toLocaleString('de-DE')} Std.)`,
                        euro(z.bruttoMonat, 0),
                        euro(z.nettoMonat),
                        z.nettoverlustProzent === 0
                            ? 'Basis'
                            : `−${z.nettoverlustProzent.toLocaleString('de-DE', { maximumFractionDigits: 1 })} %`,
                        euro(z.nettoJeStunde),
                        `${z.grenzabgabenquote.toLocaleString('de-DE', { maximumFractionDigits: 1 })} %`,
                    ],
                }))}
                fuss="Grenzabgabenquote: Anteil des nächsten Euro Brutto, der als Steuern und Sozialabgaben abgeht."
            />
            <section className={`${KARTE} space-y-3`} aria-labelledby="annahmen-teilzeit">
                <h2 id="annahmen-teilzeit" className="text-xl font-semibold text-white">Annahmen und Quellen</h2>
                <p className="text-sm leading-relaxed text-slate-300">{`${t.muster.annahmen}.`}</p>
                <p className="text-sm leading-relaxed text-slate-400">
                    {`Vollzeit-Gehalt ${euro(vz.bruttoMonat, 0)} im Monat, jeweils anteilig gekürzt; keine Einmalzahlungen, keine Freibeträge. Rechtsstand: ${t.muster.rechtsstand.bezeichnung}.`}
                </p>
                <ul className="space-y-1 text-sm leading-relaxed text-slate-400">
                    <li>
                        {'Lohnsteuer: '}
                        <QuellenZeile quelle={{ ...PAP_QUELLE, fundstelle: `Version ${PAP_META.version}`, stand: PAP_META.stand.slice(0, 10) }} />
                    </li>
                    <li>
                        {'Durchschnittsentgelt (Rente): '}
                        <QuellenZeile quelle={SV_2026.durchschnittsentgelt.quelle} />
                    </li>
                </ul>
            </section>
        </>
    );

    const inhalt = (
        <>
            <article className="space-y-4">
                <h2 className="text-2xl font-bold text-white">Warum das Netto langsamer sinkt als das Brutto</h2>
                <p className="leading-relaxed text-slate-400">{t.grenzabgabenText}</p>
                <p className="leading-relaxed text-slate-400">{t.rentenText}</p>
            </article>
            <article className="space-y-4">
                <h2 className="text-2xl font-bold text-white">Was hier nicht abgebildet ist</h2>
                <p className="leading-relaxed text-slate-400">
                    Gerechnet ist der laufende Lohnsteuerabzug, nicht die Einkommensteuerveranlagung. Nicht modelliert sind
                    Elterngeld, Kindergeld und Betreuungskosten, betriebliche Altersvorsorge und das Faktorverfahren.
                    Ob sich Teilzeit für dich lohnt, hängt auch von diesen Punkten ab; keine Steuerberatung.
                </p>
            </article>
        </>
    );

    return (
        <>
            <StructuredData pfad={PFAD} />
            <Themenseite
                pfad={PFAD}
                kicker={`Teilzeit ${JAHR}`}
                icon={<Clock className="h-5 w-5" aria-hidden="true" />}
                h1={`Lohnt sich Teilzeit? Netto ${JAHR} im Vergleich zu Vollzeit`}
                antwort={t.antwort}
                results={results}
                inhalt={inhalt}
                faq={t.faq}
            />
        </>
    );
}
