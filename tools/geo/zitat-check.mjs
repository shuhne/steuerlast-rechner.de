#!/usr/bin/env node
// Fragt typische Nutzerfragen bei KI-Anbietern mit Websuche ab und wertet aus,
// ob steuerlast-rechner.de zitiert wird. Nur Anbieter mit gesetztem API-Key.
// Keys kommen ausschließlich aus Umgebungsvariablen, nie aus Dateien.
// ACHTUNG: echte Läufe kosten Geld (Suche + Tokens je Frage und Anbieter).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const WURZEL = path.resolve(HIER, '../..');
const EIGENE_DOMAIN = 'steuerlast-rechner.de';

const HILFE = `Nutzung: node tools/geo/zitat-check.mjs [Optionen]

  --anbieter <liste>  kommagetrennt aus: anthropic,openai,perplexity,gemini (Standard: alle mit Key)
  --fragen <datei>    Fragenliste (Standard: tools/geo/fragen.json)
  --max <n>           nur die ersten n Fragen (zum Kostensparen)
  --ausgabe <ordner>  Standard: geo-messungen/ (in .gitignore)
  --selbsttest        Auswertung gegen fixierte Beispielantworten prüfen, keine API-Aufrufe
  --help              diese Hilfe

Umgebungsvariablen (nur lesend): ANTHROPIC_API_KEY, OPENAI_API_KEY, PERPLEXITY_API_KEY,
GEMINI_API_KEY (oder GOOGLE_API_KEY). Optional Modelle überschreiben:
GEO_MODELL_ANTHROPIC (Standard claude-sonnet-5-5), GEO_MODELL_OPENAI, GEO_MODELL_PERPLEXITY,
GEO_MODELL_GEMINI. Ohne Key: Hinweis und Exit-Code 0.`;

// ---------- Auswertung (rein, getestet) ----------

export function domainVon(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return null;
  }
}

const istEigene = (d) => d === EIGENE_DOMAIN || d?.endsWith('.' + EIGENE_DOMAIN);

/** quellen: [{url,title}], text: Antworttext. Liefert die Kennzahlen je Frage. */
export function bewerte(quellen, text = '') {
  const gesehen = new Map();
  for (const q of quellen) {
    if (!q?.url) continue;
    const d = domainVon(q.url) ?? (q.title || null); // Gemini liefert die Domain teils nur als Titel
    if (!d) continue;
    if (!gesehen.has(q.url)) gesehen.set(q.url, { url: q.url, domain: d, title: q.title ?? '' });
  }
  const liste = [...gesehen.values()];
  const domains = [...new Set(liste.map((q) => q.domain))];
  const alsQuelle = domains.some((d) => istEigene(d));
  const imText = /steuerlast-rechner\.de/i.test(text);
  return {
    zitiert: alsQuelle,
    imTextGenannt: imText,
    eigeneUrls: liste.filter((q) => istEigene(q.domain)).map((q) => q.url),
    andereDomains: domains.filter((d) => !istEigene(d)),
    quellenAnzahl: liste.length,
  };
}

// ---------- Anbieter: Anfrage und Antwort-Parser ----------

export const ANBIETER = {
  anthropic: {
    key: () => process.env.ANTHROPIC_API_KEY,
    modell: () => process.env.GEO_MODELL_ANTHROPIC || 'claude-sonnet-5-5',
    anfrage: (frage, key, modell) => ({
      url: 'https://api.anthropic.com/v1/messages',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: {
        model: modell,
        max_tokens: 1500,
        tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 3 }],
        messages: [{ role: 'user', content: frage }],
      },
    }),
    parse: (j) => {
      const quellen = [];
      let text = '';
      for (const b of j.content ?? []) {
        if (b.type === 'text') {
          text += b.text ?? '';
          for (const c of b.citations ?? []) if (c.url) quellen.push({ url: c.url, title: c.title });
        } else if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) {
          for (const r of b.content) if (r.url) quellen.push({ url: r.url, title: r.title });
        }
      }
      return { quellen, text };
    },
  },
  openai: {
    key: () => process.env.OPENAI_API_KEY,
    modell: () => process.env.GEO_MODELL_OPENAI || 'gpt-5',
    anfrage: (frage, key, modell) => ({
      url: 'https://api.openai.com/v1/responses',
      headers: { Authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: { model: modell, tools: [{ type: 'web_search' }], tool_choice: 'auto', input: frage, include: ['web_search_call.action.sources'] },
    }),
    parse: (j) => {
      const quellen = [];
      let text = '';
      for (const o of j.output ?? []) {
        if (o.type === 'message') {
          for (const c of o.content ?? []) {
            text += c.text ?? '';
            for (const a of c.annotations ?? []) if (a.type === 'url_citation') quellen.push({ url: a.url, title: a.title });
          }
        } else if (o.type === 'web_search_call') {
          for (const s of o.action?.sources ?? []) if (s.url) quellen.push({ url: s.url, title: s.title });
        }
      }
      return { quellen, text };
    },
  },
  perplexity: {
    key: () => process.env.PERPLEXITY_API_KEY,
    modell: () => process.env.GEO_MODELL_PERPLEXITY || 'sonar',
    anfrage: (frage, key, modell) => ({
      url: 'https://api.perplexity.ai/chat/completions',
      headers: { Authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: { model: modell, messages: [{ role: 'user', content: frage }] },
    }),
    parse: (j) => {
      const quellen = (j.search_results ?? []).map((r) => ({ url: r.url, title: r.title }));
      for (const u of j.citations ?? []) if (!quellen.some((q) => q.url === u)) quellen.push({ url: u });
      return { quellen, text: j.choices?.[0]?.message?.content ?? '' };
    },
  },
  gemini: {
    key: () => process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY,
    modell: () => process.env.GEO_MODELL_GEMINI || 'gemini-2.5-flash',
    anfrage: (frage, key, modell) => ({
      url: `https://generativelanguage.googleapis.com/v1beta/models/${modell}:generateContent`,
      headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
      body: { contents: [{ parts: [{ text: frage }] }], tools: [{ google_search: {} }] },
    }),
    parse: (j) => {
      const k = j.candidates?.[0];
      // uri ist ein Weiterleitungslink (vertexaisearch...); der Titel enthält meist die echte Domain.
      const quellen = (k?.groundingMetadata?.groundingChunks ?? [])
        .filter((c) => c.web)
        .map((c) => {
          const echte = domainVon(c.web.uri) && !/vertexaisearch\.cloud\.google\.com/.test(c.web.uri);
          const titelDomain = /^[\w.-]+\.[a-z]{2,}$/i.test(c.web.title ?? '') ? `https://${c.web.title}` : null;
          return { url: echte ? c.web.uri : (titelDomain ?? c.web.uri), title: c.web.title };
        });
      const text = (k?.content?.parts ?? []).map((p) => p.text ?? '').join('');
      return { quellen, text };
    },
  },
};

// ---------- Selbsttest ----------

async function selbsttest() {
  const dir = path.join(HIER, '__beispiel__', 'antworten');
  const erwartet = JSON.parse(await readFile(path.join(dir, 'erwartet.json'), 'utf8'));
  let fehler = 0;
  for (const [name, soll] of Object.entries(erwartet)) {
    const json = JSON.parse(await readFile(path.join(dir, `${name}.json`), 'utf8'));
    const { quellen, text } = ANBIETER[name].parse(json);
    const ist = bewerte(quellen, text);
    for (const [k, v] of Object.entries(soll)) {
      if (JSON.stringify(ist[k]) !== JSON.stringify(v)) {
        fehler++;
        console.error(`FEHLER ${name}.${k}: erwartet ${JSON.stringify(v)}, erhalten ${JSON.stringify(ist[k])}`);
      }
    }
    console.log(`${name}: ${ist.zitiert ? 'zitiert' : 'nicht zitiert'}, ${ist.quellenAnzahl} Quellen`);
  }
  if (fehler) process.exit(1);
  console.log('Selbsttest ok.');
}

// ---------- Lauf ----------

function csvZelle(v) {
  const s = Array.isArray(v) ? v.join(' ') : String(v ?? '');
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function alsCsv(zeilen) {
  const spalten = ['zeit', 'anbieter', 'modell', 'frage', 'zitiert', 'imTextGenannt', 'eigeneUrls', 'quellenAnzahl', 'andereDomains', 'fehler'];
  return [spalten.join(','), ...zeilen.map((z) => spalten.map((s) => csvZelle(z[s])).join(','))].join('\n') + '\n';
}

async function main() {
  const argv = process.argv.slice(2);
  const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
  if (argv.includes('--help') || argv.includes('-h')) return console.log(HILFE);
  if (argv.includes('--selbsttest')) return selbsttest();

  const gewuenscht = (opt('--anbieter')?.split(',') ?? Object.keys(ANBIETER)).map((s) => s.trim());
  const unbekannt = gewuenscht.filter((a) => !ANBIETER[a]);
  if (unbekannt.length) throw new Error(`Unbekannter Anbieter: ${unbekannt.join(', ')}`);
  const aktiv = gewuenscht.filter((a) => ANBIETER[a].key());
  const ohne = gewuenscht.filter((a) => !ANBIETER[a].key());
  if (!aktiv.length) {
    console.log('Kein API-Key gesetzt, nichts abgefragt. Setze mindestens eine Variable:');
    console.log('  ANTHROPIC_API_KEY, OPENAI_API_KEY, PERPLEXITY_API_KEY, GEMINI_API_KEY');
    console.log('Auswertung ohne Kosten prüfen: node tools/geo/zitat-check.mjs --selbsttest');
    return;
  }
  if (ohne.length) console.log(`Übersprungen (kein Key): ${ohne.join(', ')}`);

  let fragen = JSON.parse(readFileSync(opt('--fragen') ?? path.join(HIER, 'fragen.json'), 'utf8'));
  if (opt('--max')) fragen = fragen.slice(0, Number(opt('--max')));
  console.log(`${fragen.length} Fragen x ${aktiv.length} Anbieter = ${fragen.length * aktiv.length} kostenpflichtige Abfragen.`);

  const zeilen = [];
  for (const name of aktiv) {
    const a = ANBIETER[name];
    const modell = a.modell();
    for (const frage of fragen) {
      const z = { zeit: new Date().toISOString(), anbieter: name, modell, frage };
      try {
        const req = a.anfrage(frage, a.key(), modell);
        const r = await fetch(req.url, { method: 'POST', headers: req.headers, body: JSON.stringify(req.body) });
        if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
        const { quellen, text } = a.parse(await r.json());
        Object.assign(z, bewerte(quellen, text));
      } catch (e) {
        z.fehler = e.message;
      }
      zeilen.push(z);
      console.log(`${name}: ${z.fehler ? 'FEHLER' : z.zitiert ? 'zitiert' : 'nicht zitiert'} | ${frage}`);
    }
  }

  const ordner = path.resolve(WURZEL, opt('--ausgabe') ?? 'geo-messungen');
  await mkdir(ordner, { recursive: true });
  const stempel = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  await writeFile(path.join(ordner, `zitate-${stempel}.json`), JSON.stringify(zeilen, null, 2));
  await writeFile(path.join(ordner, `zitate-${stempel}.csv`), alsCsv(zeilen));
  const ok = zeilen.filter((z) => !z.fehler);
  console.log(`\nZitiert: ${ok.filter((z) => z.zitiert).length} von ${ok.length} gültigen Antworten. Ausgabe: ${ordner}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(`Fehler: ${e.message}`); process.exit(1); });
}
