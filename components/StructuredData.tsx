import React from 'react';
import { seitenGraph } from '../lib/strukturierte-daten';

interface StructuredDataProps {
    /** Pfad der Seite im Register `lib/seiten.ts`, z. B. `/faq`. */
    pfad: string;
}

/**
 * Schreibt das JSON-LD einer Seite. Der Inhalt kommt ausschließlich aus
 * `seitenGraph` (feste Werte, Register, Parameter) - niemals Nutzereingaben,
 * denn er landet über dangerouslySetInnerHTML im Script-Tag.
 */
export function StructuredData({ pfad }: StructuredDataProps) {
    // JSON.stringify maskiert '<' nicht; ohne das könnte '</script>' den Tag
    // vorzeitig beenden (XSS).
    const safeJson = JSON.stringify(seitenGraph(pfad)).replace(/</g, '\\u003c');

    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: safeJson }}
        />
    );
}
