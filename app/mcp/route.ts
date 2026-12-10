import { mcpBeantworten } from '../../lib/schnittstelle/mcp';

/**
 * Öffentlicher MCP-Server (Streamable HTTP, zustandslos, ohne Anmeldung).
 * Eintragen als Connector: https://steuerlast-rechner.de/mcp
 * Aufbau und Datenschutz: lib/schnittstelle/mcp.ts
 */

export const dynamic = 'force-dynamic';

const KOEPFE = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers':
        'Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID',
    'Access-Control-Expose-Headers': 'Mcp-Session-Id, Mcp-Protocol-Version',
    'X-Robots-Tag': 'noindex',
    'Cache-Control': 'no-store',
} as const;

function mitKoepfen(antwort: Response): Response {
    const koepfe = new Headers(antwort.headers);
    for (const [k, v] of Object.entries(KOEPFE)) koepfe.set(k, v);
    return new Response(antwort.body, { status: antwort.status, statusText: antwort.statusText, headers: koepfe });
}

export function OPTIONS() {
    return new Response(null, { status: 204, headers: { ...KOEPFE, 'Access-Control-Max-Age': '86400' } });
}

export async function POST(request: Request) {
    return mitKoepfen(await mcpBeantworten(request));
}

/** Zustandslos: keine Sitzung zum Beenden und kein Server-Stream. Laut Spezifikation ist 405 zulässig. */
function nichtErlaubt() {
    return Response.json(
        {
            jsonrpc: '2.0',
            error: { code: -32000, message: 'Method not allowed. Dieser Server ist zustandslos; bitte POST verwenden.' },
            id: null,
        },
        { status: 405, headers: { ...KOEPFE, Allow: 'POST, OPTIONS' } }
    );
}

export const GET = nichtErlaubt;
export const DELETE = nichtErlaubt;
