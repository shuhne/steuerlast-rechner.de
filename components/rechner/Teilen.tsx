'use client';

import React, { useState } from 'react';
import { Link2, Printer } from 'lucide-react';
import { rechnerLink } from '../../lib/rechner-link';
import { formatEuro, useRechner } from './useRechner';
import { BUNDESLAENDER } from './zustand';

type Props = ReturnType<typeof useRechner>;

const knopf =
    'inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm font-semibold text-slate-200 ' +
    'hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-indigo-400';

/** Link kopieren und Drucken, dazu die Angaben in Kurzform nur fuer den Ausdruck. */
export function Teilen(p: Props) {
    // Reine Rueckmeldung. Der gemerkte Link verhindert, dass "kopiert" nach
    // einer Aenderung der Angaben stehen bleibt.
    const [kopiert, setKopiert] = useState<{ pfad: string; ok: boolean } | null>(null);
    const pfad = rechnerLink(p.z, { vollstaendig: true });
    const status = kopiert?.pfad === pfad ? kopiert : null;

    const kopieren = async () => {
        try {
            await navigator.clipboard.writeText(window.location.origin + pfad);
            setKopiert({ pfad, ok: true });
        } catch {
            setKopiert({ pfad, ok: false });
        }
    };

    const z = p.z;
    const angaben = [
        `Brutto ${formatEuro(p.monatlich ? p.bruttoJahr / 12 : p.bruttoJahr)} ${p.monatlich ? 'im Monat' : 'im Jahr'}`,
        `Steuerklasse ${z.steuerklasse}`,
        BUNDESLAENDER.find(([k]) => k === z.bundesland)?.[1] ?? z.bundesland,
        `Alter ${z.alter}`,
        `Kirchensteuer ${z.kirchensteuer ? 'ja' : 'nein'}`,
        z.hatKinder ? `Elternteil, ${z.kinderUnter25} Kind(er) unter 25` : 'kein Elternteil',
        `Kinderfreibeträge ${z.kinderfreibetraege.toLocaleString('de-DE')}`,
        z.krankenversicherung === 'privat'
            ? `PKV ${formatEuro(z.pkvMonatsbeitrag)} im Monat`
            : `gesetzlich versichert${z.eigenerZusatzbeitrag || p.rechtsstand.svUeberschreibungen?.kvZusatz === undefined ? `, Zusatzbeitrag ${z.kvZusatzProzent.toLocaleString('de-DE')} %` : ''}`,
        `${p.wochenstundenEffektiv.toLocaleString('de-DE')} h/Woche`,
        z.sonstigeBezuege > 0 ? `Bonus ${formatEuro(z.sonstigeBezuege)}` : null,
        z.jahresfreibetrag > 0 ? `Freibetrag ${formatEuro(z.jahresfreibetrag)}` : null,
        p.eingabe.faktor !== undefined ? `Faktor ${p.eingabe.faktor.toLocaleString('de-DE', { minimumFractionDigits: 3 })}` : null,
        p.eingabe.geldwerterVorteilMonat ? `geldwerter Vorteil ${formatEuro(p.eingabe.geldwerterVorteilMonat)} im Monat` : null,
        p.eingabe.regelaltersgrenzeErreicht ? 'Regelaltersgrenze erreicht' : null,
        p.eingabe.vollrente ? 'volle Altersrente' : null,
        p.eingabe.aktivrente ? 'Aktivrente' : null,
        p.ergebnis?.minijob ? (p.ergebnis.minijob.rvBefreit ? 'Minijob, RV-befreit' : 'Minijob mit Rentenbeitrag') : null,
        p.rechtsstand.bezeichnung,
    ].filter(Boolean).join(' · ');

    return (
        <>
            <p className="druck-nur hidden text-sm print:block">Deine Angaben: {angaben}</p>
            <div className="druck-aus space-y-2">
                <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={kopieren} className={knopf}>
                        <Link2 className="h-4 w-4" /> Link kopieren
                    </button>
                    <button type="button" onClick={() => window.print()} className={knopf}>
                        <Printer className="h-4 w-4" /> Drucken
                    </button>
                </div>
                <div aria-live="polite" className="text-sm leading-relaxed text-slate-300">
                    {status?.ok && <p>Link kopiert. Er enthält deine Angaben – an den Server wird dabei nichts geschickt. Gib ihn nur weiter, wenn andere dein Gehalt sehen dürfen.</p>}
                    {status && !status.ok && (
                        <label className="block">
                            Kopieren nicht möglich. Markiere den Link selbst (er enthält deine Angaben):
                            <input readOnly value={window.location.origin + pfad} onFocus={(e) => e.target.select()} className="mt-1 h-11 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 font-mono text-xs text-white" />
                        </label>
                    )}
                </div>
            </div>
        </>
    );
}
