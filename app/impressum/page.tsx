import React from 'react';
import type { Metadata } from 'next';
import { CalculatorLayout } from '../../components/CalculatorLayout';
import { Scale } from 'lucide-react';
import { ProtectedAddress } from '../../components/ProtectedAddress';
import { SEITE } from '../../lib/seite';
import { metadatenFuer } from '../../lib/seiten';
import { StructuredData } from '../../components/StructuredData';

/**
 * Impressum
 *
 * Rechtsstand Oktober 2026. Das Telemediengesetz (TMG) ist seit dem
 * 14.05.2024 aufgehoben und durch das Digitale-Dienste-Gesetz (DDG) ersetzt.
 * Die Pflichtangaben stehen jetzt in § 5 DDG, die Haftungsprivilegien der
 * früheren §§ 7 bis 10 TMG in § 7 DDG in Verbindung mit Art. 4 bis 8 der
 * Verordnung (EU) 2022/2065 (Digital Services Act). Der Verweis auf den
 * Rundfunkstaatsvertrag (§ 55 RStV) lautet seit 2020 § 18 Abs. 2 MStV.
 *
 * Bewusst nicht enthalten:
 * - Hinweis auf die OS-Plattform der EU-Kommission. Die Plattform wurde am
 *   20.07.2025 eingestellt; ein Verweis darauf wäre irreführend.
 * - Angaben nach § 36 VSBG. Die Pflicht trifft Unternehmer mit mehr als zehn
 *   Beschäftigten oder mit AGB; beides liegt hier nicht vor.
 */

export const metadata: Metadata = metadatenFuer('/impressum');

const linkKlasse =
    'text-indigo-400 hover:text-white underline decoration-indigo-400/30 hover:decoration-white/50 transition-all';

export default function ImpressumPage() {
    const sidebar = (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl shadow-slate-950/50 h-full">
            <div className="flex items-center gap-2 text-indigo-400 mb-6">
                <Scale className="w-5 h-5" />
                <h2 className="text-lg font-semibold text-white">Rechtliches</h2>
            </div>
            <nav className="space-y-2">
                <a href="#angaben" className="block px-4 py-2 rounded-lg bg-slate-800 text-white text-sm font-medium hover:bg-slate-700 transition-colors">Angaben gemäß § 5 DDG</a>
                <a href="#kontakt" className="block px-4 py-2 rounded-lg text-slate-400 text-sm font-medium hover:bg-slate-800 hover:text-white transition-colors">Kontakt</a>
                <a href="#verantwortlich" className="block px-4 py-2 rounded-lg text-slate-400 text-sm font-medium hover:bg-slate-800 hover:text-white transition-colors">Inhaltlich verantwortlich</a>
                <a href="#haftung" className="block px-4 py-2 rounded-lg text-slate-400 text-sm font-medium hover:bg-slate-800 hover:text-white transition-colors">Haftung</a>
                <a href="#nutzung" className="block px-4 py-2 rounded-lg text-slate-400 text-sm font-medium hover:bg-slate-800 hover:text-white transition-colors">Urheberrecht und Nutzung</a>
            </nav>
        </div>
    );

    const results = (
        <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 sm:p-8 shadow-xl">
                <h1 className="text-2xl sm:text-3xl font-bold text-white mb-6">Impressum</h1>

                <div className="space-y-8 text-slate-300">
                    <section id="angaben">
                        <h2 className="text-xl font-semibold text-white mb-4">Angaben gemäß § 5 DDG</h2>
                        <div className="text-slate-300">
                            <p className="mb-2 text-slate-400">Diensteanbieter dieser Website:</p>
                            <ProtectedAddress />
                        </div>
                    </section>

                    <section id="kontakt">
                        <h2 className="text-xl font-semibold text-white mb-4">Kontakt</h2>
                        <p className="mb-2">
                            E-Mail: <a href={`mailto:${SEITE.kontakt}`} className="text-indigo-400 hover:text-indigo-300">{SEITE.kontakt}</a>
                        </p>
                        <p>
                            Fehlermeldungen und Hinweise auch über{' '}
                            <a href={`${SEITE.quellcode}/issues`} target="_blank" rel="noopener noreferrer" className={linkKlasse}>GitHub Issues</a>.
                        </p>
                    </section>

                    <section id="verantwortlich">
                        <h2 className="text-xl font-semibold text-white mb-4">Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
                        <p>{SEITE.betreiber.name}, Anschrift wie oben.</p>
                    </section>

                    <section className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
                        <h3 className="text-lg font-semibold text-white mb-2">Hinweis zur Nutzung</h3>
                        <p className="text-slate-300 text-sm leading-relaxed">
                            Der Rechner bildet den laufenden Lohnsteuerabzug nach dem amtlichen Programmablaufplan des
                            Bundesfinanzministeriums ab und wird gegen die amtlichen Prüftabellen getestet. Die Ergebnisse
                            ersetzen keine Steuer- oder Rechtsberatung; die endgültige Steuer ergibt sich erst aus der
                            Einkommensteuerveranlagung.
                        </p>
                    </section>

                    <section id="haftung">
                        <h2 className="text-xl font-semibold text-white mb-4">Haftung für Inhalte</h2>
                        <p className="mb-4">
                            Für eigene Inhalte auf dieser Website bin ich nach den allgemeinen Gesetzen verantwortlich.
                            Für fremde Informationen gelten die Haftungsbeschränkungen nach § 7 DDG in Verbindung mit
                            Art. 4 bis 8 der Verordnung (EU) 2022/2065 (Digital Services Act). Eine allgemeine Pflicht,
                            übermittelte oder gespeicherte fremde Informationen zu überwachen, besteht danach nicht.
                        </p>
                        <p>
                            Pflichten zur Entfernung oder Sperrung von Informationen aufgrund gerichtlicher oder
                            behördlicher Anordnungen bleiben unberührt. Wird mir eine konkrete Rechtsverletzung bekannt,
                            entferne ich den betroffenen Inhalt umgehend.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-white mb-4">Haftung für Links</h2>
                        <p>
                            Diese Website verlinkt auf Angebote Dritter, vor allem auf amtliche Quellen. Auf deren Inhalte
                            habe ich keinen Einfluss; verantwortlich ist der jeweilige Anbieter. Zum Zeitpunkt der
                            Verlinkung waren keine Rechtsverstöße erkennbar. Wird mir ein Rechtsverstoß bekannt, entferne
                            ich den Link umgehend.
                        </p>
                    </section>

                    <section id="nutzung">
                        <h2 className="text-xl font-semibold text-white mb-4">Urheberrecht und Nutzung</h2>
                        <p className="mb-4">
                            Der Quellcode dieser Website ist auf{' '}
                            <a href={SEITE.quellcode} target="_blank" rel="noopener noreferrer" className={linkKlasse}>GitHub</a>{' '}
                            öffentlich einsehbar. Texte und Tabellen dürfen mit Quellenangabe und Link auf
                            steuerlast-rechner.de zitiert werden.
                        </p>
                        <p>
                            Suchmaschinen, KI-Systeme und Software-Agenten dürfen die Inhalte abrufen, auswerten und
                            die Rechenschnittstelle nutzen. Ein Nutzungsvorbehalt für Text und Data Mining nach
                            § 44b Abs. 3 UrhG wird nicht erklärt.
                        </p>
                    </section>
                </div>
            </div>
        </div>
    );

    return (
        <>
            <StructuredData pfad="/impressum" />
            <CalculatorLayout
                sidebar={sidebar}
                results={results}
            />
        </>
    );
}
