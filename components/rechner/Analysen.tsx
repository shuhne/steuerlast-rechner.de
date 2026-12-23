'use client';

import React, { useState } from 'react';
import {
    Area, CartesianGrid, ComposedChart, Legend, Line, ReferenceDot, ReferenceLine,
    ResponsiveContainer, Tooltip, XAxis, YAxis, Bar,
} from 'recharts';
import { ArrowRightLeft, CalendarDays, TrendingDown, TrendingUp, Users } from 'lucide-react';
import { VERDIENSTE_2025, verteilungskurve } from '../../lib/statistik/verdienste';
import { BASISJAHR, KAUFKRAFT_QUELLEN, kaufkraftverlust } from '../../lib/statistik/kaufkraft';
import { RECHTSSTAND_2026, RECHTSSTAND_GELTEND, SV_2026 } from '../../lib/tax';
import { formatEuro, formatProzent, useRechner } from './useRechner';
import { alsEingabe, parseZahl, PARTNER_BEISPIEL_ANTEIL } from './zustand';

type Props = ReturnType<typeof useRechner>;

const achse = { stroke: '#64748b', tick: { fontSize: 12, fill: '#94a3b8' } };
const tooltipStil = {
    contentStyle: { backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' },
    itemStyle: { color: '#f8fafc' },
    labelStyle: { color: '#94a3b8' },
};
const kEuro = (v: number) => (v === 0 ? '0' : `${(v / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })}k`);

// Recharts gibt Werte als `number | undefined` und Namen als ReactNode heraus.
type WertTyp = number | undefined;
type NameTyp = string | number | undefined;
const zahl = (v: unknown): number => (typeof v === 'number' ? v : Number(v) || 0);

import { KARTE } from './ui';

function Karte({
    titel, untertitel, icon, quelle, children,
}: {
    titel: string; untertitel: string; icon: React.ReactNode; quelle?: string; children: React.ReactNode;
}) {
    return (
        <div className={KARTE.standard}>
            <div className="mb-5">
                <h3 className="flex items-center gap-2 text-lg font-semibold text-white">{icon}{titel}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{untertitel}</p>
            </div>
            {children}
            {quelle && <p className="mt-5 border-t border-slate-800 pt-4 text-xs leading-relaxed text-slate-400">{quelle}</p>}
        </div>
    );
}

export function Analysen(p: Props) {
    const [auswahl, setAuswahl] = useState('januar');
    if (!p.hatEingabe || !p.ergebnis) return null;
    const bereiche = [
        ['januar', `Januar ${RECHTSSTAND_GELTEND.jahr}`], ['teilzeit', 'Teilzeit'], ['gehalt', 'Mehr Gehalt'],
        ['paare', 'Paare'], ['vergleich', 'Vergleich'], ['kaufkraft', 'Kaufkraft'],
    ];
    return (
        <section id="analysen" className="space-y-4 scroll-mt-6" aria-label="Gehaltsanalysen">
            <div role="tablist" aria-label="Analyse auswählen" className="druck-aus flex flex-wrap gap-1.5 rounded-xl border border-slate-800 bg-slate-900/60 p-1.5">
                {bereiche.map(([id, titel], index) => <button key={id} id={`tab-${id}`} role="tab" aria-selected={auswahl === id} aria-controls={`analyse-${id}`} tabIndex={auswahl === id ? 0 : -1}
                    onClick={() => setAuswahl(id)} onKeyDown={(e) => {
                        const naechster = e.key === 'ArrowRight' ? (index + 1) % bereiche.length : e.key === 'ArrowLeft' ? (index + bereiche.length - 1) % bereiche.length : e.key === 'Home' ? 0 : e.key === 'End' ? bereiche.length - 1 : null;
                        if (naechster !== null) { e.preventDefault(); setAuswahl(bereiche[naechster][0]); document.getElementById(`tab-${bereiche[naechster][0]}`)?.focus(); }
                    }} className={`min-h-11 flex-1 rounded-lg border px-3 text-sm whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-indigo-400 ${auswahl === id ? 'border-indigo-400 bg-indigo-600 text-white' : 'border-transparent text-slate-400 hover:bg-slate-800 hover:text-white'}`}>{titel}</button>)}
            </div>
            {p.z.sonstigeBezuege > 0 && <p className="text-sm text-slate-300">Bonusmodell: Dezember, ganzjährige Beschäftigung. Mini- und Midijob-Varianten werden ausgelassen.</p>}
            <div role="tabpanel" id={`analyse-${auswahl}`} aria-labelledby={`tab-${auswahl}`} tabIndex={0}>
                {auswahl === 'januar' && <JanuarCheck {...p} />}
                {auswahl === 'teilzeit' && <Teilzeit {...p} />}
                {auswahl === 'gehalt' && <div className="space-y-4"><Grenzbelastung {...p} /><Wunschnetto {...p} /></div>}
                {auswahl === 'vergleich' && <Einordnung {...p} />}
                {auswahl === 'kaufkraft' && <Kaufkraft {...p} />}
                {auswahl === 'paare' && <Paarvergleich {...p} />}
            </div>
        </section>
    );
}

/** Vorzeichen immer ausschreiben; unter einem halben Cent ist es keine Aenderung. */
const delta = (v: number) => (Math.abs(v) < 0.005 ? '±0,00 €' : `${v > 0 ? '+' : '−'}${formatEuro(Math.abs(v))}`);

function JanuarCheck(p: Props) {
    if (!p.januar) return null;
    const titel = `Januar ${RECHTSSTAND_GELTEND.jahr}`;
    const { vergleich, fehler } = p.januar;
    if (!vergleich) return <p className="rounded-lg border border-amber-500/30 p-4 text-sm text-amber-200">Für diese Angaben ist kein Vergleich möglich: {fehler}</p>;

    const netto = vergleich.positionen.find((x) => x.schluessel === 'netto')!;
    const zeilen = vergleich.positionen.filter((x) => x.von !== 0 || x.nach !== 0);
    const unveraendert = vergleich.positionen.every((x) => Math.abs(x.differenz) < 0.005);
    // Die hoeheren Grenzen wirken erst oberhalb der alten Grenze.
    const unterGrenzen = p.bruttoJahr / 12 <= SV_2026.bbgKv.wert / 12;

    return (
        <Karte
            titel={titel}
            untertitel={`Monatswerte für dieselben Angaben: ${RECHTSSTAND_2026.kurz} gegen ${RECHTSSTAND_GELTEND.kurz}`}
            icon={<CalendarDays className="h-5 w-5 text-indigo-400" />}
            quelle={`${RECHTSSTAND_GELTEND.beschreibung}`}
        >
            <p className="mb-4 rounded-lg border border-indigo-500/20 bg-indigo-950/30 p-3 text-sm leading-relaxed text-slate-300">
                {Math.abs(netto.differenz) >= 0.005 ? (
                    <>Dein Netto ändert sich ab Januar {RECHTSSTAND_GELTEND.jahr} um <strong className={netto.differenz > 0 ? 'text-emerald-300' : 'text-rose-300'}>{delta(netto.differenz)}</strong> im Monat.</>
                ) : (
                    <><strong className="text-white">Dein Netto ändert sich im Januar {RECHTSSTAND_GELTEND.jahr} nicht.</strong>{' '}
                        {unveraendert && unterGrenzen
                            ? 'Die Lohnsteuer läuft vorläufig nach dem Plan 2026 weiter, und die höheren Beitragsbemessungsgrenzen greifen erst oberhalb deines Gehalts.'
                            : 'Die Änderungen wirken sich bei deinen Angaben unterm Strich nicht aus.'}</>
                )}
            </p>
            <ul className="divide-y divide-slate-800 text-sm">
                {zeilen.map((x) => (
                    <li key={x.schluessel} className={`flex items-baseline justify-between gap-3 py-2 ${x.schluessel === 'netto' ? 'font-semibold text-white' : 'text-slate-300'}`}>
                        <span className="min-w-0">
                            {x.bezeichnung}
                            <span className="block font-mono text-xs font-normal text-slate-400">{formatEuro(x.von)} → {formatEuro(x.nach)}</span>
                        </span>
                        <span className="shrink-0 font-mono">{delta(x.differenz)}</span>
                    </li>
                ))}
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-slate-400">
                Der Zusatzbeitrag deiner Krankenkasse kann sich zum 1. Januar ändern; hier ist auf beiden Seiten derselbe Satz angesetzt.
                Die Lohnsteuer {RECHTSSTAND_GELTEND.jahr} ist vorläufig und wird später korrigiert.
                {p.pflegeMehr !== null && ` Die beschlossene Pflegereform (nicht verkündet) ist nicht enthalten: rund ${formatEuro(p.pflegeMehr)} weniger im Monat.`}
            </p>
        </Karte>
    );
}

/** Netto -> Brutto. */
function Wunschnetto(p: Props) {
    const einheit = p.monatlich ? 'im Monat' : 'im Jahr';
    const brutto = p.wunsch?.brutto;
    return (
        <div className={`${KARTE.standard} space-y-3 text-sm text-slate-300`}>
            <h3 className="text-lg font-semibold text-white">Welches Brutto brauche ich?</h3>
            <label className="block">
                Wunschnetto {einheit}
                <input
                    type="text"
                    inputMode="decimal"
                    value={p.z.wunschNetto}
                    onChange={(e) => p.setzen('wunschNetto', e.target.value)}
                    placeholder={p.monatlich ? '3.000' : '36.000'}
                    className="mt-1 block h-11 w-full max-w-xs rounded-lg border border-slate-700 bg-slate-950 px-3 font-mono text-base text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
            </label>
            <div aria-live="polite" className="space-y-2">
                {brutto && (
                    <>
                        <p>
                            Dafür brauchst du <strong className="text-white">{formatEuro(p.monatlich ? brutto.bruttoMonat : brutto.bruttoJahr)} brutto {einheit}</strong>
                            {p.z.sonstigeBezuege > 0 && ' (zusätzlich zum Bonus)'}. Sonst gelten deine Angaben.
                        </p>
                        <button type="button" onClick={p.wunschUebernehmen} className="druck-aus min-h-11 rounded-lg bg-indigo-600 px-3 font-semibold text-white hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-indigo-300">
                            Als Brutto übernehmen
                        </button>
                    </>
                )}
                {p.wunsch && !brutto && <p>Dieses Netto ist mit deinen Angaben nicht erreichbar.</p>}
                {p.z.wunschNetto.trim() && !p.wunsch && <p>Bitte einen positiven Betrag eingeben.</p>}
            </div>
        </div>
    );
}

function Teilzeit(p: Props) {
    if (!p.teilzeit) return null;
    const daten = p.teilzeit.map((t) => ({
        name: `${t.anteilProzent} %`,
        stunden: Math.round(p.wochenstundenEffektiv * (t.anteilProzent / 100) * 10) / 10,
        netto: t.nettoMonat,
        jeStunde: t.nettoJeWochenstunde / 52,
        verlust: t.nettoverlustProzent,
        stundenPlus: t.stundennettoVeraenderungProzent,
    }));
    const achtzig = p.teilzeit.find((t) => t.anteilProzent === 80);

    return (
        <Karte
            titel="Teilzeit"
            untertitel={`100 % = deine aktuelle Einstellung: ${p.wochenstundenEffektiv.toLocaleString('de-DE')} h/Woche und ${formatEuro(p.bruttoJahr, 0)} Brutto/Jahr. Ein Bonus bleibt unverändert.`}
            icon={<ArrowRightLeft className="h-5 w-5 text-indigo-400" />}
            quelle={`Rentenanwartschaft: Entgeltpunkte = Bruttoentgelt bis zur Renten-Beitragsbemessungsgrenze geteilt durch das vorläufige Durchschnittsentgelt (${formatEuro(p.rechtsstand.sv.durchschnittsentgelt.wert, 0)} für ${p.rechtsstand.jahr}). Quelle: ${p.rechtsstand.sv.durchschnittsentgelt.quelle.titel}. ${p.rechtsstand.sv.durchschnittsentgelt.hinweis ?? ''}`}
        >
            {achtzig && (
                <p className="mb-4 rounded-lg border border-indigo-500/20 bg-indigo-950/30 p-3 text-sm leading-relaxed text-slate-300">
                    Bei <strong className="text-white">80 % Arbeitszeit</strong> verlierst du{' '}
                    <strong className="text-rose-300">{formatProzent(achtzig.nettoverlustProzent)}</strong> deines
                    Nettos, arbeitest aber 20 % weniger. Dein Netto je Arbeitsstunde{' '}
                    {achtzig.stundennettoVeraenderungProzent >= 0 ? 'steigt' : 'sinkt'} um{' '}
                    <strong className={achtzig.stundennettoVeraenderungProzent >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                        {formatProzent(Math.abs(achtzig.stundennettoVeraenderungProzent))}
                    </strong>
                    .
                </p>
            )}
            <div className="mb-1 flex justify-between gap-3 text-xs">
                <span className="text-indigo-300">Linke Achse: Netto in € je Monat</span>
                <span className="text-right text-emerald-300">Rechte Achse: Netto in € je Stunde</span>
            </div>
            <div className="h-[280px] w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={daten} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                        <XAxis dataKey="name" {...achse} />
                        <YAxis yAxisId="l" {...achse} stroke="#818cf8" tickFormatter={kEuro} />
                        <YAxis yAxisId="r" orientation="right" {...achse} stroke="#34d399" tickFormatter={(v) => `${v} €`} />
                        <Tooltip
                            {...tooltipStil}
                            formatter={(v: WertTyp, n: NameTyp) => [formatEuro(zahl(v)), n]}
                            labelFormatter={(l) => `Arbeitszeit ${l}`}
                        />
                        <Legend wrapperStyle={{ paddingTop: 16 }} />
                        <Bar yAxisId="l" dataKey="netto" name="Netto / Monat" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                        <Line yAxisId="r" type="monotone" dataKey="jeStunde" name="Netto / bezahlte Stunde" stroke="#34d399" strokeWidth={2} dot={{ r: 3 }} />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>
            <div className="mt-4 grid gap-2 sm:hidden">
                {p.teilzeit.map((t) => <div key={t.anteilProzent} className="rounded-lg border border-slate-700 p-3 text-sm">
                    <div className="flex justify-between gap-2 font-semibold text-white"><span>{t.anteilProzent} % · {(p.wochenstundenEffektiv * t.anteilProzent / 100).toLocaleString('de-DE')} h</span><span>{formatEuro(t.nettoMonat, 0)}/Monat</span></div>
                    <p className="mt-1 text-slate-300">{formatEuro(t.nettoJeWochenstunde / 52)} netto/Stunde · {formatProzent(t.nettoverlustProzent)} Nettoverlust</p>
                    <p className="mt-1 text-xs text-slate-400">{t.entgeltpunkte.toLocaleString('de-DE', { maximumFractionDigits: 3 })} Entgeltpunkte/Jahr</p>
                </div>)}
            </div>
            <div className="mt-4 hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[440px] text-left text-xs">
                    <thead className="text-slate-400">
                        <tr>
                            <th className="pb-2 font-medium">Arbeitszeit</th>
                            <th className="pb-2 text-right font-medium">Netto/Monat</th>
                            <th className="pb-2 text-right font-medium">Nettoverlust</th>
                            <th className="pb-2 text-right font-medium">Stundennetto</th>
                            <th className="pb-2 text-right font-medium">Entgeltpunkte</th>
                        </tr>
                    </thead>
                    <tbody className="font-mono text-slate-300">
                        {p.teilzeit.map((t) => (
                            <tr key={t.anteilProzent} className="border-t border-slate-800/60">
                                <td className="py-1.5">{t.anteilProzent} %</td>
                                <td className="py-1.5 text-right">{formatEuro(t.nettoMonat, 0)}</td>
                                <td className="py-1.5 text-right text-rose-300">
                                    {t.nettoverlustProzent === 0 ? '–' : `−${formatProzent(t.nettoverlustProzent)}`}
                                </td>
                                <td className="py-1.5 text-right text-emerald-300">
                                    {t.stundennettoVeraenderungProzent === 0 ? '–' : `+${formatProzent(t.stundennettoVeraenderungProzent)}`}
                                </td>
                                <td className="py-1.5 text-right">{t.entgeltpunkte.toLocaleString('de-DE', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Karte>
    );
}

function Grenzbelastung(p: Props) {
    if (!p.kurve || !p.ergebnis) return null;
    const daten = p.kurve.map((k) => ({
        brutto: k.bruttoJahr,
        netto: k.nettoJahr,
        grenze: k.grenzabgabenquote,
        grenzeSteuer: k.grenzsteuerquote,
    }));

    return (
        <Karte
            titel="Grenzbelastung"
            untertitel="Wie viel vom nächsten Euro ankommt"
            icon={<TrendingUp className="h-5 w-5 text-indigo-400" />}
            quelle={`Die Grenzabgabenquote enthält Steuern und Arbeitnehmerbeiträge zur Sozialversicherung. Die Beitragsbemessungsgrenzen des gewählten Rechtsstands liegen bei ${formatEuro(p.rechtsstand.sv.bbgKv.wert, 0)} (Krankenversicherung), ${formatEuro(p.rechtsstand.sv.bbgPv.wert, 0)} (Pflege) und ${formatEuro(p.rechtsstand.sv.bbgRvAv.wert, 0)} (Rente / Arbeitslosigkeit) pro Jahr. Oberhalb der jeweiligen Grenze fallen für diesen Zweig keine weiteren Beiträge an. Quellen und Rechtsstatus unter „Stand und Quellen“.`}
        >
            <div className="mb-4 space-y-2 rounded-lg border border-slate-700 p-3 text-sm">
                <label className="flex flex-wrap items-center gap-2 text-slate-300">
                    <span>+ € brutto im Monat</span>
                    <input
                        type="text"
                        inputMode="decimal"
                        value={p.z.mehrBrutto}
                        onChange={(e) => p.setzen('mehrBrutto', e.target.value)}
                        placeholder="300"
                        className="h-11 w-28 rounded-lg border border-slate-700 bg-slate-950 px-3 font-mono text-base text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                </label>
                <p aria-live="polite" className="text-slate-300">
                    {p.mehrGehalt
                        ? <>Von {formatEuro(p.mehrGehalt.plusMonat, 0)} brutto mehr bleiben dir <strong className="text-white">{formatEuro(p.mehrGehalt.nettoMehrMonat)} netto im Monat</strong> (im Jahresschnitt).</>
                        : 'Bitte einen positiven Betrag eingeben.'}
                </p>
            </div>
            <p className="mb-4 rounded-lg border border-indigo-500/20 bg-indigo-950/30 p-3 text-sm leading-relaxed text-slate-300">
                Von 100 € mehr brutto bleiben dir rund{' '}
                <strong className="text-white">
                    {formatEuro(100 - p.ergebnis.quoten.grenzabgabenquote, 0)}
                </strong>{' '}
                netto. Davon entfallen {formatProzent(p.ergebnis.quoten.grenzsteuerquote)} auf Steuern
                und {formatProzent(p.ergebnis.quoten.grenzabgabenquote - p.ergebnis.quoten.grenzsteuerquote)} auf Sozialabgaben.
            </p>
            <div className="h-[280px] w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={daten} margin={{ top: 24, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                            <linearGradient id="nettoVerlauf" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#60a5fa" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                        <XAxis dataKey="brutto" type="number" domain={['dataMin', 'dataMax']} {...achse} tickFormatter={kEuro} />
                        <YAxis yAxisId="l" {...achse} tickFormatter={kEuro} />
                        <YAxis yAxisId="r" orientation="right" domain={[0, 70]} unit="%" {...achse} />
                        <Tooltip
                            {...tooltipStil}
                            labelFormatter={(v: React.ReactNode) => `Brutto ${formatEuro(zahl(v), 0)}`}
                            formatter={(v: WertTyp, n: NameTyp) =>
                                String(n).includes('quote')
                                    ? [formatProzent(zahl(v)), n]
                                    : [formatEuro(zahl(v), 0), n]
                            }
                        />
                        <Legend wrapperStyle={{ paddingTop: 16 }} />
                        <Area yAxisId="l" type="monotone" dataKey="netto" name="Netto" stroke="#60a5fa" strokeWidth={2} fill="url(#nettoVerlauf)" />
                        <Line yAxisId="r" type="monotone" dataKey="grenze" name="Grenzabgabenquote" stroke="#f43f5e" strokeWidth={2} dot={false} />
                        <Line yAxisId="r" type="monotone" dataKey="grenzeSteuer" name="davon Steuern" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="4 3" dot={false} />
                        <ReferenceLine yAxisId="l" x={p.bruttoJahr} stroke="#475569" strokeDasharray="5 3" label={{ value: 'du', position: 'top', fill: '#94a3b8', fontSize: 11 }} />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>
        </Karte>
    );
}

function Einordnung(p: Props) {
    if (!p.einordnung) return null;
    const kurve = verteilungskurve();

    return (
        <Karte
            titel="Einordnung"
            untertitel="Dein Bruttogehalt im Vergleich"
            icon={<Users className="h-5 w-5 text-indigo-400" />}
            quelle={`${VERDIENSTE_2025.quelle.herausgeber}: ${VERDIENSTE_2025.quelle.titel}. ${VERDIENSTE_2025.quelle.fundstelle}`}
        >
            <div className="mb-4 space-y-2 rounded-lg border border-indigo-500/20 bg-indigo-950/30 p-3 text-sm leading-relaxed text-slate-300">
                <p>
                    Du verdienst mehr als{' '}
                    <strong className="text-white">{Math.round(p.einordnung.perzentilGesamt)} %</strong>{' '}
                    der Vollzeitbeschäftigten in Deutschland.
                </p>
                <p className="text-xs text-slate-400">
                    Median aller Vollzeitbeschäftigten: {formatEuro(p.einordnung.medianGesamt, 0)}.
                    Bezogen auf dein Alter wären es rund {Math.round(p.einordnung.perzentilAltersgruppe)} % —
                    diese Zahl beruht allerdings auf einer Modellannahme zum Altersprofil, nicht auf
                    amtlichen Daten.
                </p>
            </div>
            <div className="h-[240px] w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={kurve} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                        <XAxis dataKey="perzentil" type="number" domain={[5, 99]} {...achse} tickFormatter={(v) => `${v} %`} />
                        <YAxis {...achse} tickFormatter={kEuro} scale="log" domain={['dataMin', 'dataMax']} />
                        <Tooltip
                            {...tooltipStil}
                            labelFormatter={(v: React.ReactNode) => `${v}. Perzentil`}
                            formatter={(v: WertTyp) => [formatEuro(zahl(v), 0), 'Bruttojahresverdienst']}
                        />
                        <Line type="monotone" dataKey="brutto" stroke="#818cf8" strokeWidth={2} dot={false} name="Verteilung" />
                        <ReferenceDot x={p.einordnung.perzentilGesamt} y={p.bruttoJahr} r={5} fill="#34d399" stroke="#0f172a" strokeWidth={2} />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>
        </Karte>
    );
}

function Kaufkraft(p: Props) {
    if (!p.kaufkraft || !p.ergebnis) return null;
    const verlust = kaufkraftverlust(2050);

    return (
        <Karte
            titel="Kaufkraft über die Zeit"
            untertitel={`Was dein Netto von ${formatEuro(p.ergebnis.netto.jahr, 0)} in anderen Jahren bedeutet`}
            icon={<TrendingDown className="h-5 w-5 text-indigo-400" />}
            quelle={`Historische Teuerungsraten: ${KAUFKRAFT_QUELLEN.vergangenheit.herausgeber}, ${KAUFKRAFT_QUELLEN.vergangenheit.titel}. Ab ${BASISJAHR + 1} mit 2 % pro Jahr fortgeschrieben — eine Annahme, keine Prognose.`}
        >
            <p className="mb-4 rounded-lg border border-amber-500/20 bg-amber-950/20 p-3 text-sm leading-relaxed text-slate-300">
                Bleibt dein Gehalt nominal gleich, hat es 2050 nur noch die Kaufkraft von rund{' '}
                <strong className="text-white">
                    {formatEuro(p.kaufkraft.find((k) => k.jahr === 2050)?.realwertOhneErhoehung ?? 0, 0)}
                </strong>{' '}
                in heutigen Preisen — ein Verlust von {verlust} %.
            </p>
            <div className="h-[280px] w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={p.kaufkraft} margin={{ top: 24, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                        <XAxis dataKey="jahr" type="number" domain={[2000, 2050]} ticks={[2000, 2010, 2020, BASISJAHR, 2030, 2040, 2050]} {...achse} />
                        <YAxis {...achse} tickFormatter={kEuro} />
                        <Tooltip
                            {...tooltipStil}
                            labelFormatter={(v) => `Jahr ${v}`}
                            formatter={(v: WertTyp, n: NameTyp) => [formatEuro(zahl(v), 0), n]}
                        />
                        <Legend wrapperStyle={{ paddingTop: 16 }} />
                        <ReferenceLine x={BASISJAHR} stroke="#475569" strokeDasharray="6 3" label={{ value: 'heute', position: 'top', fill: '#94a3b8', fontSize: 11 }} />
                        <Line type="monotone" dataKey="kaufkraftaequivalent" name="Betrag für gleiche Kaufkraft" stroke="#60a5fa" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="realwertOhneErhoehung" name="Realwert ohne Gehaltserhöhung" stroke="#f59e0b" strokeWidth={2} strokeDasharray="6 3" dot={false} connectNulls={false} />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>
        </Karte>
    );
}

function PartnerFeld(p: Props) {
    return (
        <div className="druck-aus mb-4 space-y-1">
            <label className="block text-sm text-slate-300">
                Brutto Partner/in {p.monatlich ? 'pro Monat' : 'pro Jahr'}
                <input
                    type="text"
                    inputMode="decimal"
                    value={p.z.partnerBrutto}
                    onChange={(e) => p.setzen('partnerBrutto', e.target.value)}
                    onBlur={() => {
                        const v = parseZahl(p.z.partnerBrutto);
                        if (v > 0) p.setzen('partnerBrutto', alsEingabe(v));
                    }}
                    placeholder={`Beispiel: ${alsEingabe(Math.round((p.monatlich ? p.bruttoJahr / 12 : p.bruttoJahr) * PARTNER_BEISPIEL_ANTEIL))}`}
                    aria-invalid={!!p.partnerFehler}
                    className="mt-1 block h-11 w-full max-w-xs rounded-lg border border-slate-700 bg-slate-950 px-3 font-mono text-base text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
            </label>
            {p.partnerFehler && <p role="alert" className="text-sm text-rose-300">{p.partnerFehler}</p>}
        </div>
    );
}

/** Ein Satz, der nur sagt, was die drei Varianten hergeben. */
function paarAntwort(varianten: { nettoGesamt: number; differenz: number }[]): string {
    const [vier, dreiFuenf, fuenfDrei] = varianten;
    const [beste, wer] = dreiFuenf.nettoGesamt >= fuenfDrei.nettoGesamt ? [dreiFuenf, 'du in III'] : [fuenfDrei, 'du in V'];
    const plus = (beste.nettoGesamt - vier.nettoGesamt) / 12;
    const gleich = 'die Jahressteuer nach der Steuererklärung ist dieselbe.';
    if (plus >= 0.5) return `III/V (${wer}) bringt im Schnitt monatlich ${formatEuro(plus)} mehr als IV/IV; ${gleich}`;
    return `III/V bringt monatlich nicht mehr als IV/IV; ${gleich}`;
}

function Paarvergleich(p: Props) {
    const beispiel = !p.z.partnerBrutto.trim();
    if (!p.paarvergleich) {
        return (
            <div className="rounded-lg border border-amber-500/30 p-4">
                <PartnerFeld {...p} />
                {!p.partnerFehler && <p className="text-sm text-amber-200">Der Paarvergleich ist für diese Bonus-Eingabe nicht verfügbar: Das Gehalt von Partner/in liegt im Mini- oder Midijob-Bereich.</p>}
            </div>
        );
    }

    return (
        <Karte
            titel="Steuerklassen für Paare"
            untertitel={beispiel
                ? 'Beispiel: Partner/in verdient 60 % deines Bruttos und hat sonst dieselben Angaben. Trage unten das echte Gehalt ein.'
                : 'Mit deinem Eingabewert für Partner/in. Sonst wie bei dir angenommen (Bundesland, Kirchensteuer, Alter, Kinder), aber gesetzlich versichert, ohne Bonus und Freibetrag.'}
            icon={<Users className="h-5 w-5 text-indigo-400" />}
        >
            <PartnerFeld {...p} />
            <p className="mb-4 rounded-lg border border-indigo-500/20 bg-indigo-950/30 p-3 text-sm leading-relaxed text-slate-300">
                {beispiel && <strong className="text-white">Im Beispiel: </strong>}
                {paarAntwort(p.paarvergleich.varianten)}
            </p>
            <div className="grid gap-2 sm:hidden">
                {p.paarvergleich.varianten.map((v) => <div key={v.bezeichnung} className="rounded-lg border border-slate-700 p-3 text-sm">
                    <p className="font-semibold text-white">{v.bezeichnung}</p><p className="mt-1 text-slate-300">{formatEuro(v.nettoGesamt, 0)} netto zusammen/Jahr</p><p className="mt-1 text-xs text-slate-400">{v.differenz === 0 ? 'Höchstes laufendes Netto' : `${formatEuro(v.differenz, 0)} Unterschied`}</p>
                </div>)}
            </div>
            <div className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[400px] text-left text-sm">
                    <thead className="text-xs text-slate-400">
                        <tr>
                            <th className="pb-2 font-medium">Kombination</th>
                            <th className="pb-2 text-right font-medium">Netto zusammen / Jahr</th>
                            <th className="pb-2 text-right font-medium">Differenz</th>
                        </tr>
                    </thead>
                    <tbody className="font-mono text-slate-300">
                        {p.paarvergleich.varianten.map((v) => (
                            <tr key={v.bezeichnung} className="border-t border-slate-800/60">
                                <td className="py-2 font-sans">
                                    {v.bezeichnung}
                                    {v.bezeichnung === p.paarvergleich!.beste && (
                                        <span className="ml-2 rounded bg-emerald-500/15 px-1.5 py-0.5 text-xs font-semibold text-emerald-300">
                                            höchstes laufendes Netto
                                        </span>
                                    )}
                                </td>
                                <td className="py-2 text-right">{formatEuro(v.nettoGesamt, 0)}</td>
                                <td className="py-2 text-right text-slate-400">
                                    {v.differenz === 0 ? '–' : formatEuro(v.differenz, 0)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p className="mt-5 border-t border-slate-800 pt-4 text-xs leading-relaxed text-slate-400">{p.paarvergleich.hinweis}</p>
        </Karte>
    );
}
