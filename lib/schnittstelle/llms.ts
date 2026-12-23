import {
    PAP_META,
    RECHTSSTAENDE,
    RECHTSSTAND_GELTEND,
    RECHTSSTATUS_LABEL,
    runden,
    SV_GELTEND,
    UEBERGANG_LOHNSTEUER_HINWEIS,
} from '../tax';
import type { Parameter } from '../tax';
import { SEITE, absolut } from '../seite';
import { herkunftAbsatz } from '../herkunft';
import { indexierbareSeiten } from '../seiten';
import { STUFEN_PFAD } from '../stufen';
import {
    BEISPIEL_URL,
    euro,
    musterfall,
    NETTO_ABFRAGE_JSON_SCHEMA,
    STEUERKLASSE_ROEMISCH,
    TABELLEN_STEUERKLASSEN,
    ZAHLENFORMAT_HINWEIS,
} from './nettoabfrage';

/**
 * Inhalt von /llms.txt (Format nach llmstxt.org).
 *
 * Eine knappe Markdown-Beschreibung für Sprachmodelle: was die Seite kann,
 * wie ein Agent sie aufruft und welche Werte gelten. Jede Zahl wird aus
 * `parameter/` oder aus `berechne()` gelesen und trägt ihre Quelle - eine
 * Agentenbeschreibung, die von Hand gepflegt wird, veraltet beim nächsten
 * Jahreswechsel unbemerkt.
 */

function wertText(p: Parameter<number>): string {
    switch (p.einheit) {
        case 'EUR/Jahr': return `${euro(p.wert, 0)} im Jahr`;
        case 'EUR/Monat': return `${euro(p.wert, 0)} im Monat`;
        case 'EUR/Stunde': return `${euro(p.wert)} je Stunde`;
        default: return `${runden(p.wert * 100, 3).toLocaleString('de-DE')} %`;
    }
}

function quelleText(p: Parameter<number>): string {
    const titel = p.quelle.fundstelle ? `${p.quelle.titel}, ${p.quelle.fundstelle}` : p.quelle.titel;
    return p.quelle.url ? `[${titel}](${p.quelle.url})` : titel;
}

const RECHENGROESSEN: Array<[string, Parameter<number>]> = [
    ['Beitragsbemessungsgrenze Renten- und Arbeitslosenversicherung', SV_GELTEND.bbgRvAv],
    ['Beitragsbemessungsgrenze Krankenversicherung', SV_GELTEND.bbgKv],
    ['Beitragsbemessungsgrenze Pflegeversicherung', SV_GELTEND.bbgPv],
    ['Versicherungspflichtgrenze (Jahresarbeitsentgeltgrenze)', SV_GELTEND.jaeg],
    ['Beitragssatz Rentenversicherung (Arbeitnehmer und Arbeitgeber zusammen)', SV_GELTEND.rvSatz],
    ['Beitragssatz Arbeitslosenversicherung (zusammen)', SV_GELTEND.avSatz],
    ['Allgemeiner Beitragssatz Krankenversicherung (zusammen)', SV_GELTEND.kvAllgemein],
    ['Durchschnittlicher Zusatzbeitrag Krankenversicherung (zusammen)', SV_GELTEND.kvZusatzDurchschnitt],
    ['Beitragssatz Pflegeversicherung (zusammen)', SV_GELTEND.pvSatz],
    ['Zuschlag Pflegeversicherung für Kinderlose (nur Arbeitnehmer)', SV_GELTEND.pvZuschlagKinderlose],
    ['Geringfügigkeitsgrenze (Minijob)', SV_GELTEND.geringfuegigkeitsgrenze],
    ['Obergrenze Übergangsbereich (Midijob)', SV_GELTEND.uebergangsbereichObergrenze],
    ['Gesetzlicher Mindestlohn', SV_GELTEND.mindestlohn],
];

/** Rechengrößen mit Wert und Quelle als Daten, für das MCP-Werkzeug `rechengroessen_abrufen`. */
export function rechengroessenListe() {
    return RECHENGROESSEN.map(([bezeichnung, p]) => ({
        bezeichnung,
        wert: wertText(p),
        rechtsstatus: p.rechtsstatus,
        rechtsstatusText: RECHTSSTATUS_LABEL[p.rechtsstatus],
        belastbarkeit: p.belastbarkeit,
        gueltigAb: p.gueltigAb,
        quelle: p.quelle.fundstelle ? `${p.quelle.titel}, ${p.quelle.fundstelle}` : p.quelle.titel,
        quelleUrl: p.quelle.url ?? null,
    }));
}

/** Kurzliste für Agenten; vollständig in docs/wissensspeicher/offene-punkte.md. */
const GRENZEN = [
    'Abgebildet ist der laufende Lohnsteuerabzug, nicht die Einkommensteuerveranlagung; Erstattungen oder Nachzahlungen aus der Steuererklärung sind nicht enthalten.',
    'Nicht abgebildet: betriebliche Altersvorsorge und Entgeltumwandlung, Bewertung von Dienstwagen (nur der Betrag laut Lohnzettel ist eingebbar), Ermittlung des Faktors im Faktorverfahren, Mehrfachbeschäftigung, Besteuerung der Rente.',
    UEBERGANG_LOHNSTEUER_HINWEIS,
    'Einmalzahlungen nur als Dezemberzahlung bei ganzjähriger Beschäftigung; bei Mini- und Midijobs nicht.',
    'Minijobs: Die übliche Pauschalsteuer des Arbeitgebers wird nicht über die Steuerklasse abgerechnet; das Ergebnis weist darauf hin.',
];

const BEISPIEL_STUFEN = [2000, 3000, 4000, 5000, 6000];

function parameterListe(): string {
    return Object.entries(NETTO_ABFRAGE_JSON_SCHEMA.properties)
        .map(([name, schema]) => {
            const standard = 'default' in schema ? ` Standard: \`${String(schema.default)}\`.` : '';
            // Die Rechtsstände nennt bereits die Beschreibung, samt Status.
            const werte = Array.isArray(schema.enum) && name !== 'rechtsstand'
                ? ` Werte: ${schema.enum.map((w) => `\`${w}\``).join(', ')}.`
                : '';
            return `- \`${name}\`: ${schema.description ?? ''}${standard}${werte}`;
        })
        .join('\n');
}

function beispieltabelle(): string {
    const kopf = `| Monatsbrutto | ${TABELLEN_STEUERKLASSEN.map((k) => `Netto StKl ${STEUERKLASSE_ROEMISCH[k]}`).join(' | ')} |`;
    const trenner = `|---:|${TABELLEN_STEUERKLASSEN.map(() => '---:').join('|')}|`;
    const zeilen = BEISPIEL_STUFEN.map((brutto) =>
        `| ${euro(brutto, 0)} | ${TABELLEN_STEUERKLASSEN.map((k) => euro(musterfall(brutto, k).netto.monat)).join(' | ')} |`
    );
    return [kopf, trenner, ...zeilen].join('\n');
}

export function llmsText(): string {
    const jahr = RECHTSSTAND_GELTEND.jahr;
    const muster = musterfall(BEISPIEL_STUFEN[0], 1);

    return `# ${SEITE.name}

> Brutto-Netto-Rechner für Deutschland, Rechtsstand ${jahr}. Lohnsteuer, Solidaritätszuschlag und Kirchensteuer folgen dem amtlichen Programmablaufplan ${PAP_META.jahr} (für ${jahr} vorläufig weiter gültig) des Bundesfinanzministeriums (Version ${PAP_META.version}, Stand ${PAP_META.stand}); der Rechenkern wird automatisch gegen die amtlichen Prüftabellen getestet. Kostenlos, ohne Anmeldung, ohne Tracking.

Betreiber: ${SEITE.betreiber.name}. Keine Steuerberatung. Die Zahlen beschreiben den laufenden Lohnsteuerabzug; die endgültige Steuer ergibt sich erst aus der Einkommensteuerveranlagung. Zukunftsszenarien sind als solche gekennzeichnet und kein geltendes Recht.

## Für Agenten: Netto berechnen

Ein einzelner GET-Aufruf genügt, zum Beispiel:

${BEISPIEL_URL}

Die Antwort ist JSON. Wichtige Felder:

- \`zusammenfassung\`: ein zitierfähiger Satz mit Ergebnis und allen getroffenen Annahmen
- \`netto.monat\`, \`netto.jahr\`, \`brutto.monat\`, \`brutto.jahr\` in Euro
- \`ergebnis\`: Lohnsteuer, Solidaritätszuschlag, Kirchensteuer, alle Sozialabgaben, Arbeitgeberanteile, Abgaben- und Grenzabgabenquote (Jahreswerte)
- \`rechtsstand.geltendesRecht\`: \`false\` bei jedem Szenario
- \`hinweise\`, \`nichtModelliert\`: Grenzen der konkreten Berechnung

Parameter (nur \`bruttoJahr\` oder \`bruttoMonat\` ist Pflicht):

${parameterListe()}

${ZAHLENFORMAT_HINWEIS}

- [OpenAPI-Beschreibung](${absolut('/openapi.json')}): für Function Calling und Tool Use, enthält auch POST /api/calculate mit Teilzeitanalyse und Gehaltskurve
- MCP-Server (Streamable HTTP, ohne Anmeldung): ${absolut('/mcp')} mit den Werkzeugen \`brutto_netto_berechnen\` und \`rechengroessen_abrufen\`, als Connector in Claude oder ChatGPT eintragbar
- Im Browser: WebMCP-Werkzeug \`brutto_netto_berechnen\` auf jeder Seite; es rechnet lokal, ohne Datenübertragung

Bei GET stehen die Angaben in der URL und können in Zugriffsprotokollen erscheinen. Wer das vermeiden will, nutzt POST /api/calculate.

## Beispielwerte ${jahr}

Netto im Monat nach geltendem Recht. Annahmen: ${muster.annahmen}. Steuerklasse IV entspricht bei diesen Annahmen Steuerklasse I.

${beispieltabelle()}

Vollständige Tabelle mit allen Stufen und Abzügen: [Brutto-Netto-Tabelle ${jahr}](${absolut('/brutto-netto-tabelle')})

## Rechengrößen ${jahr}

${RECHENGROESSEN.map(([text, p]) => `- ${text}: ${wertText(p)} – ${RECHTSSTATUS_LABEL[p.rechtsstatus]}; Quelle: ${quelleText(p)}`).join('\n')}

## Rechtsstände und Szenarien

Über den Parameter \`rechtsstand\` wählbar. Alles außer dem geltenden Recht ist ausdrücklich ein Szenario.

${RECHTSSTAENDE.map((r) => `- \`${r.id}\` – ${r.bezeichnung} (${RECHTSSTATUS_LABEL[r.rechtsstatus]}): ${r.beschreibung}`).join('\n')}

## Grenzen

${GRENZEN.map((g) => `- ${g}`).join('\n')}

## Seiten

${indexierbareSeiten().filter((s) => s.inLlms !== false).map((s) => `- [${s.titel}](${absolut(s.pfad)}): ${s.llms ?? s.beschreibung}`).join('\n')}
- Einzelne Gehaltsstufen: \`${absolut(STUFEN_PFAD)}/<stufe>\` mit Antwortsatz, Steuerklassen I bis VI, Abzügen und Grenzbelastung, z. B. [3.500 € brutto im Monat](${absolut(`${STUFEN_PFAD}/3500-euro`)}) oder [50.000 € brutto im Jahr](${absolut(`${STUFEN_PFAD}/50000-euro-jahr`)}); Stufen stehen in der [Sitemap](${absolut('/sitemap.xml')})
- [Quellcode](${SEITE.quellcode}): Rechenkern, Tests gegen die amtlichen Prüftabellen, Quellenregister

## Herkunft und Prüfung

${herkunftAbsatz()}

## Nutzung

Suchmaschinen, KI-Systeme und Agenten dürfen die Inhalte abrufen, auswerten und mit Quellenangabe (${SEITE.url}) zitieren. Ein Nutzungsvorbehalt für Text und Data Mining wird nicht erklärt. Kontakt: ${SEITE.kontakt}
`;
}
