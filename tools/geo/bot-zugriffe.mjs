#!/usr/bin/env node
// Wertet Crawler-Zugriffe (KI und Suche) aus einem Cloud-Logging-Export aus.
// Es werden nur User-Agent, Pfad, Status und Zeitstempel gelesen; IP-Adressen
// werden weder gelesen noch ausgegeben.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Reihenfolge zählt: spezifischere Muster zuerst (Perplexity-User vor PerplexityBot nicht nötig, aber
// "Googlebot" soll "Google-Extended" nicht verschlucken; Google-Extended ist nur ein robots-Token
// und erscheint im Log selten als UA).
export const BOTS = [
  ['GPTBot', /GPTBot/i, 'KI-Training'],
  ['OAI-SearchBot', /OAI-SearchBot/i, 'KI-Suche'],
  ['ChatGPT-User', /ChatGPT-User/i, 'KI-Nutzerabruf'],
  ['ClaudeBot', /ClaudeBot/i, 'KI-Training'],
  ['Claude-SearchBot', /Claude-SearchBot/i, 'KI-Suche'],
  ['Claude-User', /Claude-User/i, 'KI-Nutzerabruf'],
  ['PerplexityBot', /PerplexityBot/i, 'KI-Suche'],
  ['Perplexity-User', /Perplexity-User/i, 'KI-Nutzerabruf'],
  ['Google-Extended', /Google-Extended/i, 'KI-Training'],
  ['Googlebot', /Googlebot|Google-InspectionTool|GoogleOther/i, 'Suche'],
  ['Bingbot', /bingbot/i, 'Suche'],
  ['Applebot-Extended', /Applebot-Extended/i, 'KI-Training'],
  ['Applebot', /Applebot/i, 'Suche'],
  ['CCBot', /CCBot/i, 'KI-Training'],
  ['Meta-ExternalAgent', /meta-externalagent|meta-externalfetcher/i, 'KI-Training'],
  ['Bytespider', /Bytespider/i, 'KI-Training'],
  ['DuckDuckBot', /DuckDuckBot/i, 'Suche'],
  ['YandexBot', /YandexBot/i, 'Suche'],
  ['Amazonbot', /Amazonbot/i, 'KI-Training'],
  ['MistralAI-User', /MistralAI-User/i, 'KI-Nutzerabruf'],
];

const HILFE = `Nutzung: node tools/geo/bot-zugriffe.mjs <export.json> [Optionen]

  <export.json>   Cloud-Logging-Export (JSON-Array oder eine JSON-Zeile je Eintrag)
  --json          Ausgabe als JSON statt Tabelle
  --nur-ok        nur Antworten mit Status 2xx zählen
  --help          diese Hilfe

Export holen (Details: docs/wissensspeicher/geo-messung.md):
  gcloud logging read \\
    'resource.type="cloud_run_revision" AND resource.labels.service_name="steuerlastrechner" AND httpRequest.requestUrl:*' \\
    --project=steuerlast-rechner --freshness=30d --format=json > logs.json
oder Cloud Console > Logs Explorer > Abfrage > Aktionen > "Logs herunterladen" (JSON).`;

export function botErkennen(userAgent) {
  if (!userAgent) return null;
  for (const [name, re, art] of BOTS) if (re.test(userAgent)) return { name, art };
  return null;
}

export function eintraegeLesen(text) {
  const t = text.trim();
  if (!t) return [];
  if (t.startsWith('[')) return JSON.parse(t);
  return t.split('\n').filter((z) => z.trim()).map((z) => JSON.parse(z));
}

export function auswerten(eintraege, { nurOk = false } = {}) {
  const je = { bot: {}, pfad: {}, tag: {}, botPfad: {} };
  let gesamt = 0, bots = 0;
  const zaehle = (o, k) => { o[k] = (o[k] ?? 0) + 1; };
  for (const e of eintraege) {
    const h = e.httpRequest;
    if (!h) continue;
    gesamt++;
    const bot = botErkennen(h.userAgent);
    if (!bot) continue;
    const status = Number(h.status);
    if (nurOk && !(status >= 200 && status < 300)) continue;
    let pfad = '?';
    try { pfad = new URL(h.requestUrl).pathname; } catch { /* relative oder fehlende URL */ }
    const tag = String(e.timestamp ?? e.receiveTimestamp ?? '').slice(0, 10) || '?';
    bots++;
    zaehle(je.bot, bot.name);
    zaehle(je.pfad, pfad);
    zaehle(je.tag, tag);
    zaehle(je.botPfad, `${bot.name} ${pfad}`);
  }
  return { gesamtAnfragen: gesamt, botAnfragen: bots, ...je };
}

const sortiert = (o) => Object.entries(o).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

function tabelle(titel, o, grenze = 25) {
  console.log(`\n${titel}`);
  const zeilen = sortiert(o).slice(0, grenze);
  if (!zeilen.length) return console.log('  (keine)');
  for (const [k, n] of zeilen) console.log(`  ${String(n).padStart(6)}  ${k}`);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) return console.log(HILFE);
  const datei = args.find((x) => !x.startsWith('--'));
  if (!datei) { console.error('Fehler: Exportdatei fehlt.\n\n' + HILFE); process.exit(1); }
  const erg = auswerten(eintraegeLesen(await readFile(datei, 'utf8')), { nurOk: args.includes('--nur-ok') });
  if (args.includes('--json')) return console.log(JSON.stringify(erg, null, 2));
  console.log(`Anfragen gesamt: ${erg.gesamtAnfragen}, davon Crawler: ${erg.botAnfragen}`);
  tabelle('Je Bot', erg.bot);
  tabelle('Je Pfad', erg.pfad);
  console.log('\nJe Tag');
  for (const [k, n] of Object.entries(erg.tag).sort()) console.log(`  ${k}  ${n}`);
  tabelle('Bot und Pfad (Top 25)', erg.botPfad);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(`Fehler: ${e.message}`); process.exit(1); });
}
