import React from 'react';
import Link from 'next/link';
import { Calculator } from 'lucide-react';
import { CalculatorLayout } from '../CalculatorLayout';
import { datumDeutsch } from '../../lib/herkunft';
import { alleSeiten, letzteAenderung, seite } from '../../lib/seiten';
import { THEMEN_PFADE } from '../../lib/themen';
import type { FaqEintrag } from '../../lib/themen';
import type { Quelle } from '../../lib/tax';

/**
 * Gemeinsame Bausteine der Themenseiten (/teilzeit, /steuerklassen-paare,
 * /midijob, /2027). Reiner Servercode: alle Texte kommen als fertige
 * Zeichenketten aus `lib/themen.ts`, damit in JSX keine Leerzeichen neben
 * {Ausdrücken} verloren gehen und Seite, FAQ und JSON-LD denselben Wortlaut haben.
 */

export const KARTE = 'rounded-xl border border-slate-800 bg-slate-900 p-5 sm:p-6';
export const LINK = 'text-indigo-300 underline decoration-indigo-400/40 underline-offset-2 hover:text-white';

interface TabelleProps {
    id: string;
    titel: string;
    erlaeuterung?: string;
    kopf: string[];
    zeilen: Array<{ schluessel: string; zellen: React.ReactNode[] }>;
    /** Indizes der Spalten, die linksbündig stehen (Text statt Zahlen). */
    textSpalten?: number[];
    /** Spalten, deren Inhalt in der Kartenfassung selbst sagt, was er ist. */
    ohneBeschriftung?: number[];
    fuss?: React.ReactNode;
}

interface KartenProps {
    kopf: string[];
    zeilen: TabelleProps['zeilen'];
    className?: string;
    ohneBeschriftung?: number[];
}

/**
 * Schmale Fassung einer Tabelle: je Zeile eine Karte mit „Beschriftung: Wert“.
 * Seitliches Scrollen versteckt auf dem Handy die hinteren Spalten. Es ist
 * immer nur eine der beiden Fassungen sichtbar (`display: none`), also wird
 * auch nur eine vorgelesen.
 */
export function Karten({ kopf, zeilen, className = '', ohneBeschriftung = [] }: KartenProps) {
    return (
        <ul className={`space-y-3 text-sm tabular-nums ${className}`}>
            {zeilen.map((z) => (
                <li key={z.schluessel} className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
                    <p className="mb-2 font-medium text-white hyphens-auto break-words">{z.zellen[0]}</p>
                    <dl className="space-y-1">
                        {z.zellen.slice(1).map((zelle, i) => (
                            <div key={kopf[i + 1]} className="flex flex-wrap justify-between gap-x-3">
                                <dt className={ohneBeschriftung.includes(i + 1) ? 'sr-only' : 'text-slate-400'}>{`${kopf[i + 1]}:`}</dt>
                                <dd className={`min-w-0 text-slate-200 ${ohneBeschriftung.includes(i + 1) ? 'w-full' : 'ml-auto text-right'}`}>{zelle}</dd>
                            </div>
                        ))}
                    </dl>
                </li>
            ))}
        </ul>
    );
}

/** Barrierefreie Datentabelle: Caption, Spaltenköpfe mit scope, Zeilenkopf in der ersten Spalte. */
export function Tabelle({ id, titel, erlaeuterung, kopf, zeilen, textSpalten = [], ohneBeschriftung, fuss }: TabelleProps) {
    const ausrichtung = (i: number) => (textSpalten.includes(i) ? 'text-left' : 'text-right');
    return (
        <section className={KARTE} aria-labelledby={id}>
            <h2 id={id} className="mb-1 text-xl font-semibold text-white">{titel}</h2>
            {erlaeuterung && <p className="mb-4 text-sm text-slate-400">{erlaeuterung}</p>}
            <Karten kopf={kopf} zeilen={zeilen} ohneBeschriftung={ohneBeschriftung} className="sm:hidden" />
            {/* Zwischen 1024 und 1280 px ist die Ergebnisspalte schmal; dort darf die Tabelle notfalls scrollen. */}
            <div className="hidden overflow-x-auto sm:block" tabIndex={0} role="region" aria-label={`${titel} (Tabelle)`}>
                <table className="w-full text-xs tabular-nums sm:text-sm lg:text-xs xl:text-sm">
                    <caption className="sr-only">{erlaeuterung ? `${titel}. ${erlaeuterung}` : titel}</caption>
                    <thead className="text-slate-400">
                        <tr className="border-b border-slate-800">
                            {kopf.map((k, i) => (
                                <th key={k} scope="col" className={`pb-2 pr-2 align-bottom font-medium hyphens-auto last:pr-0 xl:pr-3 ${i === 0 ? 'text-left' : ausrichtung(i)}`}>{k}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="text-slate-300">
                        {zeilen.map((z) => (
                            <tr key={z.schluessel} className="border-b border-slate-800/60 align-top last:border-0">
                                {z.zellen.map((zelle, i) =>
                                    i === 0 ? (
                                        <th key={i} scope="row" className="py-2 pr-2 text-left font-medium text-white hyphens-auto last:pr-0 xl:pr-3">{zelle}</th>
                                    ) : (
                                        <td key={i} className={`py-2 pr-2 last:pr-0 xl:pr-3 ${ausrichtung(i)}`}>{zelle}</td>
                                    )
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {fuss && <p className="mt-4 text-xs leading-relaxed text-slate-400">{fuss}</p>}
        </section>
    );
}

/** Quellenangabe: Titel, Fundstelle, Link, Datum. Aus den Metadaten der Parameter. */
export function QuellenZeile({ quelle }: { quelle: Pick<Quelle, 'titel' | 'fundstelle' | 'url' | 'stand'> }) {
    const text = quelle.fundstelle ? `${quelle.titel}, ${quelle.fundstelle}` : quelle.titel;
    return (
        <>
            {quelle.url ? (
                <a href={quelle.url} target="_blank" rel="noopener noreferrer" className={LINK}>{text}</a>
            ) : (
                text
            )}
            {` (Stand ${datumDeutsch(quelle.stand)})`}
        </>
    );
}

interface ThemenseiteProps {
    pfad: string;
    kicker: string;
    icon: React.ReactNode;
    h1: string;
    /** Erster Absatz: die zitierfähige Antwort mit konkreter Zahl. */
    antwort: string;
    results: React.ReactNode;
    inhalt?: React.ReactNode;
    faq: FaqEintrag[];
    /** Zusatz unter der Antwort, etwa Kennzahlenkacheln. */
    einstieg?: React.ReactNode;
    /** Ziel des Rechner-Knopfs; so lassen sich später Werte übergeben. */
    rechnerHref?: string;
}

/** Rahmen einer Themenseite: H1 und Antwort zuerst, dann Rechnungen, Erläuterung, FAQ, Verweise. */
export function Themenseite({ pfad, kicker, icon, h1, antwort, results, inhalt, faq, einstieg, rechnerHref = '/' }: ThemenseiteProps) {
    const stand = letzteAenderung(pfad);
    // Nur Seiten, die das Register kennt: eine Themenseite, die (noch) fehlt, darf nicht den Build brechen.
    const vorhanden = new Set(alleSeiten().map((s) => s.pfad));
    const weitere = [...THEMEN_PFADE.filter((p) => p !== pfad), '/brutto-netto-tabelle', '/faq'].filter((p) => vorhanden.has(p));

    const sidebar = (
        <section className={`${KARTE} h-full space-y-5`}>
            <div className="flex items-center gap-2 text-indigo-400">
                {icon}
                <span className="text-sm font-semibold uppercase tracking-wider">{kicker}</span>
            </div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">{h1}</h1>
            <p className="leading-relaxed text-slate-300">{antwort}</p>
            {einstieg}
            <p className="text-sm text-slate-400">
                Stand: <time dateTime={stand}>{datumDeutsch(stand)}</time>. Keine Steuerberatung.
            </p>
            <Link
                href={rechnerHref}
                className="druck-aus flex min-h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-500"
            >
                <Calculator className="h-4 w-4" aria-hidden="true" />
                Mit eigenen Angaben rechnen
            </Link>
        </section>
    );

    const content = (
        <div className="space-y-10">
            {inhalt}
            <section aria-labelledby="fragen">
                <h2 id="fragen" className="mb-4 text-2xl font-bold text-white">Häufige Fragen</h2>
                <div className="space-y-6">
                    {faq.map((f) => (
                        <div key={f.question} className="border-b border-slate-800 pb-6 last:border-0 last:pb-0">
                            <h3 className="mb-2 text-lg font-semibold text-white">{f.question}</h3>
                            <p className="leading-relaxed text-slate-400">{f.answer}</p>
                        </div>
                    ))}
                </div>
            </section>
            <nav aria-labelledby="weiterlesen">
                <h2 id="weiterlesen" className="mb-3 text-xl font-semibold text-white">Weiterlesen</h2>
                <ul className="space-y-1.5 text-slate-400">
                    <li>
                        <Link href="/" className={LINK}>Brutto-Netto-Rechner</Link>
                        {': mit eigenen Angaben rechnen.'}
                    </li>
                    {weitere.map((p) => (
                        <li key={p}>
                            <Link href={p} className={LINK}>{seite(p).titel}</Link>
                            {`: ${seite(p).llms ?? seite(p).beschreibung}`}
                        </li>
                    ))}
                </ul>
                <p className="mt-4 text-sm text-slate-400">
                    Stand: <time dateTime={stand}>{datumDeutsch(stand)}</time>. Die Zahlen beschreiben den laufenden
                    Lohnsteuerabzug und sind keine Steuerberatung.
                </p>
            </nav>
        </div>
    );

    return <CalculatorLayout sidebar={sidebar} results={<div className="space-y-5 sm:space-y-6">{results}</div>} content={content} />;
}
