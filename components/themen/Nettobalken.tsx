import React from 'react';
import { euro } from '../../lib/schnittstelle/nettoabfrage';
import { ANTEIL_FARBEN } from './Bildmarke';

/**
 * Balkendiagramme im Stil des Leitmotivs. Reiner Servercode ohne recharts:
 * Die Balken sind Zierde (`aria-hidden`), jeder Wert steht daneben als Text -
 * so hängt die Aussage weder an der Farbe noch an JavaScript.
 */

const prozent = (anteil: number) => `${(anteil * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 })} %`;

export interface BalkenSegment {
    name: string;
    wert: number;
    farbe: string;
}

/** Ein Balken; `maximum` ist die volle Breite. Die Achse beginnt immer bei null. */
export function Balken({ segmente, maximum, hoehe = 'h-2.5' }: { segmente: BalkenSegment[]; maximum: number; hoehe?: string }) {
    return (
        <div aria-hidden="true" className={`flex w-full gap-px overflow-hidden rounded-sm bg-slate-800 ${hoehe}`}>
            {segmente.map((s) => (
                <div key={s.name} style={{ width: `${maximum > 0 ? (Math.max(0, s.wert) / maximum) * 100 : 0}%`, backgroundColor: s.farbe }} />
            ))}
        </div>
    );
}

/** Das Brutto eines Monats, geteilt in Netto, Steuern und Sozialabgaben. */
export function Nettobalken({ netto, steuern, sozial }: { netto: number; steuern: number; sozial: number }) {
    const teile: BalkenSegment[] = [
        { name: 'Netto', wert: netto, farbe: ANTEIL_FARBEN.netto },
        { name: 'Steuern', wert: steuern, farbe: ANTEIL_FARBEN.steuern },
        { name: 'Sozialabgaben', wert: sozial, farbe: ANTEIL_FARBEN.sozial },
    ];
    const brutto = netto + steuern + sozial;
    return (
        <figure className="space-y-2">
            <figcaption className="text-xs text-slate-400">Vom Monatsbrutto</figcaption>
            <Balken segmente={teile} maximum={brutto} hoehe="h-4" />
            <ul className="space-y-1 text-sm tabular-nums">
                {teile.map((t) => (
                    <li key={t.name} className="flex flex-wrap items-center gap-x-2">
                        <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: t.farbe }} />
                        <span className="text-slate-300">{t.name}</span>
                        <span className="ml-auto whitespace-nowrap text-white">{`${euro(t.wert)} · ${prozent(t.wert / brutto)}`}</span>
                    </li>
                ))}
            </ul>
        </figure>
    );
}

export interface DiagrammZeile {
    titel: string;
    balken: Array<{ name: string; wert: number; text: string; farbe: string }>;
}

interface BalkendiagrammProps {
    id: string;
    titel: string;
    /** Ein Satz Klartext mit der Kernaussage. */
    kernaussage: string;
    zeilen: DiagrammZeile[];
    /** Wert, der der vollen Breite entspricht. */
    maximum: number;
    quelle: string;
}

/** Gruppierte Balken mit Beschriftung je Balken, Achse ab null. */
export function Balkendiagramm({ id, titel, kernaussage, zeilen, maximum, quelle }: BalkendiagrammProps) {
    return (
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 sm:p-6" aria-labelledby={id}>
            <h2 id={id} className="mb-1 text-xl font-semibold text-white">{titel}</h2>
            <p className="mb-4 text-sm text-slate-400">{kernaussage}</p>
            <ul className="space-y-4">
                {zeilen.map((z) => (
                    <li key={z.titel}>
                        <p className="mb-1.5 text-sm font-medium text-white">{z.titel}</p>
                        <ul className="space-y-2">
                            {z.balken.map((b) => (
                                <li key={b.name}>
                                    <p className="mb-1 flex flex-wrap justify-between gap-x-3 text-xs tabular-nums">
                                        <span className="text-slate-400">{b.name}</span>
                                        <span className="whitespace-nowrap text-slate-200">{b.text}</span>
                                    </p>
                                    <Balken segmente={[b]} maximum={maximum} />
                                </li>
                            ))}
                        </ul>
                    </li>
                ))}
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-slate-400">{`Alle Balken beginnen bei null. Quelle: ${quelle}`}</p>
        </section>
    );
}
