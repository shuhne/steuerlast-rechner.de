import React from 'react';
import type { Metadata } from 'next';
import { Users } from 'lucide-react';
import { KARTE, QuellenZeile, Tabelle, Themenseite } from '../../components/themen/Bausteine';
import { StructuredData } from '../../components/StructuredData';
import { PAP_QUELLE } from '../../lib/herkunft';
import { euro, musterfall } from '../../lib/schnittstelle/nettoabfrage';
import { metadatenFuer } from '../../lib/seiten';
import { PAP_META } from '../../lib/tax';
import { PAAR_BEISPIELE, steuerklassenPaare } from '../../lib/themen';

/**
 * Steuerklassenkombinationen für Paare: III/V gegen IV/IV.
 *
 * Alle Zahlen kommen aus `steuerklassenPaare()` (lib/themen/steuerklassen-paare.ts)
 * und damit aus `steuerklassenvergleich()` und `berechne()`.
 */

const PFAD = '/steuerklassen-paare';
const JAHR = PAP_META.jahr;

export const metadata: Metadata = metadatenFuer(PFAD);

export default function SteuerklassenPaareSeite() {
    const p = steuerklassenPaare();
    const muster = musterfall(PAAR_BEISPIELE[0][0], 1);

    const results = (
        <>
            {p.beispiele.map((b, i) => (
                <Tabelle
                    key={`${b.a}-${b.b}`}
                    id={`tabelle-paar-${i + 1}`}
                    titel={`Beispiel ${i + 1}: ${euro(b.a, 0)} und ${euro(b.b, 0)} brutto im Monat`}
                    erlaeuterung="Netto im Monat bei laufendem Lohnsteuerabzug. Person A verdient das höhere Gehalt. Bei III / V hat A die Klasse III, bei V / III die Klasse V."
                    kopf={['Kombination', 'Netto Person A', 'Netto Person B', 'Gemeinsames Netto', 'Unterschied zu IV / IV']}
                    zeilen={b.zeilen.map((z) => ({
                        schluessel: z.bezeichnung,
                        zellen: [
                            z.bezeichnung,
                            euro(z.nettoA),
                            euro(z.nettoB),
                            euro(z.nettoGesamt),
                            z.gegenIV === 0 ? 'Basis' : `${z.gegenIV > 0 ? '+' : '−'}${euro(Math.abs(z.gegenIV))}`,
                        ],
                    }))}
                    fuss="Laufender Abzug, keine Jahressteuer: Die Einkommensteuerveranlagung ist nicht berechnet."
                />
            ))}
            <section className={`${KARTE} space-y-3`} aria-labelledby="annahmen-paare">
                <h2 id="annahmen-paare" className="text-xl font-semibold text-white">Annahmen und Quellen</h2>
                <p className="text-sm leading-relaxed text-slate-300">{`Für beide Personen: ${muster.annahmen}. Keine Einmalzahlungen, keine Freibeträge. Rechtsstand: ${muster.rechtsstand.bezeichnung}.`}</p>
                <p className="text-sm leading-relaxed text-slate-400">
                    {'Lohnsteuer: '}
                    <QuellenZeile quelle={{ ...PAP_QUELLE, fundstelle: `Version ${PAP_META.version}`, stand: PAP_META.stand.slice(0, 10) }} />
                    {'. Die Sozialabgaben hängen nicht von der Steuerklasse ab; nur die Lohnsteuer unterscheidet sich zwischen den Kombinationen.'}
                </p>
            </section>
        </>
    );

    const inhalt = (
        <>
            <article className="space-y-4">
                <h2 className="text-2xl font-bold text-white">Was die Steuerklasse ändert – und was nicht</h2>
                <p className="leading-relaxed text-slate-400">{p.veranlagungText}</p>
                <p className="leading-relaxed text-slate-400">{p.zweitesText}</p>
            </article>
            <article className="space-y-4">
                <h2 className="text-2xl font-bold text-white">Faktorverfahren und geplante Änderungen</h2>
                <p className="leading-relaxed text-slate-400">{p.faktorText}</p>
                <p className="leading-relaxed text-slate-400">{p.abschaffungText}</p>
            </article>
        </>
    );

    return (
        <>
            <StructuredData pfad={PFAD} />
            <Themenseite
                pfad={PFAD}
                kicker={`Steuerklassen ${JAHR}`}
                icon={<Users className="h-5 w-5" aria-hidden="true" />}
                h1={`III/V oder IV/IV? Was Paare ${JAHR} netto bekommen`}
                antwort={p.antwort}
                results={results}
                inhalt={inhalt}
                faq={p.faq}
            />
        </>
    );
}
