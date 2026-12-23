'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';
import { InfoTooltip } from './InfoTooltip';
import { cn, STEUER_HOEHE } from './ui';

/** Formularbausteine des Eingabepanels: reine Darstellung, kein fachlicher Zustand. */

/** Kleines Etikett rechts in der Beschriftungszeile, passt in deren 20 px. */
export function Etikett({ children }: { children: React.ReactNode }) {
    return (
        <span className="ml-auto rounded border border-emerald-500/20 bg-emerald-900/20 px-1.5 text-xs leading-5 text-emerald-400">
            {children}
        </span>
    );
}

/**
 * Beschriftetes Feld. Die Erlaeuterung steckt im Tooltip statt als Dauertext
 * darunter - das haelt das Panel kurz genug, damit es im Fenster bleibt.
 *
 * Die Beschriftungszeile ist mindestens 24 px hoch, mit und ohne Info-Symbol.
 * Bricht eine Beschriftung auf sehr schmalen Geraeten doch einmal um, sorgt
 * `mt-auto` dafuer, dass die Eingabefelder einer Rasterzeile trotzdem auf
 * einer Linie stehen: Das Raster streckt beide Felder auf gleiche Hoehe, das
 * Bedienelement sitzt jeweils unten.
 */
export function Feld({
    label,
    hinweis,
    zusatz,
    className,
    children,
}: {
    label: string;
    hinweis?: string;
    /** Etikett rechts in der Beschriftungszeile, z. B. ein Status. */
    zusatz?: React.ReactNode;
    className?: string;
    children: React.ReactNode;
}) {
    return (
        <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
            <span className="flex min-h-6 flex-wrap items-center gap-x-1.5 text-[13px] font-medium leading-5 text-slate-400">
                <span>
                    {label}
                    {hinweis && (
                        <>
                            {/* Untrennbar an das letzte Wort gebunden, damit das
                                Symbol nicht allein in eine neue Zeile rutscht. */}
                            {'\u00a0'}
                            <InfoTooltip label={label} text={hinweis} />
                        </>
                    )}
                </span>
                {zusatz}
            </span>
            <div className="mt-auto">{children}</div>
        </div>
    );
}

/** Was-waere-wenn-Regler. */
export function Regler({
    label,
    wert,
    setzen,
    min,
    max,
    schritt,
    einheit,
    farbe,
}: {
    label: string;
    wert: number;
    setzen: (v: number) => void;
    min: number;
    max: number;
    schritt: number;
    einheit: string;
    farbe: string;
}) {
    return (
        <div className="space-y-2">
            <div className="flex items-baseline justify-between">
                <label className="text-sm text-slate-400">{label}</label>
                <span className={cn('font-mono text-sm font-semibold', farbe)}>
                    {wert.toLocaleString('de-DE', { maximumFractionDigits: 1 })} {einheit}
                </span>
            </div>
            <input
                type="range"
                min={min}
                max={max}
                step={schritt}
                value={wert}
                onChange={(e) => setzen(parseFloat(e.target.value))}
                aria-label={label}
                className={cn(
                    'h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800',
                    farbe.replace('text-', 'accent-')
                )}
            />
        </div>
    );
}

// Alle regulaeren Bedienelemente sind 48 px hoch. Vorher lagen Textfelder je nach
// Schriftgroesse bei 42 oder 46 px, Schaltflaechen bei 44 px - nebeneinander
// sichtbar ungleich.
export const inputKlasse =
    `${STEUER_HOEHE} w-full rounded-lg border border-slate-800 bg-slate-950 px-3 text-base text-white ` +
    'focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:text-sm';

export const auswahlKlasse = cn(inputKlasse, 'cursor-pointer appearance-none truncate pr-8');

// Zahlenfelder ohne die nativen Spinner des Browsers - die sind je nach
// Browser unterschiedlich gross und lassen sich nicht gestalten.
export const ohneSpinner =
    '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none ' +
    '[&::-webkit-inner-spin-button]:appearance-none';

export function Auswahlpfeil() {
    return <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />;
}

/**
 * Zahlenfeld mit eigenen Plus/Minus-Schaltflaechen.
 *
 * Die nativen Spinner sind auf Touch-Geraeten kaum treffbar und in Firefox gar
 * nicht vorhanden. Eigene Schaltflaechen sind gross genug und ueberall gleich.
 *
 * Die Schaltflaechen sitzen wie vor dem UI-Umbau vom September 2026
 * rechts im Feld. Eine eigene Zeile wuerde das Eingabepanel verlaengern.
 */
export function ZahlFeld({
    wert,
    setzen,
    min,
    max,
    schritt = 1,
    suffix,
    ariaLabel,
}: {
    wert: number;
    setzen: (v: number) => void;
    min: number;
    max: number;
    schritt?: number;
    suffix?: string;
    ariaLabel: string;
}) {
    const begrenzen = (v: number) => Math.min(max, Math.max(min, v));
    const runden = (v: number) => Math.round(v / schritt) * schritt;
    const basis = Number.isFinite(wert) ? wert : min;
    return (
        <div className="group relative">
            <input
                type="number"
                inputMode="decimal"
                min={min}
                max={max}
                step={schritt}
                value={Number.isFinite(wert) ? wert : ''}
                onChange={(e) => setzen(parseFloat(e.target.value))}
                onBlur={(e) => setzen(begrenzen(parseFloat(e.target.value) || min))}
                aria-label={ariaLabel}
                className={cn(inputKlasse, suffix ? 'pr-16' : 'pr-12', 'font-mono', ohneSpinner)}
            />
            {suffix && (
                <span className="pointer-events-none absolute right-12 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                    {suffix}
                </span>
            )}
            <div className="absolute inset-y-0 right-0 flex w-10 flex-col overflow-hidden rounded-r-lg border-l border-slate-800 bg-slate-900/70">
                <button
                    type="button"
                    onClick={() => setzen(begrenzen(runden(basis + schritt)))}
                    disabled={basis >= max}
                    aria-label={`${ariaLabel} erhöhen`}
                    className="flex min-h-6 flex-1 items-center justify-center text-sm font-semibold text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:text-slate-600"
                >
                    +
                </button>
                <button
                    type="button"
                    onClick={() => setzen(begrenzen(runden(basis - schritt)))}
                    disabled={basis <= min}
                    aria-label={`${ariaLabel} verringern`}
                    className="flex min-h-6 flex-1 items-center justify-center text-sm font-semibold text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:text-slate-600"
                >
                    −
                </button>
            </div>
        </div>
    );
}
