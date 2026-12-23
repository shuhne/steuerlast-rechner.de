import React from 'react';

/**
 * Leitmotiv „Nettobalken“: ein Brutto, geteilt in Netto, Steuern und
 * Sozialabgaben. Die Farben stehen hier an einer Stelle und entsprechen dem
 * Ringdiagramm des Rechners, damit dieselbe Farbe überall dasselbe bedeutet.
 * `app/icon.svg` ist eine statische Datei und wiederholt sie.
 */
export const ANTEIL_FARBEN = {
    netto: '#4f46e5',
    steuern: '#94a3b8',
    sozial: '#64748b',
} as const;

/** Bildmarke im Seitenkopf. Rein dekorativ: Der Seitenname steht direkt daneben. */
export function Bildmarke({ className = '' }: { className?: string }) {
    return (
        <svg viewBox="0 0 28 10" className={className} aria-hidden="true" focusable="false">
            <rect x="0" y="0" width="16" height="10" rx="1.5" fill={ANTEIL_FARBEN.netto} />
            <rect x="17" y="0" width="6" height="10" rx="1.5" fill={ANTEIL_FARBEN.steuern} />
            <rect x="24" y="0" width="4" height="10" rx="1.5" fill={ANTEIL_FARBEN.sozial} />
        </svg>
    );
}
