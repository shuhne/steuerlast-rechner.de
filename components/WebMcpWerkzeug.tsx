'use client';

import { useEffect } from 'react';

/**
 * Stellt den Rechner als WebMCP-Werkzeug bereit.
 *
 * WebMCP lässt KI-Agenten im Browser (z. B. Gemini in Chrome) Funktionen
 * einer Seite direkt aufrufen, statt Formularfelder anzuklicken. Das Werkzeug
 * rechnet - wie die Oberfläche - lokal im Browser. Es gibt keinen
 * Netzwerkaufruf, die Datenschutzzusage der Seite gilt unverändert.
 *
 * STAND DER SCHNITTSTELLE (Oktober 2026)
 * Experimentell, in Chrome als Origin Trial. Die Registrierung lag zunächst
 * auf `navigator.modelContext` und liegt jetzt auf `document.modelContext`;
 * beide werden geprüft. Fehlt die Schnittstelle, passiert nichts - deshalb
 * wird das Rechenmodul samt Zod erst nachgeladen, wenn sie vorhanden ist.
 * Siehe https://developer.chrome.com/docs/ai/webmcp/imperative-api
 */

interface WerkzeugBeschreibung {
    name: string;
    description: string;
    inputSchema: object;
    annotations?: { readOnlyHint?: boolean };
    execute: (eingabe: unknown) => Promise<string>;
}

export interface ModelContext {
    registerTool: (
        werkzeug: WerkzeugBeschreibung,
        optionen?: { signal?: AbortSignal }
    ) => unknown;
}

export const WERKZEUG_NAME = 'brutto_netto_berechnen';

function modelContext(): ModelContext | undefined {
    const kandidaten = [
        (document as unknown as { modelContext?: ModelContext }).modelContext,
        (navigator as unknown as { modelContext?: ModelContext }).modelContext,
    ];
    return kandidaten.find((k) => typeof k?.registerTool === 'function');
}

/**
 * Meldet das Werkzeug an. Gibt eine Abmeldefunktion zurück, falls die
 * Schnittstelle eine liefert (frühe Fassungen: Objekt mit unregister()).
 * Neuere Fassungen melden über das AbortSignal ab.
 */
export async function werkzeugAnmelden(
    kontext: ModelContext,
    signal: AbortSignal
): Promise<(() => void) | undefined> {
    const { NETTO_ABFRAGE_JSON_SCHEMA, pruefeUndBeantworte } = await import(
        '../lib/schnittstelle/nettoabfrage'
    );
    if (signal.aborted) return undefined;
    const rueckgabe = await kontext.registerTool(
        {
            name: WERKZEUG_NAME,
            description:
                'Berechnet das Nettogehalt in Deutschland nach dem amtlichen Verfahren des ' +
                'Bundesfinanzministeriums. Mindestens bruttoJahr oder bruttoMonat angeben; ' +
                'alle übrigen Angaben haben Standardwerte, die die Antwort nennt. Rechnet ' +
                'lokal im Browser, es werden keine Daten übertragen.',
            inputSchema: NETTO_ABFRAGE_JSON_SCHEMA,
            annotations: { readOnlyHint: true },
            execute: async (eingabe) => JSON.stringify(pruefeUndBeantworte(eingabe)),
        },
        { signal }
    );
    const alt = rueckgabe as { unregister?: () => void } | undefined;
    return typeof alt?.unregister === 'function' ? () => alt.unregister?.() : undefined;
}

export function WebMcpWerkzeug() {
    useEffect(() => {
        const kontext = modelContext();
        if (!kontext) return;

        const abbruch = new AbortController();
        let abmelden: (() => void) | undefined;

        werkzeugAnmelden(kontext, abbruch.signal)
            .then((f) => {
                if (abbruch.signal.aborted) f?.();
                else abmelden = f;
            })
            // Experimentelle Schnittstelle: Ein Fehler hier darf die Seite nicht stören.
            .catch(() => {});

        return () => {
            abbruch.abort();
            abmelden?.();
        };
    }, []);

    return null;
}
