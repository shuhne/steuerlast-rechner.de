# Sichtbarkeit messen, ohne zu tracken

Die Seite verspricht: keine Analytics, keine Tracker, keine Cookies. Dieses
Versprechen bleibt. Gemessen wird deshalb nur **von außen** (befragte KI-Dienste,
Suchmaschinen-Konsolen) und aus den **Serverprotokollen**, die Firebase App
Hosting ohnehin führt. Auf der Seite selbst läuft dafür kein Code.

Alle Werkzeuge liegen in `tools/geo/`, brauchen nur Node (ohne `npm install`)
und haben `--help`.

| Werkzeug | Wofür | Kostet |
|---|---|---|
| `indexnow.mjs` | Neue/geänderte URLs aktiv an Bing, Yandex u. a. melden | nichts |
| `bot-zugriffe.mjs` | Welche KI- und Such-Crawler kommen, auf welche Pfade, an welchem Tag | nichts |
| `zitat-check.mjs` | Fragt KI-Dienste mit Websuche typische Fragen und prüft, ob wir zitiert werden | API-Gebühren |

## IndexNow

Schlüsseldatei: `public/7db4a9a4973f1273404c8fbe3d50502e.txt`. Der Schlüssel ist
laut Protokoll öffentlich. Nach dem Deploy muss
`https://steuerlast-rechner.de/7db4a9a4973f1273404c8fbe3d50502e.txt` den
Schlüssel zurückgeben, sonst lehnt IndexNow mit 403 ab.

```bash
node tools/geo/indexnow.mjs                 # Dry-Run: listet die URLs aus der Live-Sitemap
node tools/geo/indexnow.mjs --urls liste.txt   # eigene Liste statt Sitemap
node tools/geo/indexnow.mjs --senden        # sendet wirklich
```

Google unterstützt IndexNow nicht; dafür gilt die Search Console (unten).
Senden nur **nach dem Deploy** (die Sitemap wird live gelesen) und nur, wenn sich
Inhalte geändert haben.

## Crawler-Zugriffe

Export der Anfrageprotokolle (App Hosting läuft auf Cloud Run; Dienstname und
Projekt prüfen: Projekt `steuerlast-rechner`, Backend `steuerlastrechner`):

```bash
gcloud logging read \
  'resource.type="cloud_run_revision" AND resource.labels.service_name="steuerlastrechner" AND httpRequest.requestUrl:*' \
  --project=steuerlast-rechner --freshness=30d --limit=100000 --format=json > logs.json
node tools/geo/bot-zugriffe.mjs logs.json          # Tabelle
node tools/geo/bot-zugriffe.mjs logs.json --json   # maschinenlesbar
node tools/geo/bot-zugriffe.mjs logs.json --nur-ok # nur Status 2xx
```

Ohne gcloud: Cloud Console > Logging > Logs Explorer, dieselbe Abfrage
eintragen, Zeitraum wählen, "Aktionen" > "Logs herunterladen" > JSON. Falls die
Abfrage nichts findet, im Logs Explorer unter "Ressource" den tatsächlichen
`service_name` des Backends nachsehen. `logs.json` nicht committen; die Datei
enthält IP-Adressen (das Skript liest und gibt sie nicht aus). Beispiel:
`tools/geo/__beispiel__/logs.json`.

Lesehilfe: "KI-Nutzerabruf" (ChatGPT-User, Claude-User, Perplexity-User) heißt,
dass jemand in einem Chat gerade nach unserer Seite gefragt hat; das ist das
stärkste Signal. "KI-Suche" (OAI-SearchBot, Claude-SearchBot, PerplexityBot)
baut den Suchindex der Antwortdienste auf. "KI-Training" wirkt erst langfristig.
Der User-Agent ist fälschbar; es ist ein Indikator, kein Beweis.

## Zitat-Check

```bash
export ANTHROPIC_API_KEY=...   # und/oder OPENAI_API_KEY, PERPLEXITY_API_KEY, GEMINI_API_KEY
node tools/geo/zitat-check.mjs --max 3          # erst klein testen
node tools/geo/zitat-check.mjs                  # alle Fragen aus fragen.json
node tools/geo/zitat-check.mjs --selbsttest     # Auswertung ohne API-Aufruf prüfen
```

Ergebnis: `geo-messungen/zitate-<Zeitstempel>.json` und `.csv` (ignoriert von
Git). Je Frage und Anbieter: zitiert (steuerlast-rechner.de unter den Quellen),
im Text genannt, eigene URLs, andere zitierte Domains. Keys stehen nur in der
Umgebung, nie in Dateien. Modelle lassen sich über `GEO_MODELL_*` ändern; die
API-Formen und Tool-Namen (Anthropic `web_search_20250305`, OpenAI Responses
`web_search`, Perplexity `sonar`, Gemini `google_search`) bei Fehlern gegen die
aktuelle Anbieterdokumentation prüfen. Bei Anthropic zählen auch gefundene,
nicht zitierte Suchtreffer als Quelle. KI-Antworten schwanken; einzelne Läufe
sind Stichproben, aussagekräftig ist der Verlauf über Monate. `fragen.json`
bei Jahreswechsel auf das neue Jahr anpassen.

## Rhythmus

- **Monatlich:** Crawler-Export und Auswertung; Zitat-Check; Search Console und
  Bing Webmaster Tools auf Indexierungsfehler ansehen.
- **Nach jedem Deploy mit neuen Inhalten:** `indexnow.mjs --senden`.
- **1.–3. Januar:** nach dem Jahreswechsel-Deploy (siehe
  [runbook-jahreswechsel.md](runbook-jahreswechsel.md)) IndexNow senden,
  `fragen.json` auf das neue Jahr setzen, Zitat-Check als Ausgangswert.

## Checkliste Google Search Console und Bing Webmaster Tools

Bestätigung per **DNS-TXT**, damit kein Code und keine Meta-Tags in die Seite
müssen (Domain-Anbieter: TXT-Eintrag beim Registrar setzen).

1. Search Console: Property-Typ "Domain" `steuerlast-rechner.de`, den
   angezeigten TXT-Wert als TXT-Eintrag am Stamm der Domain setzen, "Bestätigen".
2. Search Console > Sitemaps: `https://steuerlast-rechner.de/sitemap.xml` einreichen.
3. Search Console > URL-Prüfung: Startseite und `/brutto-netto-tabelle`
   prüfen, Indexierung beantragen.
4. Bing Webmaster Tools: Anmelden, "Import from Google Search Console"
   wählen (übernimmt Property und Sitemap). Alternativ manuell hinzufügen und
   per DNS-TXT (CNAME bzw. TXT, wie von Bing angezeigt) bestätigen.
5. Bing: Sitemap prüfen, unter "IndexNow" sehen, dass die Schlüsseldatei
   erkannt wird.
6. Beide Konsolen ziehen keine Daten von den Besuchern der Seite; es ist
   keine Änderung an der Datenschutzerklärung nötig, solange nur Sitemap und
   Verifizierung genutzt werden. Keine Analytics-Verknüpfung aktivieren.
