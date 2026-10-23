import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Calculator, Table2 } from 'lucide-react';
import { CalculatorLayout } from '../../components/CalculatorLayout';
import { PAP_META, SV_2026 } from '../../lib/tax';
import { SEITE } from '../../lib/seite';
import {
    euro,
    musterfall,
    STEUERKLASSE_ROEMISCH,
    TABELLEN_STEUERKLASSEN,
    TABELLEN_STUFEN_MONAT,
} from '../../lib/schnittstelle/nettoabfrage';

/**
 * Brutto-Netto-Tabelle
 *
 * Fertig gerechnete Werte für typische Gehälter, serverseitig erzeugt. Die
 * Startseite rechnet erst nach einer Eingabe und enthält für Suchmaschinen
 * und KI-Crawler (die meist kein JavaScript ausführen) keine einzige
 * konkrete Zahl. Diese Seite liefert zitierfähige Werte samt Annahmen.
 *
 * Alle Zahlen kommen aus `musterfall()` und damit aus `berechne()` - dieselbe
 * Rechnung wie Oberfläche und Schnittstelle, abgesichert durch den
 * Prüftabellen-Test. Die Seite wird beim Build statisch erzeugt.
 */

const JAHR = PAP_META.jahr;
const KARTE = 'rounded-xl border border-slate-800 bg-slate-900 p-5 sm:p-6';

export const metadata: Metadata = {
    title: `Brutto-Netto-Tabelle ${JAHR}: Netto nach Steuerklasse`,
    description:
        `Was bleibt ${JAHR} netto vom Brutto? Monatsnetto für ${euro(TABELLEN_STUFEN_MONAT[0], 0)} bis ` +
        `${euro(TABELLEN_STUFEN_MONAT[TABELLEN_STUFEN_MONAT.length - 1], 0)} brutto in den Steuerklassen I, III, V und VI – ` +
        `nach dem amtlichen Verfahren des Bundesfinanzministeriums.`,
    alternates: { canonical: '/brutto-netto-tabelle' },
    openGraph: {
        title: `Brutto-Netto-Tabelle ${JAHR}`,
        description: `Monatsnetto ${JAHR} nach Steuerklasse, nach dem amtlichen Verfahren berechnet.`,
        url: '/brutto-netto-tabelle',
        siteName: SEITE.name,
        locale: 'de_DE',
        type: 'website',
    },
};

const KURZ_STUFEN = [2000, 3000, 4000, 5000];

export default function BruttoNettoTabelle() {
    const zeilen = TABELLEN_STUFEN_MONAT.map((brutto) => ({
        brutto,
        klassen: TABELLEN_STEUERKLASSEN.map((k) => musterfall(brutto, k)),
    }));
    const muster = zeilen[0].klassen[0];
    const zusatzQuelle = SV_2026.kvZusatzDurchschnitt.quelle;

    // Titel und Kurzantworten stehen in der linken Spalte, weil sie auf dem
    // Handy zuerst erscheint - dort soll die Seite mit der Antwort beginnen,
    // nicht mit den Annahmen.
    const sidebar = (
        <section className={`${KARTE} h-full space-y-5`}>
            <div className="flex items-center gap-2 text-indigo-400">
                <Table2 className="h-5 w-5" />
                <span className="text-sm font-semibold uppercase tracking-wider">Netto {JAHR}</span>
            </div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">Brutto-Netto-Tabelle {JAHR}</h1>
            <p className="leading-relaxed text-slate-400">
                Was bleibt {JAHR} netto vom Brutto? Die Tabellen zeigen das Monatsnetto für typische
                Gehälter, berechnet nach dem amtlichen Programmablaufplan des Bundesfinanzministeriums,
                mit dem auch Lohnabrechnungen arbeiten.
            </p>
            <div>
                <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-slate-400">Kurz gesagt</h2>
                <ul className="space-y-1.5 text-slate-300">
                    {KURZ_STUFEN.map((brutto) => {
                        const r = musterfall(brutto, 1);
                        return (
                            <li key={brutto}>
                                Bei <strong className="text-white">{euro(brutto, 0)} brutto</strong> im Monat bleiben {JAHR} in
                                Steuerklasse I <strong className="text-white">{euro(r.netto.monat)} netto</strong>.
                            </li>
                        );
                    })}
                </ul>
            </div>
            <Link
                href="/"
                className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-500"
            >
                <Calculator className="h-4 w-4" />
                Mit eigenen Angaben rechnen
            </Link>
        </section>
    );

    const annahmen = (
        <section className={`${KARTE} space-y-3`} aria-labelledby="annahmen">
            <h2 id="annahmen" className="text-xl font-semibold text-white">Annahmen</h2>
            <p className="text-sm leading-relaxed text-slate-300">{muster.annahmen}.</p>
            <p className="text-sm leading-relaxed text-slate-400">
                Keine Einmalzahlungen, keine Freibeträge. Zusatzbeitrag: durchschnittlicher Satz nach{' '}
                {zusatzQuelle.url ? (
                    <a href={zusatzQuelle.url} target="_blank" rel="noopener noreferrer" className="text-indigo-300 underline decoration-indigo-400/40 hover:text-white">
                        {zusatzQuelle.fundstelle}
                    </a>
                ) : zusatzQuelle.fundstelle}
                . Deine Kasse kann davon abweichen.
            </p>
            <p className="text-sm leading-relaxed text-slate-400">
                Rechtsstand: {muster.rechtsstand.bezeichnung}. Lohnsteuer nach dem amtlichen
                Programmablaufplan {PAP_META.jahr}, Version {PAP_META.version}, automatisch gegen die
                amtlichen Prüftabellen getestet.
            </p>
        </section>
    );

    const results = (
        <div className="space-y-5 sm:space-y-6">
            <section className={KARTE} aria-labelledby="tabelle-steuerklassen">
                <h2 id="tabelle-steuerklassen" className="mb-1 text-xl font-semibold text-white">Monatsnetto nach Steuerklasse</h2>
                <p className="mb-4 text-sm text-slate-400">Netto im Monat, auf volle Euro gerundet.</p>
                <table className="w-full text-right text-xs tabular-nums sm:text-sm">
                    <thead className="text-slate-400">
                        <tr className="border-b border-slate-800">
                            <th scope="col" className="pb-2 text-left font-medium">Brutto</th>
                            {TABELLEN_STEUERKLASSEN.map((k) => (
                                <th key={k} scope="col" className="pb-2 font-medium">
                                    {k === 1 ? 'I / IV' : STEUERKLASSE_ROEMISCH[k]}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="text-slate-300">
                        {zeilen.map(({ brutto, klassen }) => (
                            <tr key={brutto} id={`brutto-${brutto}`} className="border-b border-slate-800/60 last:border-0">
                                <th scope="row" className="py-2 text-left font-medium text-white">{euro(brutto, 0)}</th>
                                {klassen.map((r, i) => (
                                    <td key={TABELLEN_STEUERKLASSEN[i]} className="py-2">{euro(r.netto.monat, 0)}</td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p className="mt-4 text-xs text-slate-400">
                    Quelle: eigene Berechnung nach dem Programmablaufplan {PAP_META.jahr} des BMF, Version {PAP_META.version}.
                </p>
            </section>

            <section className={KARTE} aria-labelledby="tabelle-abzuege">
                <h2 id="tabelle-abzuege" className="mb-1 text-xl font-semibold text-white">Abzüge in Steuerklasse I</h2>
                <p className="mb-4 text-sm text-slate-400">
                    Pro Monat, auf volle Euro gerundet. Steuern: Lohnsteuer und Solidaritätszuschlag.
                </p>
                <table className="w-full text-right text-xs tabular-nums sm:text-sm">
                    <thead className="text-slate-400">
                        <tr className="border-b border-slate-800">
                            <th scope="col" className="pb-2 text-left font-medium">Brutto</th>
                            <th scope="col" className="pb-2 font-medium">Steuern</th>
                            <th scope="col" className="pb-2 font-medium">Sozial&shy;abgaben</th>
                            <th scope="col" className="pb-2 font-medium">Netto</th>
                            <th scope="col" className="pb-2 font-medium">Quote</th>
                        </tr>
                    </thead>
                    <tbody className="text-slate-300">
                        {zeilen.map(({ brutto, klassen }) => {
                            const e = klassen[0].ergebnis;
                            return (
                                <tr key={brutto} className="border-b border-slate-800/60 last:border-0">
                                    <th scope="row" className="py-2 text-left font-medium text-white">{euro(brutto, 0)}</th>
                                    <td className="py-2">{euro(e.steuern.summe / 12, 0)}</td>
                                    <td className="py-2">{euro(e.sozialabgaben.summe / 12, 0)}</td>
                                    <td className="py-2 text-white">{euro(e.netto.monat, 0)}</td>
                                    <td className="py-2">{e.quoten.abgabenquote.toLocaleString('de-DE', { maximumFractionDigits: 1 })} %</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                <p className="mt-4 text-xs text-slate-400">
                    Quote: Steuern und Sozialabgaben in Prozent des Bruttos.
                </p>
            </section>

            {annahmen}
        </div>
    );

    const inhalt = (
        <article className="max-w-none">
            <h2 className="mb-4 text-2xl font-bold text-white">So liest du die Tabelle</h2>
            <p className="mb-4 leading-relaxed text-slate-400">
                <strong className="text-slate-200">Steuerklasse I</strong> gilt für Ledige,{' '}
                <strong className="text-slate-200">IV</strong> für Verheiratete mit ähnlichem Gehalt – bei gleichen
                Angaben ergeben beide denselben Abzug. <strong className="text-slate-200">III</strong> und{' '}
                <strong className="text-slate-200">V</strong> sind die Kombination für Paare mit ungleichem Gehalt:
                III senkt den laufenden Abzug, V erhöht ihn. Abgerechnet wird erst in der Steuererklärung.{' '}
                <strong className="text-slate-200">VI</strong> gilt für einen zweiten Job.
            </p>
            <p className="mb-4 leading-relaxed text-slate-400">
                Steuerklasse II setzt ein Kind voraus und fehlt deshalb in dieser Tabelle für Kinderlose. Bis{' '}
                {euro(SV_2026.uebergangsbereichObergrenze.wert, 0)} brutto im Monat liegt das Gehalt im
                Übergangsbereich (Midijob) mit ermäßigten Sozialabgaben.
            </p>
            <p className="leading-relaxed text-slate-400">
                Eigene Werte – mit deinem Bundesland, deiner Krankenkasse, Kindern oder Bonus – rechnest du im{' '}
                <Link href="/" className="text-indigo-300 underline decoration-indigo-400/40 hover:text-white">Rechner</Link>.
                Software und KI-Agenten erhalten dieselben Werte über die{' '}
                <a href="/llms.txt" className="text-indigo-300 underline decoration-indigo-400/40 hover:text-white">dokumentierte Schnittstelle</a>.
                Keine Steuerberatung.
            </p>
        </article>
    );

    return <CalculatorLayout sidebar={sidebar} results={results} content={inhalt} />;
}
