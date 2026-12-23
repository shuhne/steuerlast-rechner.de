import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { z } from 'zod';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { PAP_META, RECHTSSTAND_GELTEND } from '../tax';
import { SEITE, absolut } from '../seite';
import { rechengroessenListe } from './llms';
import {
    BEISPIEL_URL,
    KLEINER_BETRAG_HINWEIS,
    NettoAbfrageSchema,
    normalisiereTextwerte,
    pruefeUndBeantworte,
    WAHRHEITSFELDER,
    ZAHLENFELDER,
    ZAHLENFORMAT_HINWEIS,
} from './nettoabfrage';

/**
 * MCP-Server (Model Context Protocol) für Claude, ChatGPT und andere Clients.
 *
 * Zustandslos und ohne Anmeldung: Jeder Aufruf bekommt einen frischen Server
 * und einen Transport ohne Sitzung. Das passt zu serverlosem Betrieb, wo
 * Instanzen kommen und gehen. Gerechnet wird über dieselbe Funktion wie bei
 * GET /api/brutto-netto (`pruefeUndBeantworte`), das Eingabeschema ist das
 * Zod-Schema der Abfrage und wird nicht dupliziert.
 *
 * DATENSCHUTZ
 * Eingaben und Ergebnisse werden nicht protokolliert. Anders als beim
 * Browser-Rechner verlassen die Angaben hier das Gerät des Nutzers: Sie gehen
 * vom Client des Nutzers (z. B. Claude) an diesen Server.
 */

export const MCP_WERKZEUG_NETTO = 'brutto_netto_berechnen';
export const MCP_WERKZEUG_RECHENGROESSEN = 'rechengroessen_abrufen';

const ANWEISUNGEN =
    'Brutto-Netto-Rechner für Deutschland nach geltendem Recht. Mit brutto_netto_berechnen ' +
    'bekommst du aus einem Jahres- oder Monatsbrutto das Netto samt Abzügen und getroffenen Annahmen; ' +
    'rechengroessen_abrufen liefert die zugrunde liegenden Werte mit Quellen. ' +
    'Nenne dem Nutzer die Annahmen aus der Zusammenfassung. Keine Steuerberatung.';

const BESCHREIBUNG_NETTO =
    `Berechnet das Netto aus einem Brutto für Arbeitnehmer in Deutschland nach geltendem Recht ${RECHTSSTAND_GELTEND.jahr}: ` +
    `Lohnsteuer, Solidaritätszuschlag, Kirchensteuer und Sozialabgaben nach dem amtlichen ` +
    `Programmablaufplan ${PAP_META.jahr} des Bundesfinanzministeriums (vorläufig weiter gültig, gegen die amtlichen Prüftabellen getestet). ` +
    `Nur bruttoJahr oder bruttoMonat ist Pflicht, alle anderen Angaben haben dokumentierte Standardwerte, ` +
    `die in der Antwort unter "annahmen" stehen. Angaben als Zahlen ohne Tausendertrennzeichen. ` +
    `Grenzen: abgebildet ist der laufende Lohnsteuerabzug, nicht die Einkommensteuerveranlagung; ` +
    `nicht modelliert sind u. a. betriebliche Altersvorsorge, Dienstwagenbewertung, Besteuerung der Rente und ` +
    `Mehrfachbeschäftigung. Rechtsstände außer "geltendes Recht" sind Szenarien und kein geltendes Recht. ` +
    `Keine Steuerberatung.`;

/**
 * Eingabeschema des Werkzeugs: das Schema der Abfrage, bei Zahlen- und
 * Wahrheitsfeldern zusätzlich mit Text erlaubt. Modelle schreiben Beträge
 * gelegentlich als Text; ohne das würde ein JSON-Wert wie 60.000 still zur
 * Zahl 60. Text läuft durch denselben Parser wie bei GET (normalisiereTextwerte).
 */
function werkzeugSchema() {
    const form: Record<string, z.ZodType> = { ...NettoAbfrageSchema.shape };
    for (const feld of [...ZAHLENFELDER, ...WAHRHEITSFELDER]) {
        const original = NettoAbfrageSchema.shape[feld];
        form[feld] = z.union([original, z.string()]).optional().describe(original.description ?? '');
    }
    return form;
}

export function mcpServerErzeugen(): McpServer {
    const server = new McpServer(
        { name: SEITE.name, version: SEITE.mcpVersion, websiteUrl: SEITE.url },
        { instructions: ANWEISUNGEN }
    );

    server.registerTool(
        MCP_WERKZEUG_NETTO,
        {
            title: 'Brutto-Netto berechnen',
            description: BESCHREIBUNG_NETTO,
            // Dasselbe Schema wie GET /api/brutto-netto; die Regel "genau eines von
            // bruttoJahr/bruttoMonat" prüft pruefeUndBeantworte erneut.
            inputSchema: werkzeugSchema(),
            annotations: {
                title: 'Brutto-Netto berechnen',
                readOnlyHint: true,
                idempotentHint: true,
                destructiveHint: false,
                openWorldHint: false,
            },
        },
        (eingabe): CallToolResult => {
            const ergebnis = pruefeUndBeantworte(normalisiereTextwerte(eingabe));
            if (!ergebnis.ok) {
                return {
                    isError: true,
                    content: [{
                        type: 'text',
                        text:
                            `${ergebnis.fehler}. ${ZAHLENFORMAT_HINWEIS} Beispiel: ${BEISPIEL_URL} ` +
                            `Details: ${JSON.stringify(ergebnis.details)}`,
                    }],
                };
            }
            const antwort = ergebnis.antwort;
            return {
                content: [{ type: 'text', text: `${antwort.hinweise.includes(KLEINER_BETRAG_HINWEIS) ? `${KLEINER_BETRAG_HINWEIS}\n\n` : ''}${antwort.zusammenfassung}\n\n${JSON.stringify(antwort)}` }],
                structuredContent: antwort as unknown as Record<string, unknown>,
            };
        }
    );

    server.registerTool(
        MCP_WERKZEUG_RECHENGROESSEN,
        {
            title: 'Rechengrößen und Quellen abrufen',
            description:
                'Liefert die wichtigsten Rechengrößen der Sozialversicherung (Beitragsbemessungsgrenzen, ' +
                'Beitragssätze, Geringfügigkeitsgrenze, Mindestlohn) mit Rechtsstatus und Quelle. ' +
                'Nützlich, um Annahmen der Berechnung zu belegen. Keine Steuerberatung.',
            inputSchema: {},
            annotations: {
                title: 'Rechengrößen abrufen',
                readOnlyHint: true,
                idempotentHint: true,
                destructiveHint: false,
                openWorldHint: false,
            },
        },
        (): CallToolResult => {
            const rechengroessen = rechengroessenListe();
            const daten = { rechengroessen, ueberblick: absolut('/llms.txt') };
            const text = rechengroessen
                .map((r) => `- ${r.bezeichnung}: ${r.wert} (${r.rechtsstatusText}; Quelle: ${r.quelle})`)
                .join('\n');
            return { content: [{ type: 'text', text }], structuredContent: daten };
        }
    );

    return server;
}

/** Eine MCP-Anfrage zustandslos beantworten. */
export async function mcpBeantworten(anfrage: Request): Promise<Response> {
    const server = mcpServerErzeugen();
    const transport = new WebStandardStreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
    });
    await server.connect(transport);
    return transport.handleRequest(anfrage);
}
