import { describe, expect, it } from 'vitest';
import { DELETE, GET, OPTIONS, POST } from '../../../app/mcp/route';
import { pruefeUndBeantworte } from '../nettoabfrage';

const KOEPFE = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' };

async function rpc(body: unknown) {
    const antwort = await POST(
        new Request('https://steuerlast-rechner.de/mcp', { method: 'POST', headers: KOEPFE, body: JSON.stringify(body) })
    );
    return { antwort, json: await antwort.json() };
}

const aufruf = (argumente: unknown) => ({
    jsonrpc: '2.0', id: 3, method: 'tools/call',
    params: { name: 'brutto_netto_berechnen', arguments: argumente },
});

describe('MCP-Server', () => {
    it('initialize liefert Name, Instructions und Header', async () => {
        const { antwort, json } = await rpc({
            jsonrpc: '2.0', id: 1, method: 'initialize',
            params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } },
        });
        expect(antwort.status).toBe(200);
        expect(antwort.headers.get('x-robots-tag')).toBe('noindex');
        expect(antwort.headers.get('access-control-allow-origin')).toBe('*');
        expect(json.result.serverInfo.name).toBe('Steuerlast-Rechner.de');
        expect(json.result.instructions).toContain('Keine Steuerberatung');
        expect(json.result.capabilities.tools).toBeDefined();
    });

    it('tools/list nennt beide Werkzeuge mit Annotationen und Schema', async () => {
        const { json } = await rpc({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
        const tools = json.result.tools as Array<{ name: string; description: string; annotations: object; inputSchema: { properties: Record<string, unknown> } }>;
        expect(tools.map((t) => t.name).sort()).toEqual(['brutto_netto_berechnen', 'rechengroessen_abrufen']);
        const netto = tools.find((t) => t.name === 'brutto_netto_berechnen')!;
        expect(netto.annotations).toMatchObject({ readOnlyHint: true, idempotentHint: true, openWorldHint: false });
        expect(netto.inputSchema.properties.bruttoMonat).toBeDefined();
        expect(netto.description).toContain('Keine Steuerberatung');
    });

    it('tools/call stimmt mit der gemeinsamen Berechnung (GET-Route) überein', async () => {
        const { json } = await rpc(aufruf({ bruttoMonat: 4000, steuerklasse: 1, bundesland: 'NW' }));
        expect(json.result.isError).toBeFalsy();
        const erwartet = pruefeUndBeantworte({ bruttoMonat: 4000, steuerklasse: 1, bundesland: 'NW' });
        if (!erwartet.ok) throw new Error('Referenz fehlgeschlagen');
        expect(json.result.structuredContent).toEqual(JSON.parse(JSON.stringify(erwartet.antwort)));
        expect(json.result.content[0].text).toContain(erwartet.antwort.zusammenfassung);
    });

    it('lehnt 60.000 als Text mit Tausenderpunkt ab, akzeptiert "60000" als Text', async () => {
        const { json } = await rpc(aufruf({ bruttoJahr: '60.000' }));
        expect(json.result.isError).toBe(true);
        expect(json.result.content[0].text).toContain('ohne Tausendertrennzeichen');
        const ok = await rpc(aufruf({ bruttoJahr: '60000' }));
        expect(ok.json.result.isError).toBeFalsy();
        expect(ok.json.result.structuredContent.brutto.jahr).toBe(60000);
    });

    it('warnt bei sehr kleinem Betrag (JSON-Zahl 60) vorn im Text und in hinweise', async () => {
        const { json } = await rpc(aufruf({ bruttoJahr: 60 }));
        expect(json.result.isError).toBeFalsy();
        expect(json.result.content[0].text.startsWith('Sehr kleiner Betrag')).toBe(true);
        expect(json.result.structuredContent.hinweise[0]).toContain('60000');
    });

    it('lehnt 60.000 als Text mit Hinweis als Tool-Fehler ab', async () => {
        const { json } = await rpc(aufruf({ bruttoJahr: '60.000' }));
        expect(json.result.isError).toBe(true);
        expect(json.result.content[0].text.length).toBeGreaterThan(10);
    });

    it('lehnt fehlendes Brutto als Tool-Fehler mit Hinweis ab', async () => {
        const { json } = await rpc(aufruf({ steuerklasse: 1 }));
        expect(json.result.isError).toBe(true);
        expect(json.result.content[0].text).toContain('bruttoJahr');
    });

    it('rechengroessen_abrufen liefert Werte mit Quellen', async () => {
        const { json } = await rpc({
            jsonrpc: '2.0', id: 4, method: 'tools/call',
            params: { name: 'rechengroessen_abrufen', arguments: {} },
        });
        const liste = json.result.structuredContent.rechengroessen;
        expect(liste.length).toBeGreaterThan(5);
        expect(liste[0].quelle).toBeTruthy();
    });

    it('GET und DELETE: 405, OPTIONS: CORS mit MCP-Headern', async () => {
        expect(GET().status).toBe(405);
        expect(DELETE().status).toBe(405);
        const o = OPTIONS();
        expect(o.status).toBe(204);
        expect(o.headers.get('access-control-allow-headers')).toContain('Mcp-Session-Id');
        expect(o.headers.get('access-control-allow-headers')).toContain('Mcp-Protocol-Version');
    });
});
