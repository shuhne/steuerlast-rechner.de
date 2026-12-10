/**
 * Stammdaten der Website.
 *
 * Basisadresse, Name und Betreiber standen vorher in vier Dateien von Hand.
 * Sitemap, robots.txt, strukturierte Daten, llms.txt und die OpenAPI-
 * Beschreibung lesen sie jetzt von hier, damit eine Domainänderung nicht
 * einzelne Stellen vergisst.
 */
export const SEITE = {
    url: 'https://steuerlast-rechner.de',
    name: 'Steuerlast-Rechner.de',
    /** Version des MCP-Servers (Schnittstelle, nicht Rechenkern). */
    mcpVersion: '1.0.0',
    sprache: 'de-DE',
    betreiber: {
        name: 'Sascha Huhne',
        url: 'https://shuhne.de',
    },
    quellcode: 'https://github.com/shuhne/steuerlast-rechner.de',
    kontakt: 'info@steuerlast-rechner.de',
} as const;

/** Absolute Adresse eines Pfads dieser Website. */
export function absolut(pfad: string): string {
    return new URL(pfad, SEITE.url).toString();
}
