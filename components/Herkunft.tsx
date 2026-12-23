import React from 'react';
import { datumDeutsch, herkunft } from '../lib/herkunft';

const LINK = 'text-slate-400 underline decoration-slate-600 underline-offset-2 hover:text-white';

/**
 * Vertrauensnachweis am Fuß jeder Seite: woher die Zahlen kommen und wie sie
 * geprüft werden. Reiner Servercode - die Prüfwerte werden beim Build aus der
 * Fixture gezählt; im Browser-Bundle des Rechners landet die Tabelle nicht.
 * Alle Angaben stammen aus `lib/herkunft.ts` (PAP_META, parameter/).
 */
export function Herkunft() {
    const h = herkunft();
    return (
        <aside
            aria-label="Herkunft der Zahlen"
            className="bg-slate-950 px-4 pb-8 sm:px-6 lg:px-8"
        >
            <p className="mx-auto max-w-7xl border-t border-slate-800/60 pt-4 text-xs leading-relaxed text-slate-400">
                Lohnsteuer nach dem amtlichen{' '}
                <a href={h.pap.quelleUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
                    Programmablaufplan {h.jahr} des BMF
                </a>{' '}
                (Version {h.pap.version}, Stand {datumDeutsch(h.pap.stand)}), vor jeder Veröffentlichung
                automatisch gegen {`${h.pruefwerte.toLocaleString('de-DE')} Werte der amtlichen Prüftabelle`}{' '}
                geprüft, Toleranz 0&nbsp;€. Sozialversicherung nach den Rechengrößen {h.svJahr}
                {h.sv.url ? (
                    <>
                        {' '}(
                        <a href={h.sv.url} target="_blank" rel="noopener noreferrer" className={LINK}>
                            {h.sv.titel}
                        </a>
                        )
                    </>
                ) : (
                    <> ({h.sv.titel})</>
                )}
                . Stand: <time dateTime={h.stand}>{datumDeutsch(h.stand)}</time>.{' '}
                <a href={h.quellcode} target="_blank" rel="noopener noreferrer" className={LINK}>
                    Quellcode
                </a>
                .
            </p>
        </aside>
    );
}
