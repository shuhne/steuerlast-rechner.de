/**
 * Gemeinsame Antwortköpfe der öffentlichen Schnittstellen.
 *
 * CORS ist offen: Die Schnittstelle ist zustandslos, braucht keine Anmeldung
 * und gibt nur zurück, was der Aufrufer selbst geschickt hat. Browserbasierte
 * Agenten und Seiten Dritter sollen sie direkt aufrufen können.
 *
 * `X-Robots-Tag: noindex` hält einzelne Rechenergebnisse aus Suchindizes,
 * ohne Agenten den Abruf per robots.txt zu verbieten.
 */
export const OFFENE_KOEPFE = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'X-Robots-Tag': 'noindex',
} as const;

/** Antwort auf CORS-Vorabanfragen. */
export function vorabanfrage(): Response {
    return new Response(null, {
        status: 204,
        headers: { ...OFFENE_KOEPFE, 'Access-Control-Max-Age': '86400' },
    });
}
