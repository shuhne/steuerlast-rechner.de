"use client";

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useStickyWennPasst } from './rechner/useStickyWennPasst';
import { ShieldCheck, Lock, Check, Github } from 'lucide-react';
import { Bildmarke } from './themen/Bildmarke';
import { PAP_META } from '../lib/tax/lohnsteuer';

/**
 * Themenseiten in der Fußzeile. Hier fest eingetragen statt aus dem Register
 * gelesen, weil diese Komponente im Browser-Bundle des Rechners liegt und das
 * Register Parameter und Prüftabellen mitzöge. `themen.test.ts` prüft, dass die
 * Pfade zu `THEMEN_PFADE` und zum Register passen.
 */
export const FUSSZEILE_THEMEN = [
    ['/teilzeit', 'Teilzeit'],
    ['/steuerklassen-paare', 'Steuerklassen für Paare'],
    ['/midijob', 'Midijob'],
    ['/2027', 'Änderungen 2027'],
] as const;

interface CalculatorLayoutProps {
    sidebar: React.ReactNode;
    results: React.ReactNode;
    content?: React.ReactNode;
    /**
     * Hauptüberschrift im Seitenkopf. Nur die Startseite setzt sie; FAQ und
     * Impressum tragen ihre H1 im Inhalt. Vorher war der Domainname auf jeder
     * Seite die H1 - Unterseiten hatten damit zwei, die Startseite keine, die
     * sagt, worum es geht.
     */
    ueberschrift?: React.ReactNode;
}

export function CalculatorLayout({ sidebar, results, content, ueberschrift }: CalculatorLayoutProps) {
    const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
    const { ref: sidebarRef, klassen: stickyKlassen, stil: stickyStil } = useStickyWennPasst();
    const privacyButtonRef = useRef<HTMLButtonElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);

    const handleFooterPrivacyClick = () => {
        // 1. Scroll to Top / Button
        if (privacyButtonRef.current) {
            privacyButtonRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
            // 2. Open Overlay
            setIsPrivacyOpen(true);
        }
    };

    useEffect(() => {
        const schliessen = (e: KeyboardEvent) => { if (e.key === 'Escape') { setIsPrivacyOpen(false); privacyButtonRef.current?.focus(); } };
        if (isPrivacyOpen) document.addEventListener('keydown', schliessen);
        return () => document.removeEventListener('keydown', schliessen);
    }, [isPrivacyOpen]);

    // Close when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                overlayRef.current &&
                !overlayRef.current.contains(event.target as Node) &&
                privacyButtonRef.current &&
                !privacyButtonRef.current.contains(event.target as Node)
            ) {
                setIsPrivacyOpen(false);
            }
        };

        // Only add listener if open
        if (isPrivacyOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isPrivacyOpen]);


    return (
        <div className="min-h-screen w-full bg-slate-950 px-4 py-5 sm:p-6 lg:p-8 font-sans selection:bg-indigo-500/30">
            <div className="mx-auto max-w-7xl">
                <header className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/60 pb-5 sm:mb-8 sm:pb-6">
                    <div className="min-w-0 space-y-2">
                        <p className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                            <Link href="/" className="inline-flex items-center gap-2 hover:text-indigo-400 transition-colors">
                                <Bildmarke className="h-2.5 w-7 shrink-0" />
                                steuerlast-rechner.de
                            </Link>
                        </p>
                        {ueberschrift ? (
                            <h1 className="text-sm leading-relaxed text-slate-400">{ueberschrift}</h1>
                        ) : (
                            <p className="text-sm leading-relaxed text-slate-400">
                                Dein Netto. Deine Arbeitszeit. Dein Blick auf morgen.
                            </p>
                        )}
                    </div>

                    {/* Privacy Button & Overlay */}
                    <div className="druck-aus relative shrink-0">
                        <button
                            ref={privacyButtonRef}
                            aria-expanded={isPrivacyOpen}
                            aria-controls="datenschutz-info"
                            onClick={() => setIsPrivacyOpen(!isPrivacyOpen)}
                            className="peer flex items-center min-h-11 gap-2 text-slate-400 hover:text-white transition-colors bg-slate-900/50 hover:bg-slate-800 px-3 py-1.5 rounded-full border border-slate-700/50 text-xs sm:text-sm font-medium backdrop-blur-sm"
                        >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Datenschutz
                        </button>

                        {/* Hover Overlay - Controlled by State OR Peer Hover */}
                        <div
                            ref={overlayRef}
                            id="datenschutz-info"
                            className={`absolute left-0 sm:left-auto sm:right-0 top-full mt-2 w-[calc(100vw-2rem)] max-w-[320px] sm:w-[320px] md:w-[350px] p-4 sm:p-6 bg-slate-900/95 border border-slate-700 rounded-xl shadow-2xl transition-all duration-200 z-50 backdrop-blur-md
                            ${isPrivacyOpen ? 'opacity-100 visible translate-y-0' : 'opacity-0 invisible translate-y-2 pointer-events-none'}`}
                        >
                            <h3 className="text-white font-bold mb-4 flex items-center gap-2 border-b border-slate-800 pb-3">
                                <Lock className="w-4 h-4 text-emerald-400" />
                                Deine Daten sind sicher
                            </h3>
                            <ul className="space-y-3 text-sm text-slate-300">
                                <li className="flex gap-2 items-start"><Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" /> Keine Analytics und keine Tracker</li>
                                <li className="flex gap-2 items-start"><Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" /> Keine Cookies</li>
                                <li className="flex gap-2 items-start"><Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" /> Die Berechnung läuft vollständig in deinem Browser</li>
                                <li className="flex gap-2 items-start"><Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" /> Gehalt und Steuerklasse verlassen dein Gerät nicht</li>
                            </ul>

                            <p className="mt-4 text-xs leading-relaxed text-slate-400">
                                Wie bei jedem Seitenaufruf verarbeitet der Hosting-Anbieter technisch notwendige
                                Verbindungsdaten wie die IP-Adresse. Deine Eingaben sind davon nicht betroffen:
                                Sie bleiben nur im Arbeitsspeicher dieses Tabs und werden nicht übertragen. Neuladen oder Zurücksetzen löscht sie.
                            </p>

                            <div className="mt-5 pt-4 border-t border-slate-800 text-xs text-slate-400 flex justify-between items-center">
                                <span>Privatsphäre by Design.</span>
                                <button className="flex items-center gap-1 hover:text-white transition-colors cursor-default">
                                    <Github className="w-3 h-3" />
                                    Open Source
                                </button>
                            </div>
                        </div>
                    </div>
                </header>

                <div className="flex flex-col lg:grid lg:grid-cols-[384px_minmax(0,1fr)] gap-5 sm:gap-6 lg:items-start">
                    {/* Input Panel (Sidebar) */}
                    {/* Klebt nur, wenn das Panel vollstaendig ins Fenster passt.
                        Sonst scrollt es normal mit - in keinem Fall entsteht eine
                        zweite Scrollleiste. Siehe useStickyWennPasst. */}
                    <aside
                        ref={sidebarRef}
                        style={stickyStil}
                        className={`w-full min-w-0 shrink-0 lg:self-start ${stickyKlassen}`}
                    >
                        {sidebar}
                    </aside>

                    {/* Result Dashboard */}
                    <main className="w-full min-w-0">
                        {results}
                    </main>
                </div>

                {content && (
                    <div className="mt-12 border-t border-slate-800/60 pt-10 sm:mt-16 sm:pt-12 max-w-4xl mx-auto">
                        {content}
                    </div>
                )}
                {/* Die Fußzeile fällt im Druck weg; Stand und Hinweis müssen aufs Papier. */}
                <p className="druck-nur mt-6 text-xs">
                    {`steuerlast-rechner.de. Lohnsteuer nach dem Programmablaufplan ${PAP_META.jahr}, Version ${PAP_META.version}. Keine Steuerberatung.`}
                </p>
            </div>
            {/* Footer */}
            <footer className="mx-auto max-w-7xl mt-12 pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-6 text-slate-400 text-sm">
                <div className="flex flex-col items-center gap-4 md:items-start">
                    <span>&copy; 2026 steuerlast-rechner.de</span>
                    <nav aria-label="Themen" className="flex flex-wrap justify-center gap-x-6 gap-y-2 md:justify-start">
                        <span className="text-slate-400">Themen:</span>
                        {FUSSZEILE_THEMEN.map(([pfad, text]) => (
                            <Link key={pfad} href={pfad} className="hover:text-slate-300 transition-colors">{text}</Link>
                        ))}
                    </nav>
                    <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 md:justify-start">
                        <Link href="/impressum" className="hover:text-slate-300 transition-colors">Impressum</Link>
                        <Link href="/faq" className="hover:text-slate-300 transition-colors">FAQ</Link>
                        <Link href="/brutto-netto-tabelle" className="hover:text-slate-300 transition-colors">Netto-Tabelle</Link>
                        <a href="/llms.txt" className="hover:text-slate-300 transition-colors">Für KI-Agenten</a>
                        <button onClick={handleFooterPrivacyClick} className="hover:text-slate-300 transition-colors">Datenschutz</button>
                    </nav>
                </div>

                <div className="flex flex-col items-center md:items-end gap-2">
                    <a
                        href="https://github.com/shuhne/steuerlast-rechner.de"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 hover:text-white px-3 py-1.5 rounded-full transition-all group"
                    >
                        <Github className="w-4 h-4" />
                        <span className="font-medium">GitHub</span>
                        <span className="bg-indigo-500/10 text-indigo-400 text-[10px] font-bold px-1.5 py-0.5 rounded ml-1 group-hover:bg-indigo-500/20">OPEN SOURCE</span>
                    </a>
                    <span className="text-slate-400 text-[10px] uppercase tracking-wider px-2">
                        Entwickelt von <a href="https://shuhne.de" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-indigo-400 transition-colors">Sascha Huhne</a>
                    </span>
                </div>
            </footer>
        </div>
    );
}
