# Architektur

## Überblick

Next.js App Router, TypeScript, Tailwind, Recharts. Die gesamte Rechenlogik
liegt in `lib/` und ist frei von Framework-Abhängigkeiten.

```
app/
  page.tsx              Einstieg, verdrahtet Zustand und Panels
  api/calculate/        öffentliche Schnittstelle für Dritte (POST, vollständige Eingabe)
  api/brutto-netto/     Schnittstelle für Agenten (GET, Standardwerte)
  brutto-netto-tabelle/ serverseitig gerechnete Werte für typische Gehälter
  llms.txt/, openapi.json/  Beschreibungen für Sprachmodelle und Werkzeugaufrufe
  faq/, impressum/

components/
  rechner/
    useRechner.ts       Zustand und Berechnung, vollständig im Browser
    EingabePanel.tsx    Eingaben, Rechtsstandswahl
    ErgebnisPanel.tsx   Netto, Abzüge, Arbeitgeberkosten, Methodenkasten
    Analysen.tsx        Teilzeit, Grenzbelastung, Einordnung, Kaufkraft, Paare
    Zeitreise1958.tsx   historischer Vergleich
    Donut.tsx           Ringdiagramm, von Hand gezeichnet
    InfoTooltip.tsx     Erklärungen auf Abruf
    useStickyWennPasst.ts  Sticky nur, wenn das Panel ins Fenster passt
  CalculatorLayout.tsx  Rahmen

lib/
  tax/                  siehe lib/tax/AGENTS.md
  statistik/            siehe lib/statistik/AGENTS.md
  schnittstelle/        Agentenabfrage, OpenAPI, llms.txt - dünne Schicht über berechne()
  seite.ts              Domain, Name, Betreiber an einer Stelle

tools/lohnsteuer/       Generator und amtliche XML

docs/wissensspeicher/   fachliche Dokumentation
```

## Die Berechnung läuft im Browser

`useRechner` ruft `berechne` direkt auf. Es gibt keinen Netzwerkaufruf.

Das ist keine Optimierung, sondern eine Korrektur: Die Seite versprach an vier
Stellen „Berechnung im Browser" und „keine Eingaben an unsere Server", schickte
aber bei jeder Eingabeänderung drei POST-Requests mit Gehalt, Steuerklasse,
Bundesland, Alter und Kinderzahl an den Server.

Nebeneffekt: Das früher nötige Debounce von einer Sekunde entfällt.

`/api/calculate` bleibt als dokumentierte Schnittstelle für Dritte bestehen und
wird von der Oberfläche nicht mehr genutzt.

## Rechtsstand statt Modus

Früher gab es drei Modi: „Historisch", „Aktuell", „Zukunft". Das waren keine
gleichrangigen Alternativen — „Zukunft" war eine Parametervariation derselben
Berechnung, „Historisch" ein inhaltlich anderes Produkt.

Der gemeinsame Umschalter erzeugte Nebenwirkungen: geteilte Eingabefelder, die
je nach Modus wirkten oder nicht, konkurrierende Vergleichslogik und ein
Berechnen-Knopf mit drei Beschriftungen.

Jetzt:

- **Rechtsstand** ist eine Eigenschaft der Berechnung, wählbar über ein
  Auswahlfeld. Alle Eingaben wirken in jedem Rechtsstand.
- **Zeitreise 1958** ist eine eigene Ansicht mit vollständigem Methodenteil.
- **Analysen** sind eigenständige Karten unterhalb des Ergebnisses.

## Datenfluss

```
Eingaben (useRechner)
  └─> berechne()                        lib/tax/rechner.ts
        ├─> berechneSozialabgaben()     lib/tax/sozialabgaben.ts
        │     └─> SV_2026               lib/tax/parameter/
        └─> berechneLohnsteuer()        lib/tax/lohnsteuer.ts
              └─> Lohnsteuer2026        lib/tax/generated/  (amtlicher PAP)
```

Die Grenzabgabenquote wird numerisch bestimmt: dieselbe Rechnung mit
1.200 € mehr Jahresbrutto, Differenz der Abgaben geteilt durch die Differenz
des Bruttos. Dadurch enthält sie automatisch Sozialabgaben,
Solidaritätszuschlag und Kirchensteuer und bildet die Sprünge an den
Beitragsbemessungsgrenzen korrekt ab.

Die frühere Kennzahl war der Grenz-Einkommensteuersatz auf ein vereinfachtes zu
versteuerndes Einkommen nach Grundtabelle — ohne Sozialabgaben, ohne
Splittingberücksichtigung. Bei 60.000 € Brutto wies sie 34 % aus, während die
tatsächliche Grenzbelastung bei rund 50 % lag.

## Rechnen mit Geld

Zwei Verfahren, absichtlich getrennt.

**Im Rechenkern:** `big.js` mit einer eigenen Instanz (`PapBig`, `DP = 40`).
Der Programmablaufplan rundet ausschließlich explizit an definierten Stellen;
jede vorzeitige Rundung verfälscht das Ergebnis. Die globale
`Big`-Konfiguration anderer Module bleibt unberührt.

**Außerhalb:** `euroRunden` aus `lib/tax/runden.ts`. Das naheliegende
`Math.round(v * 100) / 100` ist für Geldbeträge unbrauchbar, weil viele
Zwischenergebnisse binär nicht exakt darstellbar sind:

```
5812.50 * 0.018                      = 104.62499999999999
Math.round(104.6249... * 100) / 100  = 104.62   // falsch
euroRunden(104.62499999999999)       = 104.63   // richtig
```

`euroRunden` normalisiert vor dem Runden auf zehn Nachkommastellen. Das
entfernt den Darstellungsfehler, ohne fachlich relevante Stellen zu verlieren —
Beitragssätze haben höchstens sechs.

## Tests

| Datei | Prüft |
|---|---|
| `lib/tax/__tests__/pruftabelle.test.ts` | 516 Werte gegen die amtlichen Prüftabellen, Toleranz 0 € |
| `lib/tax/__tests__/rechner.test.ts` | Sozialabgaben, Übergangsbereich, PKV, Szenarien |
| `lib/tax/__tests__/jahr1958.test.ts` | historischer Tarif, Splitting, Datenherkunft |
| `lib/statistik/__tests__/statistik.test.ts` | Verteilung und Kaufkraftreihe |
| `lib/schnittstelle/__tests__/schnittstelle.test.ts` | Agentenabfrage rechnet wie die Oberfläche, Zahlenformat, OpenAPI und llms.txt |
| `components/__tests__/WebMcpWerkzeug.test.ts` | Anmeldung des WebMCP-Werkzeugs |

Mehrere Tests sind ausdrücklich als Regressionstests gegen konkrete frühere
Fehler formuliert und im Code als solche kommentiert.

`vitest.config.ts` schließt `.claude/worktrees` und `.firebase` aus — von dort
liefen sonst veraltete Testkopien mit.

## UI-Korrekturen vom 22.09.2026

`RechnerProvider` im Root-Layout hält den fachlichen Zustand aus `useRechner.ts`
über interne Navigation hinweg. Er nutzt ausschließlich React-Arbeitsspeicher.
Panels erhalten weiterhin die berechneten Hook-Props. Der aktive Analyse-Tab ist
lokaler Darstellungszustand; die Seite besitzt weiterhin nur eine vertikale Scrollleiste.

`hatKinder` ist unabhängig von `kinderFuerPflege` und `kinderfreibetraege`.
Bei älteren API-Aufrufen ohne `hatKinder` wird wie bisher aus einer positiven
Pflege-Kinderzahl auf Elterneigenschaft geschlossen. Neue Aufrufe sollten den
Elternstatus ausdrücklich senden. `eigenerZusatzbeitrag: true` überschreibt die
KV-Annahme eines Szenarios in Sozialversicherung, PAP und Zuschussberechnung.

`sonstigeBezuege` hat für die Sozialversicherung den dokumentierten Modellumfang
Dezember/ganzjährige reguläre Beschäftigung. `bonusModellUnterstuetzt` sichert
API, Hauptrechnung und Varianten ab. Die beitragspflichtige Jahresbasis ist
je Zweig `min(laufendes Jahresbrutto + Dezemberbonus, BBG)`. Der generierte PAP
und die amtlichen Prüfwerte bleiben unverändert.

## Suchmaschinen und KI-Agenten (Oktober 2026)

Für Suchmaschinen, KI-Crawler und Agenten war keine neue Architektur nötig. Der
Rechenkern in `lib/tax` ist frameworkfrei und läuft im Browser wie auf dem
Server. Agenten bekommen deshalb nur zusätzliche, dünne Zugänge zu derselben
Funktion `berechne()`:

| Zugang | Für wen | Rechnet wo |
|---|---|---|
| `/brutto-netto-tabelle` | Suchmaschinen, KI-Crawler ohne JavaScript | beim Build |
| `/llms.txt` | Sprachmodelle: Zweck, Aufruf, Rechengrößen mit Quellen | beim Build |
| `GET /api/brutto-netto` | Agenten, die nur URLs abrufen können | Server |
| `/openapi.json` | Function Calling, Tool Use, Actions | beim Build |
| WebMCP `brutto_netto_berechnen` | Agenten im Browser | Browser |
| `/mcp` (MCP, Streamable HTTP) | Claude, ChatGPT & Co. als Connector | Server |
| `POST /api/calculate` | Integrationen mit vollständiger Eingabe | Server |

Alle Zahlen dieser Zugänge stammen aus `berechne()` bzw. aus `parameter/` und
sind damit durch den Prüftabellen-Test gedeckt. OpenAPI-Beschreibung und
WebMCP-Eingabeschema werden aus demselben Zod-Schema erzeugt, mit dem die
Route prüft (`lib/schnittstelle/nettoabfrage.ts`).

**Warum die Startseite nicht reicht:** Sie rechnet erst nach einer Eingabe.
Crawler, die kein JavaScript ausführen, sahen dort bis Oktober 2026 keine
einzige konkrete Zahl und als H1 nur den Domainnamen.

**Datenschutz bleibt getrennt:** Die Oberfläche ruft keine dieser Routen auf.
Das WebMCP-Werkzeug rechnet lokal. Nur wer die API selbst aufruft, schickt
Angaben an den Server; bei GET stehen sie in der URL und damit in
Zugriffsprotokollen. Darauf weisen `llms.txt` und die OpenAPI-Beschreibung hin.

**MCP-Server (`app/mcp/route.ts`, `lib/schnittstelle/mcp.ts`).** Offizielles SDK
`@modelcontextprotocol/sdk`, Streamable HTTP über den Web-Standard-Transport,
zustandslos (frischer Server je Anfrage, keine Sitzungen, JSON statt SSE), ohne
Anmeldung. Werkzeuge: `brutto_netto_berechnen` (Eingabeschema = `NettoAbfrageSchema.shape`,
Ergebnis wie `GET /api/brutto-netto`) und `rechengroessen_abrufen` (aus `llms.ts`).
GET/DELETE antworten 405. Die Ratenbremse der Middleware gilt auch hier;
Eingaben werden nicht protokolliert. `server.json` beschreibt den Server für die
offizielle MCP Registry (Namensraum `de.steuerlast-rechner`, Eintrag erfordert
DNS- oder HTTP-Nachweis der Domain und ist noch nicht erfolgt).

**Seitenregister und GEO-Grundlage (Dezember 2026).** `lib/seiten.ts` ist die einzige
Stelle, an der Seiten stehen: Pfad, Titel, Beschreibung, Brotkrumen-Elternteil, `stand`
(letzte inhaltliche Änderung, von Hand nachzuziehen), Sitemap-Priorität, `indexierbar`.
Sitemap, der Abschnitt „Seiten“ in llms.txt, Metadaten (`metadatenFuer(pfad)`, inkl.
og:url und Canonical) und JSON-LD lesen daraus. Generierte Seiten hängen sich über
`GENERIERTE_SEITEN` an. `lastModified` und `dateModified` = `letzteAenderung(pfad)`,
das spätere aus Seiten-`stand` und Rechtsstand-Datum (PAP-Stand bzw. jüngstes
`quelle.stand` der geltenden Parameter, `lib/herkunft.ts`) - nie das Build-Datum.
`components/Herkunft.tsx` (im Root-Layout, auf jeder Seite) nennt PAP-Version und
-Stand, die Zahl der Prüftabellenwerte (beim Build aus der Fixture gezählt, wie
`pruftabelle.test.ts` sie prüft: Zeilen x 6 Steuerklassen x 2 Varianten), die
Rechengrößen-Quelle und den Stand; derselbe Absatz steht in llms.txt. JSON-LD erzeugt
`lib/strukturierte-daten.ts` je Seite als ein Graph: WebSite, Betreiber als `Person`
(natürliche Person laut Impressum, keine Organisation), WebApplication (genau einmal),
WebPage, BreadcrumbList auf Unterseiten, FAQPage auf /faq, Dataset auf der Tabelle.
Das Dataset setzt `license` auf die Nutzungserklärung im Impressum (`/impressum#nutzung`:
Tabellen mit Quellenangabe und Link zitierbar) - bewusst keine SPDX-/Creative-Commons-
Lizenz, die niemand erklärt hat; die Search Console meldet sonst „Feld license fehlt“.
`usageInfo` zeigt zusätzlich auf den Abschnitt „Nutzung“ von llms.txt. Die Startseite ist ein
Server-Rahmen (`app/page.tsx`) um den Client-Inhalt `components/rechner/Startseite.tsx`.

**Mehrdeutige Zahlen werden abgelehnt.** `bruttoJahr=60.000` wurde in der
ersten Fassung als 60 Euro gelesen und lieferte ein plausibel aussehendes
Minijob-Ergebnis. Drei Ziffern nach Punkt oder Komma gelten jetzt als
Tausendertrennung und werden mit Hinweis abgewiesen.

**Grenzen:** Die Ratenbremse in `middleware.ts` wirkt nur je Instanz.
GET-Antworten sind eine Stunde cachebar; Treffer aus dem CDN erreichen den
Server nicht. Bei spürbarem Agentenverkehr gehört die Begrenzung in das CDN.
WebMCP ist im Oktober 2026 noch experimentell (Chrome Origin Trial); ohne die
Schnittstelle passiert nichts und das Rechenmodul wird gar nicht erst geladen.
