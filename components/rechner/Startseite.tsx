'use client';

import React, { useEffect } from 'react';
import { CalculatorLayout } from '../CalculatorLayout';
import { EingabePanel } from './EingabePanel';
import { ErgebnisPanel } from './ErgebnisPanel';
import { Analysen } from './Analysen';
import { Zeitreise1958 } from './Zeitreise1958';
import Link from 'next/link';
import { formatEuro, useRechner } from './useRechner';
import { PAP_META, RECHTSSTAND_GELTEND } from '../../lib/tax';
import { lesen } from '../../lib/rechner-link';

export function Startseite() {
    const r = useRechner();
    const { linkAnwenden } = r;

    // Werte aus "/#rechner?…" uebernehmen und danach aus der Adresszeile
    // nehmen: Das Gehalt soll weder dort noch im Verlauf stehen bleiben.
    useEffect(() => {
        const ausAdresse = () => {
            const link = lesen(window.location.hash);
            if (!link) return;
            linkAnwenden(link.werte, link.vollstaendig);
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
        };
        ausAdresse();
        window.addEventListener('hashchange', ausAdresse);
        return () => window.removeEventListener('hashchange', ausAdresse);
    }, [linkAnwenden]);

    const inhalt = (
        <article className="druck-aus prose prose-invert prose-slate max-w-none">
            <h2 className="mb-6 text-3xl font-bold text-white">Was du hier herausfindest</h2>
            <p className="mb-6 leading-relaxed text-slate-400">
                Wie viel von deinem Bruttogehalt tatsächlich bei dir ankommt — und warum. Der
                Rechner zeigt dir nicht nur die Zahl unter dem Strich, sondern auch, was passiert,
                wenn sich etwas ändert: weniger Stunden, mehr Gehalt, ein Bonus im Dezember.
            </p>

            <div className="my-10 grid gap-6 md:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
                    <h3 className="mb-3 text-xl font-semibold text-white">Lohnt sich Teilzeit?</h3>
                    <p className="leading-relaxed text-slate-400">
                        Weil die Steuer progressiv ist, sinkt dein Netto langsamer als deine
                        Arbeitszeit. Bei 80 Prozent verlierst du deutlich weniger als ein Fünftel —
                        dein Netto je Arbeitsstunde steigt sogar. Der Rechner zeigt dir die
                        Rechnung samt Auswirkung auf deine spätere Rente.
                    </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
                    <h3 className="mb-3 text-xl font-semibold text-white">Was bringt mehr Gehalt?</h3>
                    <p className="leading-relaxed text-slate-400">
                        Von 100 Euro mehr brutto bleibt bei mittleren Einkommen ungefähr die
                        Hälfte. Wo genau du stehst, hängt von den Beitragsbemessungsgrenzen ab —
                        darüber wird jeder weitere Euro spürbar günstiger. Nützlich vor dem
                        nächsten Gespräch mit deiner Führungskraft.
                    </p>
                </div>
            </div>

            <h2 className="mb-4 text-2xl font-bold text-white">Und wie sieht es morgen aus?</h2>
            <p className="mb-6 leading-relaxed text-slate-400">
                Beitragssätze steigen, Steuertarife ändern sich. Neben dem geltenden Recht kannst
                du deshalb durchrechnen, was die amtlichen Vorausberechnungen für 2030, 2035 und
                2039 bedeuten würden. Jedes Szenario sagt dir, worauf es beruht — auf einem
                Gesetzentwurf, einer Modellrechnung der Bundesregierung oder einer Annahme. So
                weißt du, wie viel Gewicht die Zahl hat.
            </p>

            <h2 className="mb-4 text-2xl font-bold text-white">Woher die Zahlen kommen</h2>
            <p className="mb-6 leading-relaxed text-slate-400">
                Gerechnet wird nach dem amtlichen Programmablaufplan des
                Bundesfinanzministeriums — demselben Verfahren, das auch die Lohnabrechnung deines
                Arbeitgebers verwendet. Jede Zahl im Ergebnis lässt sich über den Bereich
                &bdquo;Stand und Quellen&ldquo; bis zur Fundstelle zurückverfolgen.
            </p>
            <p className="mb-6 leading-relaxed text-slate-400">
                Fertig gerechnete Werte für typische Gehälter stehen in der{' '}
                <Link href="/brutto-netto-tabelle" className="text-indigo-300 underline decoration-indigo-400/40 hover:text-white">
                    Brutto-Netto-Tabelle {RECHTSSTAND_GELTEND.jahr}
                </Link>
                . Software und KI-Agenten können den Rechner über eine{' '}
                <a href="/llms.txt" className="text-indigo-300 underline decoration-indigo-400/40 hover:text-white">
                    dokumentierte Schnittstelle
                </a>{' '}
                direkt nutzen.
            </p>
            <p className="mb-6 leading-relaxed text-slate-400">
                Was der Rechner nicht leisten kann: Er bildet den laufenden Lohnsteuerabzug ab.
                Die endgültige Steuer ergibt sich erst aus deiner Einkommensteuererklärung.
                Betriebliche Altersvorsorge und Mehrfachbeschäftigung bleiben außen vor.
            </p>

            <p className="text-sm text-slate-400">
                Rechenkern: amtlicher Programmablaufplan {PAP_META.jahr}, Version {PAP_META.version},
                Stand {PAP_META.stand}. Keine Steuerberatung.
            </p>
        </article>
    );

    return (
        <>
        {r.ergebnis && r.ansicht === 'rechner' && <div className="druck-aus fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-slate-700 bg-slate-950/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
            <div aria-live="polite" aria-atomic="true"><p className="text-xs text-slate-300">{r.rechtsstand.rechtsstatus === 'geltendes_recht' ? 'Dein Netto' : 'Szenario-Netto'} / {r.monatlich ? 'Monat' : 'Jahr'}</p><p className="font-mono text-xl font-bold text-white">{formatEuro(r.monatlich ? r.ergebnis.netto.monat : r.ergebnis.netto.jahr)}</p></div>
            <Link href="#ergebnis" className="inline-flex min-h-11 items-center rounded-lg bg-indigo-600 px-3 text-sm font-semibold text-white">Zum Ergebnis</Link>
        </div>}
        <CalculatorLayout
            ueberschrift={<>Brutto-Netto-Rechner {RECHTSSTAND_GELTEND.jahr}: Dein Netto. Deine Arbeitszeit. Dein Blick auf morgen.</>}
            sidebar={<EingabePanel {...r} />}
            results={
                <div className="space-y-5 sm:space-y-6">
                    {r.ansicht === 'historisch' ? (
                        <Zeitreise1958 {...r} />
                    ) : (
                        <>
                            <ErgebnisPanel {...r} />
                            {r.ergebnis && <nav aria-label="Rechnerbereiche" className="druck-aus flex flex-wrap gap-4 border-t border-slate-800 pt-2 text-sm text-indigo-300 lg:hidden"><Link className="inline-flex min-h-11 items-center" href="#ergebnis">Ergebnis</Link><Link className="inline-flex min-h-11 items-center" href="#analysen">Analysen & Vergleiche</Link></nav>}
                            <Analysen {...r} />
                        </>
                    )}
                </div>
            }
            content={inhalt}
        />
        </>
    );
}
