import React from 'react';
import type { Metadata } from 'next';
import { CalendarClock } from 'lucide-react';
import { KARTE, LINK, QuellenZeile, Tabelle, Themenseite } from '../../components/themen/Bausteine';
import { Balkendiagramm } from '../../components/themen/Nettobalken';
import { ANTEIL_FARBEN } from '../../components/themen/Bildmarke';
import { StructuredData } from '../../components/StructuredData';
import { datumDeutsch } from '../../lib/herkunft';
import { euro } from '../../lib/schnittstelle/nettoabfrage';
import { metadatenFuer } from '../../lib/seiten';
import { SEITE } from '../../lib/seite';
import { BMF_UEBERGANG_LSTABZUG_2027, RECHTSSTAND_2027, RECHTSSTAND_GELTEND, RECHTSSTATUS_LABEL, SV_2026, SV_2027 } from '../../lib/tax';
import { jahr2027, RECHERCHESTAND, statusEtikett } from '../../lib/themen';
import { rechnerLink } from '../../lib/rechner-link';

/**
 * Was ändert sich 2027?
 *
 * Werte, Rechtsstatus und Quellen kommen aus `SV_2027` und dem Szenario
 * `2027-entwurf` (lib/tax/parameter); die Seite schreibt keinen Wert und keinen
 * Status selbst. Beim Jahreswechsel: siehe docs/wissensspeicher/runbook-jahreswechsel.md.
 */

const PFAD = '/2027';

/** Kennzahlen im Einstieg: die Größen, nach denen am häufigsten gefragt wird. */
const KACHELN = [
    { titel: 'Beitragsgrenze Rente', schluessel: 'bbgRvAv', stellen: 0 },
    { titel: 'Beitragsgrenze Kranken', schluessel: 'bbgKv', stellen: 0 },
    { titel: 'Mindestlohn je Stunde', schluessel: 'mindestlohn', stellen: 2 },
    { titel: 'Minijobgrenze im Monat', schluessel: 'geringfuegigkeitsgrenze', stellen: 0 },
] as const;

function Kennzahlen() {
    return (
        <ul className="grid grid-cols-2 gap-2">
            {KACHELN.map(({ titel, schluessel, stellen }) => {
                const neu = SV_2027[schluessel];
                return (
                    // Gleicher Kachelstil wie KARTE.kennzahl im Rechner (dort ein Client-Modul).
                    <li key={schluessel} className="min-w-0 rounded-xl border border-slate-800 bg-slate-950 p-3">
                        <p className="text-xs leading-snug text-slate-400 hyphens-auto">{titel}</p>
                        <p className="mt-1 text-xs tabular-nums text-slate-400">
                            {`${SV_2026.jahr}: ${euro(SV_2026[schluessel].wert, stellen)} →`}
                        </p>
                        <p className="text-lg font-bold tabular-nums text-white">
                            <span className="sr-only">{`${SV_2027.jahr}: `}</span>
                            {euro(neu.wert, stellen)}
                        </p>
                        <p className="mt-1 text-[11px] leading-snug text-slate-400">{statusEtikett(neu.rechtsstatus, neu.quelle)}</p>
                    </li>
                );
            })}
        </ul>
    );
}

export const metadata: Metadata = metadatenFuer(PFAD);

export default function Jahr2027Seite() {
    const j = jahr2027();
    const stand = datumDeutsch(RECHERCHESTAND);
    const nichtBelegt = j.zeilen.filter((z) => z.belastbarkeit !== 'belegt').map((z) => z.bezeichnung);

    const results = (
        <>
            <Tabelle
                id="tabelle-2027"
                titel={`Bekannte Werte ${j.jahr} im Überblick`}
                erlaeuterung={`Wert ${j.jahr} und Vorjahr ${SV_2026.jahr} mit Rechtsstatus und Quelle, Stand ${stand}. Alles unterhalb von „Geltendes Recht“ ist ausdrücklich gekennzeichnet.`}
                kopf={['Größe', `${j.jahr}`, `Vorjahr ${SV_2026.jahr}`, 'Rechtsstatus', 'Quelle']}
                textSpalten={[3, 4]}
                ohneBeschriftung={[4]}
                zeilen={j.zeilen.map((z) => ({
                    schluessel: z.bezeichnung,
                    zellen: [
                        z.bezeichnung,
                        z.wert2027,
                        z.wert2026,
                        z.belastbarkeit === 'belegt' ? z.status : `${z.status}, ${z.belastbarkeit}`,
                        <details key="q" className="min-w-24 text-left">
                            <summary className="cursor-pointer py-1 text-indigo-300">Quelle und Hinweis</summary>
                            <p className="mt-1 [overflow-wrap:anywhere] text-slate-300">
                                <QuellenZeile quelle={z.quelle} />
                            </p>
                            {z.anmerkung && <p className="mt-1 [overflow-wrap:anywhere] text-slate-400">{z.anmerkung}</p>}
                        </details>,
                    ],
                }))}
                fuss={`Nicht wörtlich aus einer Quelle übernommen, sondern hergeleitet: ${nichtBelegt.join('; ')}. Die Herleitung steht je Zeile unter „Quelle und Hinweis“.`}
            />
            <Balkendiagramm
                id="diagramm-2027"
                titel={`Netto ${SV_2026.jahr} und ${j.jahr} im Vergleich`}
                kernaussage={j.nettoText}
                maximum={Math.max(...j.beispiele.flatMap((b) => [b.netto26, b.netto27]))}
                zeilen={j.beispiele.map((b) => ({
                    titel: `${euro(b.brutto, 0)} brutto: ${b.nettoDifferenz === 0 ? 'unverändert' : `${b.nettoDifferenz > 0 ? '+' : '−'}${euro(Math.abs(b.nettoDifferenz))} netto`}`,
                    balken: [
                        { name: `${SV_2026.jahr}`, wert: b.netto26, text: euro(b.netto26), farbe: ANTEIL_FARBEN.sozial },
                        { name: `${j.jahr}`, wert: b.netto27, text: euro(b.netto27), farbe: ANTEIL_FARBEN.netto },
                    ],
                }))}
                quelle={`eigene Berechnung, Steuerklasse I, kinderlos, Rechtsstand ${SV_2026.jahr} und ${j.jahr} ohne die nicht verkündete Pflegereform.`}
            />
            <Tabelle
                id="tabelle-sozialabgaben-2027"
                titel={`Sozialabgaben ${SV_2026.jahr} und ${j.jahr}`}
                erlaeuterung={`Sozialabgaben des Arbeitnehmers im Monat, Steuerklasse I, kinderlos, ohne die nicht verkündete Pflegereform.`}
                kopf={['Brutto im Monat', `Rechtsstand ${SV_2026.jahr}`, `Rechtsstand ${j.jahr}`, 'Unterschied']}
                zeilen={j.beispiele.map((b) => ({
                    schluessel: String(b.brutto),
                    zellen: [
                        euro(b.brutto, 0),
                        euro(b.sv26),
                        euro(b.sv27),
                        b.differenz === 0 ? 'unverändert' : `${b.differenz > 0 ? '+' : '−'}${euro(Math.abs(b.differenz))}`,
                    ],
                }))}
                fuss={j.beispielText}
            />
            <section className={`${KARTE} space-y-3`} aria-labelledby="nicht-modelliert-2027">
                <h2 id="nicht-modelliert-2027" className="text-xl font-semibold text-white">Was noch nicht eingerechnet ist</h2>
                <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-300">
                    {j.nichtModelliert.map((n) => (
                        <li key={n}>{n}</li>
                    ))}
                </ul>
            </section>
        </>
    );

    const inhalt = (
        <>
            <article className="space-y-4">
                <h2 className="text-2xl font-bold text-white">{`Lohnsteuer ${j.jahr}`}</h2>
                <p className="leading-relaxed text-slate-400">{j.papText}</p>
                <p className="text-sm leading-relaxed text-slate-400">
                    {'Quelle: '}
                    <QuellenZeile quelle={BMF_UEBERGANG_LSTABZUG_2027} />
                    {'.'}
                </p>
                <p className="leading-relaxed text-slate-400">{j.reformText}</p>
                <p className="text-sm leading-relaxed text-slate-400">
                    {'Den Stand aller Vorhaben mit Status führt der '}
                    <a href={`${SEITE.quellcode}/blob/main/docs/wissensspeicher/reformmonitor.md`} target="_blank" rel="noopener noreferrer" className={LINK}>Reformmonitor im Quellcode</a>
                    {'.'}
                </p>
            </article>
            <article className="space-y-4">
                <h2 className="text-2xl font-bold text-white">{`So rechnest du mit ${j.jahr}`}</h2>
                <p className="leading-relaxed text-slate-400">
                    {`Der Rechner rechnet standardmäßig mit dem Rechtsstand ${j.jahr}. Die Pflegereform wählst du als „${RECHTSSTAND_2027.bezeichnung}“; sie ist als „${RECHTSSTATUS_LABEL[RECHTSSTAND_2027.rechtsstatus]}“ gekennzeichnet. Agenten und Skripte setzen dafür den Parameter rechtsstand=${RECHTSSTAND_2027.id}.`}
                </p>
            </article>
        </>
    );

    return (
        <>
            <StructuredData pfad={PFAD} />
            <Themenseite
                pfad={PFAD}
                kicker={`Ausblick ${j.jahr}`}
                icon={<CalendarClock className="h-5 w-5" aria-hidden="true" />}
                h1={`Was ändert sich ${j.jahr} bei Netto und Sozialabgaben?`}
                antwort={j.antwort}
                einstieg={<Kennzahlen />}
                rechnerHref={rechnerLink({ szenarioId: RECHTSSTAND_GELTEND.id })}
                results={results}
                inhalt={inhalt}
                faq={j.faq}
            />
        </>
    );
}
