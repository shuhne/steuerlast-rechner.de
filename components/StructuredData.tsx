import React from 'react';
import { SEITE, absolut } from '../lib/seite';
import { PAP_META } from '../lib/tax';

interface StructuredDataProps {
    /**
     * Optional structured data override. Must NEVER contain user-supplied strings.
     * Only pass hardcoded, trusted values (e.g. legal/Impressum metadata).
     * User input here would bypass XSS protections since this renders into a
     * script tag via dangerouslySetInnerHTML.
     */
    data?: Record<string, unknown>;
}

/**
 * Website, Betreiber und Anwendung als ein verknüpfter Graph. Suchmaschinen
 * und KI-Systeme erkennen daran, wer die Zahlen verantwortet und dass es eine
 * maschinell nutzbare Schnittstelle gibt.
 */
const STANDARD_GRAPH = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "WebSite",
            "@id": absolut('/#website'),
            "url": SEITE.url,
            "name": SEITE.name,
            "inLanguage": SEITE.sprache,
            "publisher": { "@id": absolut('/#betreiber') },
        },
        {
            "@type": "Person",
            "@id": absolut('/#betreiber'),
            "name": SEITE.betreiber.name,
            "url": SEITE.betreiber.url,
        },
        {
            "@type": "WebApplication",
            "@id": absolut('/#rechner'),
            "name": `Brutto-Netto-Rechner ${PAP_META.jahr}`,
            "url": SEITE.url,
            "applicationCategory": "FinanceApplication",
            "operatingSystem": "Web",
            "inLanguage": SEITE.sprache,
            "isAccessibleForFree": true,
            "offers": {
                "@type": "Offer",
                "price": "0",
                "priceCurrency": "EUR",
            },
            "author": { "@id": absolut('/#betreiber') },
            "publisher": { "@id": absolut('/#betreiber') },
            "featureList": [
                `Lohnsteuer nach dem amtlichen Programmablaufplan ${PAP_META.jahr} des BMF`,
                "Sozialabgaben mit Arbeitgeberanteilen",
                "Teilzeitanalyse und Grenzabgabenquote",
                "Szenarien künftiger Beitragssätze mit ausgewiesenem Rechtsstatus",
                "Öffentliche Rechenschnittstelle (OpenAPI) für Software-Agenten",
            ],
            "description": `Kostenloser Brutto-Netto-Rechner für ${PAP_META.jahr}. Die Lohnsteuer folgt dem amtlichen Programmablaufplan des Bundesfinanzministeriums und wird gegen die amtlichen Prüftabellen getestet.`,
            // Fundstelle laut docs/wissensspeicher/quellenregister.md.
            "isBasedOn": "https://www.bundesfinanzministerium.de/Web/DE/Themen/Steuern/Steuerarten/Lohnsteuer/Programmablaufplan/programmablaufplan.html",
            "sameAs": [SEITE.quellcode],
        },
    ],
};

export function StructuredData({ data }: StructuredDataProps) {
    const defaultData = STANDARD_GRAPH;

    const structuredData = data || defaultData;

    // Escape </script> sequences to prevent premature script-tag termination (XSS).
    // JSON.stringify does not escape these sequences on its own.
    const safeJson = JSON.stringify(structuredData).replace(/<\/script>/gi, '<\\/script>');

    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: safeJson }}
        />
    );
}
