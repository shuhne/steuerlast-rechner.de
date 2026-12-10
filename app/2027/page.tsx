import React from 'react';
import type { Metadata } from 'next';
import { CalendarClock } from 'lucide-react';
import { KARTE, LINK, QuellenZeile, Tabelle, Themenseite } from '../../components/themen/Bausteine';
import { StructuredData } from '../../components/StructuredData';
import { datumDeutsch } from '../../lib/herkunft';
import { euro } from '../../lib/schnittstelle/nettoabfrage';
import { metadatenFuer } from '../../lib/seiten';
import { SEITE } from '../../lib/seite';
import { BMF_UEBERGANG_LSTABZUG_2027, PAP_META, RECHTSSTAND_2027, RECHTSSTATUS_LABEL } from '../../lib/tax';
import { jahr2027, RECHERCHESTAND } from '../../lib/themen';

/**
 * Was ändert sich 2027?
 *
 * Werte, Rechtsstatus und Quellen kommen aus `SV_2027` und dem Rechtsstand
 * `2027-entwurf` (lib/tax/parameter); die Seite schreibt keinen Wert und keinen
 * Status selbst. Beim Jahreswechsel: siehe docs/wissensspeicher/runbook-jahreswechsel.md.
 */

const PFAD = '/2027';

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
                erlaeuterung={`Wert ${j.jahr} und Vorjahr ${PAP_META.jahr} mit Rechtsstatus und Quelle, Stand ${stand}. Alles unterhalb von „Geltendes Recht“ ist ausdrücklich gekennzeichnet.`}
                kopf={['Größe', `${j.jahr}`, `Vorjahr ${PAP_META.jahr}`, 'Rechtsstatus', 'Quelle']}
                textSpalten={[3, 4]}
                zeilen={j.zeilen.map((z) => ({
                    schluessel: z.bezeichnung,
                    zellen: [
                        z.bezeichnung,
                        z.wert2027,
                        z.wert2026,
                        z.belastbarkeit === 'belegt' ? z.status : `${z.status}, ${z.belastbarkeit}`,
                        <span key="q">
                            <QuellenZeile quelle={z.quelle} />
                            {z.anmerkung && <span className="mt-1 block text-slate-400">{z.anmerkung}</span>}
                        </span>,
                    ],
                }))}
                fuss={`Nicht wörtlich aus einer Quelle übernommen, sondern hergeleitet: ${nichtBelegt.join('; ')}. Die Herleitung steht in der Spalte „Quelle“.`}
            />
            <Tabelle
                id="tabelle-sozialabgaben-2027"
                titel={`Sozialabgaben ${PAP_META.jahr} und Szenario ${j.jahr}`}
                erlaeuterung={`Sozialabgaben des Arbeitnehmers im Monat, Steuerklasse I, kinderlos. Szenario: ${RECHTSSTAND_2027.bezeichnung}, kein geltendes Recht.`}
                kopf={['Brutto im Monat', `Geltendes Recht ${PAP_META.jahr}`, `Szenario ${j.jahr}`, 'Unterschied']}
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
                <h2 id="nicht-modelliert-2027" className="text-xl font-semibold text-white">Was das Szenario nicht abbildet</h2>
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
                <h2 className="text-2xl font-bold text-white">{`So rechnest du mit dem ${j.jahr}-Szenario`}</h2>
                <p className="leading-relaxed text-slate-400">
                    {`Im Rechner wählst du das Szenario „${RECHTSSTAND_2027.bezeichnung}“. Es ist als „${RECHTSSTATUS_LABEL[RECHTSSTAND_2027.rechtsstatus]}“ gekennzeichnet und kein geltendes Recht. Agenten und Skripte setzen den Parameter rechtsstand=${RECHTSSTAND_2027.id}.`}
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
                results={results}
                inhalt={inhalt}
                faq={j.faq}
            />
        </>
    );
}
