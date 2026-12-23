import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Calculator, Banknote } from 'lucide-react';
import { CalculatorLayout } from '../../../components/CalculatorLayout';
import { StructuredData } from '../../../components/StructuredData';
import { Karten } from '../../../components/themen/Bausteine';
import { Nettobalken } from '../../../components/themen/Nettobalken';
import { beispielLink } from '../../../lib/themen/rechner-links';
import { PAP_META, SV_GELTEND, RECHTSSTAND_GELTEND } from '../../../lib/tax';
import { metadatenFuer } from '../../../lib/seiten';
import { euro, STEUERKLASSE_ROEMISCH } from '../../../lib/schnittstelle/nettoabfrage';
import {
    antwortsatz,
    bruttoText,
    entsprechung,
    nachbarn,
    STUFEN,
    stufeAusSlug,
    stufenDaten,
    ueberschrift,
} from '../../../lib/stufen';
import type { Stufe } from '../../../lib/stufen';

/**
 * Gehaltsstufen-Seiten: „Wie viel netto bleibt von X € brutto?“
 *
 * Statisch erzeugt, eine Seite je Stufe aus `lib/stufen.ts`. Alle Zahlen
 * kommen aus `berechne()` (über `stufenDaten`), die Sätze entstehen als ganze
 * Zeichenketten - so geht in JSX kein Leerraum neben Ausdrücken verloren.
 */

const JAHR = RECHTSSTAND_GELTEND.jahr;
const KARTE = 'rounded-xl border border-slate-800 bg-slate-900 p-5 sm:p-6';
const LINK = 'text-indigo-300 underline decoration-indigo-400/40 hover:text-white';

export const dynamicParams = false;

export function generateStaticParams() {
    return STUFEN.map((s) => ({ stufe: s.slug }));
}

type Props = { params: Promise<{ stufe: string }> };

async function ladeStufe(params: Props['params']): Promise<Stufe> {
    const stufe = stufeAusSlug((await params).stufe);
    if (!stufe) notFound();
    return stufe;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    return metadatenFuer((await ladeStufe(params)).pfad);
}

function Seitenlink({ stufe, text }: { stufe: Stufe; text: string }) {
    return <Link href={stufe.pfad} className={LINK}>{text}</Link>;
}

function kurz(s: Stufe): string {
    return `${euro(s.brutto, 0)} im ${s.zeitraum === 'monat' ? 'Monat' : 'Jahr'}`;
}

/** Knopf zum Rechner; `rechnerHref` erlaubt später, Werte mitzugeben. */
function RechnerKnopf({ rechnerHref = '/' }: { rechnerHref?: string }) {
    return (
        <Link
            href={rechnerHref}
            className="druck-aus flex min-h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-500"
        >
            <Calculator className="h-4 w-4" />
            Mit eigenen Angaben rechnen
        </Link>
    );
}

export default async function Gehaltsstufe({ params }: Props) {
    const stufe = await ladeStufe(params);
    const d = stufenDaten(stufe);
    const e = d.standard.ergebnis;
    const monat = (jahresbetrag: number) => euro(jahresbetrag / 12);
    const { zurueck, weiter } = nachbarn(stufe);
    const gegenstueck = entsprechung(stufe);
    const zusatzQuelle = SV_GELTEND.kvZusatzDurchschnitt.quelle;
    const standardNetto = e.netto.monat;

    const posten: Array<[string, number]> = [
        ['Lohnsteuer', e.steuern.lohnsteuer],
        ['Solidaritätszuschlag', e.steuern.soli],
        ['Kirchensteuer', e.steuern.kirchensteuer],
        ['Rentenversicherung', e.sozialabgaben.rv],
        ['Arbeitslosenversicherung', e.sozialabgaben.av],
        ['Krankenversicherung', e.sozialabgaben.kv],
        ['Pflegeversicherung', e.sozialabgaben.pv],
    ];
    const arbeitgeber: Array<[string, number]> = [
        ['Rentenversicherung', e.arbeitgeber.rv],
        ['Arbeitslosenversicherung', e.arbeitgeber.av],
        ['Krankenversicherung', e.arbeitgeber.kv],
        ['Pflegeversicherung', e.arbeitgeber.pv],
    ];
    // Hinweise der Berechnung; die beiden Standardsätze stehen unten ohnehin.
    const hinweise = d.standard.hinweise.filter((h) => h !== 'Keine Steuerberatung.');

    const sidebar = (
        <section className={`${KARTE} h-full space-y-5`}>
            <div className="flex items-center gap-2 text-indigo-400">
                <Banknote className="h-5 w-5" />
                <span className="text-sm font-semibold uppercase tracking-wider">Netto {JAHR}</span>
            </div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">{ueberschrift(stufe)}</h1>
            <p className="leading-relaxed text-slate-300">{antwortsatz(d)}</p>
            <p className="leading-relaxed text-slate-400">
                {`Von 100 € mehr Brutto im Monat bleiben dir in dieser Lage ${euro(d.vonHundert)}.`}
            </p>
            <Nettobalken netto={e.netto.monat} steuern={e.steuern.summe / 12} sozial={e.sozialabgaben.summe / 12} />
            <RechnerKnopf rechnerHref={beispielLink(d.standard.eingabe, stufe.brutto, stufe.zeitraum)} />
        </section>
    );

    const results = (
        <div className="space-y-5 sm:space-y-6">
            <section className={KARTE} aria-labelledby="klassen">
                <h2 id="klassen" className="mb-3 text-xl font-semibold text-white">
                    {`Netto bei ${bruttoText(stufe)} nach Steuerklasse`}
                </h2>
                <p className="mb-3 text-xs text-slate-400 sm:hidden">
                    {`Netto ${JAHR}, kinderlos und ohne Kirchensteuer (Steuerklasse II mit einem Kind)`}
                </p>
                <Karten
                    className="sm:hidden"
                    kopf={['Steuerklasse', 'Netto im Monat', 'Netto im Jahr', 'Abgabenquote']}
                    zeilen={d.klassen.map(({ steuerklasse, mitKind, antwort }) => ({
                        schluessel: String(steuerklasse),
                        zellen: [
                            `Steuerklasse ${STEUERKLASSE_ROEMISCH[steuerklasse]}${mitKind ? ' (1 Kind)' : ''}`,
                            euro(antwort.netto.monat),
                            euro(antwort.netto.jahr),
                            `${antwort.ergebnis.quoten.abgabenquote.toLocaleString('de-DE', { maximumFractionDigits: 1 })} %`,
                        ],
                    }))}
                />
                <table className="hidden w-full text-right text-xs tabular-nums sm:table sm:text-sm">
                    <caption className="mb-2 text-left text-slate-400">
                        {`Netto ${JAHR} nach Steuerklasse bei ${bruttoText(stufe)}, kinderlos und ohne Kirchensteuer (Steuerklasse II mit einem Kind)`}
                    </caption>
                    <thead className="text-slate-400">
                        <tr className="border-b border-slate-800">
                            <th scope="col" className="pb-2 text-left font-medium">Steuerklasse</th>
                            <th scope="col" className="pb-2 font-medium">Netto im Monat</th>
                            <th scope="col" className="pb-2 font-medium">Netto im Jahr</th>
                            <th scope="col" className="pb-2 font-medium">Abgabenquote</th>
                        </tr>
                    </thead>
                    <tbody className="text-slate-300">
                        {d.klassen.map(({ steuerklasse, mitKind, antwort }) => (
                            <tr key={steuerklasse} className="border-b border-slate-800/60 last:border-0">
                                <th scope="row" className="py-2 text-left font-medium text-white">
                                    {`${STEUERKLASSE_ROEMISCH[steuerklasse]}${mitKind ? ' (1 Kind)' : ''}`}
                                </th>
                                <td className="py-2 text-white">{euro(antwort.netto.monat)}</td>
                                <td className="py-2">{euro(antwort.netto.jahr)}</td>
                                <td className="py-2">{`${antwort.ergebnis.quoten.abgabenquote.toLocaleString('de-DE', { maximumFractionDigits: 1 })} %`}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p className="mt-3 text-xs leading-relaxed text-slate-400">
                    Steuerklasse IV rechnet bei gleicher Eingabe wie I. III und V gehören zusammen: III senkt den
                    laufenden Abzug, V erhöht ihn, ausgeglichen wird erst in der Steuererklärung.
                </p>
            </section>

            <section className={KARTE} aria-labelledby="varianten">
                <h2 id="varianten" className="mb-3 text-xl font-semibold text-white">Mit Kirchensteuer oder Kind</h2>
                <Karten
                    className="sm:hidden"
                    kopf={['Variante', 'Netto im Monat', 'Netto im Jahr', 'Unterschied im Monat']}
                    zeilen={d.varianten.map(({ bezeichnung, antwort }, i) => ({
                        schluessel: bezeichnung,
                        zellen: [
                            bezeichnung,
                            euro(antwort.netto.monat),
                            euro(antwort.netto.jahr),
                            i === 0 ? '–' : euro(antwort.netto.monat - standardNetto),
                        ],
                    }))}
                />
                <table className="hidden w-full text-right text-xs tabular-nums sm:table sm:text-sm">
                    <caption className="mb-2 text-left text-slate-400">
                        {`Netto ${JAHR} in Steuerklasse I bei ${bruttoText(stufe)}, Varianten im Vergleich`}
                    </caption>
                    <thead className="text-slate-400">
                        <tr className="border-b border-slate-800">
                            <th scope="col" className="pb-2 text-left font-medium">Variante</th>
                            <th scope="col" className="pb-2 font-medium">Netto im Monat</th>
                            <th scope="col" className="pb-2 font-medium">Netto im Jahr</th>
                            <th scope="col" className="pb-2 font-medium">Unterschied im Monat</th>
                        </tr>
                    </thead>
                    <tbody className="text-slate-300">
                        {d.varianten.map(({ bezeichnung, antwort }, i) => (
                            <tr key={bezeichnung} className="border-b border-slate-800/60 last:border-0">
                                <th scope="row" className="py-2 text-left font-medium text-white">{bezeichnung}</th>
                                <td className="py-2 text-white">{euro(antwort.netto.monat)}</td>
                                <td className="py-2">{euro(antwort.netto.jahr)}</td>
                                <td className="py-2">{i === 0 ? '–' : euro(antwort.netto.monat - standardNetto)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p className="mt-3 text-xs leading-relaxed text-slate-400">
                    {'Kirchensteuer nach dem Satz des angenommenen Bundeslands (siehe Annahmen). ' +
                        'Das Kind wirkt über Pflegeversicherung (kein Kinderlosenzuschlag) und Kinderfreibetrag; Kindergeld ist nicht Teil des Nettos.'}
                </p>
            </section>

            <section className={KARTE} aria-labelledby="abzuege">
                <h2 id="abzuege" className="mb-3 text-xl font-semibold text-white">Abzüge in Steuerklasse I</h2>
                <table className="w-full text-right text-xs tabular-nums sm:text-sm">
                    <caption className="mb-2 text-left text-slate-400">
                        {`Abzüge ${JAHR} bei ${bruttoText(stufe)} in Steuerklasse I, kinderlos und ohne Kirchensteuer`}
                    </caption>
                    <thead className="text-slate-400">
                        <tr className="border-b border-slate-800">
                            <th scope="col" className="pb-2 text-left font-medium">Posten</th>
                            <th scope="col" className="pb-2 font-medium">Im Monat</th>
                            <th scope="col" className="pb-2 font-medium">Im Jahr</th>
                        </tr>
                    </thead>
                    <tbody className="text-slate-300">
                        <tr className="border-b border-slate-800/60">
                            <th scope="row" className="py-2 text-left font-medium text-white">Brutto</th>
                            <td className="py-2">{euro(d.brutto.monat)}</td>
                            <td className="py-2">{euro(d.brutto.jahr)}</td>
                        </tr>
                        {posten.map(([name, jahresbetrag]) => (
                            <tr key={name} className="border-b border-slate-800/60">
                                <th scope="row" className="py-2 pr-2 text-left font-normal hyphens-auto break-words">{name}</th>
                                <td className="py-2">{monat(jahresbetrag)}</td>
                                <td className="py-2">{euro(jahresbetrag)}</td>
                            </tr>
                        ))}
                        <tr>
                            <th scope="row" className="py-2 text-left font-medium text-white">Netto</th>
                            <td className="py-2 text-white">{euro(e.netto.monat)}</td>
                            <td className="py-2 text-white">{euro(e.netto.jahr)}</td>
                        </tr>
                    </tbody>
                </table>

                <table className="mt-6 w-full text-right text-xs tabular-nums sm:text-sm">
                    <caption className="mb-2 text-left text-slate-400">
                        {`Was der Arbeitgeber zusätzlich zahlt, ${JAHR} bei ${bruttoText(stufe)}`}
                    </caption>
                    <thead className="text-slate-400">
                        <tr className="border-b border-slate-800">
                            <th scope="col" className="pb-2 text-left font-medium">Arbeitgeberanteil</th>
                            <th scope="col" className="pb-2 font-medium">Im Monat</th>
                            <th scope="col" className="pb-2 font-medium">Im Jahr</th>
                        </tr>
                    </thead>
                    <tbody className="text-slate-300">
                        {arbeitgeber.map(([name, jahresbetrag]) => (
                            <tr key={name} className="border-b border-slate-800/60">
                                <th scope="row" className="py-2 pr-2 text-left font-normal hyphens-auto break-words">{name}</th>
                                <td className="py-2">{monat(jahresbetrag)}</td>
                                <td className="py-2">{euro(jahresbetrag)}</td>
                            </tr>
                        ))}
                        <tr>
                            <th scope="row" className="py-2 pr-2 text-left font-medium text-white hyphens-auto">Arbeitgeberkosten gesamt</th>
                            <td className="py-2 text-white">{monat(e.arbeitgeber.gesamtkosten)}</td>
                            <td className="py-2 text-white">{euro(e.arbeitgeber.gesamtkosten)}</td>
                        </tr>
                    </tbody>
                </table>
            </section>

            <section className={KARTE} aria-labelledby="grenze">
                <h2 id="grenze" className="mb-3 text-xl font-semibold text-white">Was von 100 € mehr Brutto bleibt</h2>
                <p className="leading-relaxed text-slate-300">
                    {`Von 100 € mehr Brutto im Monat bleiben bei ${bruttoText(stufe)} in Steuerklasse I ${euro(d.vonHundert)} netto. ` +
                        `Die Grenzabgabenquote beträgt ${e.quoten.grenzabgabenquote.toLocaleString('de-DE', { maximumFractionDigits: 2 })} %, ` +
                        `davon ${e.quoten.grenzsteuerquote.toLocaleString('de-DE', { maximumFractionDigits: 2 })} % Steuern. ` +
                        `Im Durchschnitt gehen ${e.quoten.abgabenquote.toLocaleString('de-DE', { maximumFractionDigits: 2 })} % des Bruttos ab.`}
                </p>
            </section>

            <section className={`${KARTE} space-y-3`} aria-labelledby="annahmen">
                <h2 id="annahmen" className="text-xl font-semibold text-white">Annahmen und Grenzen</h2>
                <p className="text-sm leading-relaxed text-slate-300">
                    {`Rechtsstand: ${d.standard.rechtsstand.bezeichnung}. Annahmen: ${d.standard.annahmen}. Keine Einmalzahlungen, keine Freibeträge.`}
                </p>
                <p className="text-sm leading-relaxed text-slate-400">
                    {'Der Zusatzbeitrag ist der durchschnittliche Satz nach '}
                    {zusatzQuelle.url ? (
                        <a href={zusatzQuelle.url} target="_blank" rel="noopener noreferrer" className={LINK}>
                            {zusatzQuelle.fundstelle}
                        </a>
                    ) : zusatzQuelle.fundstelle}
                    {'; deine Kasse kann davon abweichen.'}
                </p>
                <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-400">
                    {hinweise.map((h) => <li key={h}>{h}</li>)}
                    {d.standard.nichtModelliert.map((h) => <li key={h}>{`Nicht modelliert: ${h}`}</li>)}
                </ul>
                <p className="text-sm leading-relaxed text-slate-400">
                    {`Berechnet nach dem amtlichen Programmablaufplan ${PAP_META.jahr} des Bundesfinanzministeriums, Version ${PAP_META.version}. Keine Steuerberatung.`}
                </p>
            </section>
        </div>
    );

    const inhalt = (
        <nav aria-label="Weitere Gehaltsstufen" className="max-w-none">
            <h2 className="mb-3 text-2xl font-bold text-white">Weiter rechnen</h2>
            <ul className="space-y-2 leading-relaxed text-slate-400">
                <li>
                    <Link href="/" className={LINK}>Rechner mit eigenen Angaben</Link>
                    {' – Bundesland, Krankenkasse, Kinder und Bonus selbst eingeben.'}
                </li>
                <li>
                    <Link href="/brutto-netto-tabelle" className={LINK}>{`Brutto-Netto-Tabelle ${JAHR}`}</Link>
                    {' – alle Gehaltsstufen und Steuerklassen im Überblick.'}
                </li>
                {zurueck && (
                    <li>{'Weniger: '}<Seitenlink stufe={zurueck} text={`${euro(zurueck.brutto, 0)} brutto im ${zurueck.zeitraum === 'monat' ? 'Monat' : 'Jahr'}`} /></li>
                )}
                {weiter && (
                    <li>{'Mehr: '}<Seitenlink stufe={weiter} text={`${euro(weiter.brutto, 0)} brutto im ${weiter.zeitraum === 'monat' ? 'Monat' : 'Jahr'}`} /></li>
                )}
                <li>
                    {gegenstueck.genau
                        ? `${stufe.zeitraum === 'monat' ? 'Dasselbe Gehalt als Jahresbrutto: ' : 'Dasselbe Gehalt als Monatsbrutto: '}`
                        : `${stufe.zeitraum === 'monat' ? 'Nächstliegendes Jahresbrutto: ' : 'Nächstliegendes Monatsbrutto: '}`}
                    <Seitenlink stufe={gegenstueck.stufe} text={kurz(gegenstueck.stufe)} />
                    {'.'}
                </li>
            </ul>
        </nav>
    );

    return (
        <>
            <StructuredData pfad={stufe.pfad} />
            <CalculatorLayout sidebar={sidebar} results={results} content={inhalt} />
        </>
    );
}
