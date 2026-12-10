#!/usr/bin/env node
// IndexNow: meldet URLs aktiv an Bing, Yandex u. a. (Protokoll: indexnow.org).
// Kein Tracking: es werden nur öffentliche URLs der eigenen Seite gesendet.
// Standard ist --dry-run; echtes Senden nur mit --senden.
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const HOST = 'steuerlast-rechner.de';
const ENDPUNKT = 'https://api.indexnow.org/indexnow';

const HILFE = `Nutzung: node tools/geo/indexnow.mjs [Optionen]

  --sitemap <url>   Sitemap lesen (Standard: https://${HOST}/sitemap.xml)
  --urls <datei>    stattdessen lokale Liste (eine URL je Zeile, # = Kommentar)
  --senden          wirklich an ${ENDPUNKT} senden (Standard: --dry-run)
  --dry-run         nur auflisten, nichts senden (Standard)
  --help            diese Hilfe

Schlüssel: public/<schluessel>.txt (Inhalt = Dateiname ohne .txt). Den Schlüssel
einmal erzeugen mit: node tools/geo/indexnow.mjs --schluessel-erzeugen
Er ist laut Protokoll öffentlich und darf im Repo stehen.
Nach dem Deploy muss https://${HOST}/<schluessel>.txt erreichbar sein.`;

function argumente(argv) {
  const a = { senden: false, sitemap: `https://${HOST}/sitemap.xml`, urls: null, erzeugen: false, hilfe: false };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t === '--senden') a.senden = true;
    else if (t === '--dry-run') a.senden = false;
    else if (t === '--sitemap') a.sitemap = argv[++i];
    else if (t === '--urls') a.urls = argv[++i];
    else if (t === '--schluessel-erzeugen') a.erzeugen = true;
    else if (t === '--help' || t === '-h') a.hilfe = true;
    else throw new Error(`Unbekannte Option: ${t}`);
  }
  return a;
}

export function urlsAusSitemap(xml) {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
}

export function urlsAusListe(text) {
  return text.split('\n').map((z) => z.trim()).filter((z) => z && !z.startsWith('#'));
}

async function findeSchluessel() {
  const dateien = await readdir(path.join(WURZEL, 'public'));
  for (const d of dateien) {
    const m = d.match(/^([0-9a-f]{32})\.txt$/);
    if (!m) continue;
    const inhalt = (await readFile(path.join(WURZEL, 'public', d), 'utf8')).trim();
    if (inhalt === m[1]) return m[1];
  }
  return null;
}

async function main() {
  const a = argumente(process.argv.slice(2));
  if (a.hilfe) return console.log(HILFE);

  if (a.erzeugen) {
    const { randomBytes } = await import('node:crypto');
    const { writeFile } = await import('node:fs/promises');
    if (await findeSchluessel()) return console.log('Schlüssel existiert bereits, nichts getan.');
    const k = randomBytes(16).toString('hex');
    await writeFile(path.join(WURZEL, 'public', `${k}.txt`), `${k}\n`);
    return console.log(`Angelegt: public/${k}.txt`);
  }

  let urls;
  if (a.urls) urls = urlsAusListe(await readFile(a.urls, 'utf8'));
  else {
    const r = await fetch(a.sitemap);
    if (!r.ok) throw new Error(`Sitemap nicht lesbar: HTTP ${r.status}`);
    urls = urlsAusSitemap(await r.text());
  }
  const fremd = urls.filter((u) => new URL(u).hostname !== HOST);
  if (fremd.length) throw new Error(`URLs fremder Hosts (IndexNow verlangt denselben Host): ${fremd.join(', ')}`);
  if (!urls.length) throw new Error('Keine URLs gefunden.');

  const schluessel = await findeSchluessel();
  if (!schluessel) throw new Error('Kein Schlüssel in public/. Erst --schluessel-erzeugen ausführen.');

  console.log(`${urls.length} URLs, Schlüssel ${schluessel}:`);
  urls.forEach((u) => console.log(`  ${u}`));

  if (!a.senden) return console.log('\nDry-Run: nichts gesendet. Echt senden mit --senden.');

  const r = await fetch(ENDPUNKT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: HOST,
      key: schluessel,
      keyLocation: `https://${HOST}/${schluessel}.txt`,
      urlList: urls,
    }),
  });
  // 200/202 = angenommen; 403 = Schlüsseldatei nicht erreichbar; 422 = URLs/Host passen nicht; 429 = zu viele Anfragen
  console.log(`\nAntwort: HTTP ${r.status}`);
  if (r.status !== 200 && r.status !== 202) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(`Fehler: ${e.message}`); process.exit(1); });
}
