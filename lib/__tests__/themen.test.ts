import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { berechne, BMF_UEBERGANG_LSTABZUG_2027, RECHTSSTAND_2027, RECHTSSTATUS_LABEL, runden, SV_2026, SV_2027, SV_GELTEND, REFORM_2027 } from '../tax';
import { euro, musterfall } from '../schnittstelle/nettoabfrage';
import { alleSeiten, brotkrumen, indexierbareSeiten, metadatenFuer } from '../seiten';
import { seitenGraph } from '../strukturierte-daten';
import {
    themenFaq, THEMEN_PFADE, teilzeit, TEILZEIT_BRUTTO_MONAT, TEILZEIT_WOCHENSTUNDEN,
    steuerklassenPaare, PAAR_BEISPIELE, REFORMSTAND_STEUERKLASSE_V,
    midijob, MIDIJOB_BEISPIELE, jahr2027, BEISPIELE_2027,
} from '../themen';
import sitemap from '../../app/sitemap';
import { FUSSZEILE_THEMEN } from '../../components/CalculatorLayout';
import { llmsText } from '../schnittstelle/llms';
import { absolut } from '../seite';
import TeilzeitSeite from '../../app/teilzeit/page';
import SteuerklassenPaareSeite from '../../app/steuerklassen-paare/page';
import MidijobSeite from '../../app/midijob/page';
import Jahr2027Seite from '../../app/2027/page';

/** Sichtbarer Text einer gerenderten Seite: Tags raus, HTML-Entities zurück, Leerraum normalisiert. */
function sichtbarerText(element: React.ReactElement): string {
    return renderToStaticMarkup(element)
        .replace(/<script[\s\S]*?<\/script>/g, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#x27;/g, "'")
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ');
}

/** Intl setzt geschützte Leerzeichen vor „€“; für den Textvergleich wie im sichtbaren Text normalisieren. */
const norm = (s: string) => s.replace(/\s+/g, ' ');

/** Wörter, die an einem fehlenden Leerzeichen zusammengeklebt sind: kleinbuchstabe + Großbuchstabe + kleinbuchstabe. */
const ZUSAMMENGEKLEBT = /[a-zäöüß]{3}[A-ZÄÖÜ][a-zäöüß]{2}/g;
/** Bewusst gleich geschriebene Kennung aus dem Parametermodell (AGENTS.md, Regel 3). */
const ohneKennungen = (s: string) => s.replace(/nichtModelliert/g, 'nicht modelliert');

function faqVonGraph(pfad: string) {
    const faq = seitenGraph(pfad)['@graph'].find((k) => k['@type'] === 'FAQPage') as
        | { mainEntity: Array<{ name: string; acceptedAnswer: { text: string } }> }
        | undefined;
    return faq?.mainEntity.map((q) => ({ question: q.name, answer: q.acceptedAnswer.text })) ?? [];
}

function pruefeRegisterUndFaq(pfad: string) {
    const s = alleSeiten().find((x) => x.pfad === pfad);
    expect(s, `${pfad} fehlt im Register`).toBeDefined();
    expect(s!.eltern).toBe('/');
    expect(s!.indexierbar).toBe(true);
    expect(indexierbareSeiten().map((x) => x.pfad)).toContain(pfad);
    expect(brotkrumen(pfad).map((x) => x.pfad)).toEqual(['/', pfad]);
    expect((metadatenFuer(pfad).alternates as { canonical: string }).canonical).toBe(pfad);
    const faq = themenFaq(pfad);
    expect(faq.length).toBeGreaterThanOrEqual(3);
    expect(faq.length).toBeLessThanOrEqual(5);
    // JSON-LD und sichtbare Liste kommen aus derselben Quelle.
    expect(faqVonGraph(pfad)).toEqual(faq);
}

describe('Themenseiten: Register und Fußzeile', () => {
    it('Fußzeilen-Links entsprechen THEMEN_PFADE und zeigen auf indexierbare Seiten des Registers', () => {
        expect(FUSSZEILE_THEMEN.map(([pfad]) => pfad)).toEqual([...THEMEN_PFADE]);
        const indexierbar = indexierbareSeiten().map((s) => s.pfad);
        for (const p of THEMEN_PFADE) expect(indexierbar).toContain(p);
    });

    it('llms.txt führt alle Themenseiten in der Seitenliste', () => {
        const llms = llmsText();
        for (const p of THEMEN_PFADE) expect(llms).toContain(`(${absolut(p)})`);
    });

    it('Sitemap enthält alle Themenseiten', () => {
        const urls = sitemap().map((e) => e.url);
        for (const p of THEMEN_PFADE) expect(urls).toContain(absolut(p));
    });
});

describe('/teilzeit', () => {
    const t = teilzeit();
    const basis = musterfall(TEILZEIT_BRUTTO_MONAT, 1).eingabe;
    const unabhaengig = (anteil: number) => berechne({ ...basis, bruttoJahr: runden((basis.bruttoJahr * anteil) / 100, 2) });

    it('Antwort nennt die Werte aus berechne()', () => {
        const vz = unabhaengig(100);
        const t80 = unabhaengig(80);
        const t50 = unabhaengig(50);
        expect(t.antwort).toContain(euro(vz.netto.monat));
        expect(t.antwort).toContain(euro(t80.netto.monat));
        expect(t.antwort).toContain(euro(t50.netto.monat));
        const stunde = (r: typeof vz, std: number) => euro(runden(r.netto.jahr / (std * 52), 2));
        expect(t.antwort).toContain(stunde(vz, TEILZEIT_WOCHENSTUNDEN));
        expect(t.antwort).toContain(stunde(t80, TEILZEIT_WOCHENSTUNDEN * 0.8));
        expect(t.antwort).toContain(stunde(t50, TEILZEIT_WOCHENSTUNDEN * 0.5));
    });

    it('die Kernaussage trägt: Netto sinkt weniger als Brutto, Netto je Stunde steigt', () => {
        const [vz, t80, t50] = t.zeilen;
        expect(t80.nettoverlustProzent).toBeLessThan(20);
        expect(t50.nettoverlustProzent).toBeLessThan(50);
        expect(t80.nettoJeStunde).toBeGreaterThan(vz.nettoJeStunde);
        expect(t50.nettoJeStunde).toBeGreaterThan(t80.nettoJeStunde);
        expect(t80.grenzabgabenquote).toBeLessThan(vz.grenzabgabenquote);
        expect(t.grenzabgabenText).toContain(
            `${vz.grenzabgabenquote.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`
        );
        expect(t.rentenText).toContain(SV_GELTEND.durchschnittsentgelt.wert.toLocaleString('de-DE'));
    });

    it('Register, Brotkrumen und FAQ-JSON-LD', () => pruefeRegisterUndFaq('/teilzeit'));

    it('gerenderte Seite beginnt mit der Antwort und hat keine zusammengeklebten Wörter', () => {
        const text = sichtbarerText(React.createElement(TeilzeitSeite));
        expect(text).toContain(norm(t.antwort));
        expect(text).toContain('Stand:');
        for (const f of t.faq) expect(text).toContain(norm(f.answer));
        expect(ohneKennungen(text).match(ZUSAMMENGEKLEBT) ?? []).toEqual([]);
        expect(RECHTSSTATUS_LABEL.geltendes_recht).toBeTruthy();
    });
});

describe('/steuerklassen-paare', () => {
    const p = steuerklassenPaare();
    const [a, b] = PAAR_BEISPIELE[0];
    const netto = (brutto: number, klasse: number) =>
        berechne({ ...musterfall(brutto, 1).eingabe, steuerklasse: klasse }).netto.monat;

    it('Antwort nennt das gemeinsame Netto je Kombination, unabhängig aus berechne() nachgerechnet', () => {
        const jahrNetto = (brutto: number, klasse: number) =>
            berechne({ ...musterfall(brutto, 1).eingabe, steuerklasse: klasse }).netto.jahr;
        const gesamt = (ka: number, kb: number) => euro(runden((jahrNetto(a, ka) + jahrNetto(b, kb)) / 12, 2));
        expect(p.antwort).toContain(`${gesamt(4, 4)} bei IV / IV`);
        expect(p.antwort).toContain(`${gesamt(3, 5)} bei III / V`);
        expect(p.antwort).toContain(`${gesamt(5, 3)} bei V / III`);
        // Die Netto-Monatswerte der Einzelpersonen stimmen mit berechne() auf den Cent überein (Jahr/12 gerundet).
        const iv = p.beispiele[0].zeilen[0];
        expect(iv.nettoA).toBeCloseTo(netto(a, 4), 1);
    });

    it('Die Aussage "nur laufender Abzug" trägt: Sozialabgaben sind in III und V gleich, nur die Steuer unterscheidet sich', () => {
        const eingabe = musterfall(a, 1).eingabe;
        const k3 = berechne({ ...eingabe, steuerklasse: 3 });
        const k5 = berechne({ ...eingabe, steuerklasse: 5 });
        expect(k3.sozialabgaben.summe).toBe(k5.sozialabgaben.summe);
        expect(k3.steuern.summe).not.toBe(k5.steuern.summe);
    });

    it('nennt Faktorverfahren als nicht modelliert und den Reformstand mit Datum und Status', () => {
        expect(p.faktorText).toContain('nicht abgebildet');
        expect(p.faktorText).not.toContain('nichtModelliert');
        expect(p.abschaffungText).toContain(REFORMSTAND_STEUERKLASSE_V.status);
        expect(p.abschaffungText).toContain('27.07.2026');
        expect(p.veranlagungText).toContain('nicht modelliert');
    });

    it('Register, Brotkrumen und FAQ-JSON-LD', () => pruefeRegisterUndFaq('/steuerklassen-paare'));

    it('gerenderte Seite enthält Antwort und FAQ ohne zusammengeklebte Wörter; Tabellen mit Caption und Spaltenköpfen', () => {
        const html = renderToStaticMarkup(React.createElement(SteuerklassenPaareSeite));
        const text = sichtbarerText(React.createElement(SteuerklassenPaareSeite));
        expect(text).toContain(norm(p.antwort));
        for (const f of p.faq) expect(text).toContain(norm(f.answer));
        expect(ohneKennungen(text).match(ZUSAMMENGEKLEBT) ?? []).toEqual([]);
        expect((html.match(/<caption/g) ?? []).length).toBe(PAAR_BEISPIELE.length);
        expect(html).toContain('scope="col"');
        expect(html).toContain('scope="row"');
    });
});

describe('/midijob', () => {
    const m = midijob();
    const g = SV_GELTEND.geringfuegigkeitsgrenze.wert;
    const a = SV_GELTEND.uebergangsbereichObergrenze.wert;
    const f = SV_GELTEND.faktorF.wert;

    /** Normale Arbeitnehmersätze aus den Parametern, unabhängig vom Rechenkern: Hälfte von RV, AV, KV + Zusatz, PV plus Zuschlag für Kinderlose. */
    const regulaerSatz =
        SV_GELTEND.rvSatz.wert / 2 +
        SV_GELTEND.avSatz.wert / 2 +
        (SV_GELTEND.kvAllgemein.wert + SV_GELTEND.kvZusatzDurchschnitt.wert) / 2 +
        SV_GELTEND.pvSatz.wert / 2 +
        SV_GELTEND.pvZuschlagKinderlose.wert;

    it('Grenzen und Faktor F in der Antwort stammen aus den Parametern', () => {
        expect(m.antwort).toContain(euro(g, 0));
        expect(m.antwort).toContain(euro(a, 0));
        expect(m.antwort).toContain(f.toLocaleString('de-DE', { minimumFractionDigits: 4 }));
        expect(m.grenzenText).toContain(euro(g, 0));
    });

    it('Beispiele liegen im Übergangsbereich, Abzüge stimmen mit berechne() und der normalen Beitragslast überein', () => {
        for (const brutto of MIDIJOB_BEISPIELE) {
            expect(brutto).toBeGreaterThan(g);
            expect(brutto).toBeLessThanOrEqual(a);
            const r = berechne(musterfall(brutto, 1).eingabe);
            const z = m.zeilen.find((x) => x.brutto === brutto)!;
            expect(r.sozialabgaben.art).toBe('uebergangsbereich');
            expect(z.svMidijob).toBeCloseTo(r.sozialabgaben.summe / 12, 1);
            expect(z.netto).toBe(r.netto.monat);
            expect(z.svRegulaer).toBeCloseTo(brutto * regulaerSatz, 1);
            expect(z.svMidijob).toBeLessThan(z.svRegulaer);
        }
        const mitte = m.zeilen[1];
        expect(m.antwort).toContain(euro(mitte.svMidijob));
        expect(m.antwort).toContain(euro(mitte.svRegulaer));
        expect(m.antwort).toContain(euro(mitte.netto));
    });

    it('Faktor F stimmt mit der Formel ab 2027 überein: (KV + Zusatz + 15 %) / Gesamtbeitragssatz', () => {
        const s = SV_GELTEND;
        const kv = s.kvAllgemein.wert + s.kvZusatzDurchschnitt.wert;
        const gesamt = s.rvSatz.wert + s.avSatz.wert + kv + s.pvSatz.wert;
        expect(f).toBeCloseTo((kv + 0.15) / gesamt, 4);
    });

    it('Rentenhinweis kommt aus dem Rechenkern', () => {
        expect(m.rentenHinweis).toContain('Rentenanwartschaft');
    });

    it('Register, Brotkrumen und FAQ-JSON-LD', () => pruefeRegisterUndFaq('/midijob'));

    it('gerenderte Seite enthält Antwort und FAQ ohne zusammengeklebte Wörter', () => {
        const text = sichtbarerText(React.createElement(MidijobSeite));
        expect(text).toContain(norm(m.antwort));
        for (const x of m.faq) expect(text).toContain(norm(x.answer));
        expect(ohneKennungen(text).match(ZUSAMMENGEKLEBT) ?? []).toEqual([]);
        // Rechtsstatus und Quelle der Parameter werden angezeigt.
        expect(text).toContain(RECHTSSTATUS_LABEL[SV_GELTEND.faktorF.rechtsstatus]);
        expect(text).toContain(SV_GELTEND.faktorF.quelle.titel);
    });
});

describe('/2027', () => {
    const j = jahr2027();

    it('Antwort besteht aus zwei Sätzen mit den Werten aus SV_2027 und SV_2026', () => {
        expect(j.antwort).toContain(euro(SV_2026.bbgRvAv.wert, 0));
        expect(j.antwort).toContain(euro(SV_2027.bbgRvAv.wert, 0));
        expect(j.antwort).toContain(euro(SV_2027.mindestlohn.wert));
        expect(j.antwort).toContain('noch nicht verkündet');
        expect(j.antwort).toContain('23.12.2026');
        expect(j.antwort.split(/(?<=[a-zä)]\.) (?=[A-ZÄ])/)).toHaveLength(2);
    });

    it('jede Tabellenzeile zeigt den Rechtsstatus aus den Metadaten', () => {
        expect(j.zeilen.length).toBeGreaterThanOrEqual(15);
        for (const z of j.zeilen) {
            expect(z.status.startsWith(RECHTSSTATUS_LABEL[z.rechtsstatus]), z.bezeichnung).toBe(true);
            expect(z.quelle.titel, z.bezeichnung).toBeTruthy();
        }
        const rv = j.zeilen.find((z) => z.bezeichnung.startsWith('Beitragsbemessungsgrenze Renten'))!;
        expect(rv.rechtsstatus).toBe(SV_2027.bbgRvAv.rechtsstatus);
        expect(rv.quelle).toBe(SV_2027.bbgRvAv.quelle);
        const kind = j.zeilen.find((z) => z.bezeichnung.includes('Kinderlose'))!;
        expect(kind.rechtsstatus).toBe('beschlossen');
        expect(kind.wert2027).toBe('0,9 %');
        // Der Pflegezuschlag steht im Szenario, nicht in SV_2027: dort gilt weiter das geltende Recht.
        expect(SV_2027.pvZuschlagKinderlose.wert).toBe(SV_2026.pvZuschlagKinderlose.wert);
    });

    it('die gerenderte Tabelle enthält Wert, Vorjahr, Status und Quelle jeder Zeile', () => {
        const text = sichtbarerText(React.createElement(Jahr2027Seite));
        for (const z of j.zeilen) {
            expect(text, z.bezeichnung).toContain(norm(z.bezeichnung));
            expect(text, z.bezeichnung).toContain(norm(z.status));
            expect(text, z.bezeichnung).toContain(norm(z.wert2027));
            expect(text, z.bezeichnung).toContain(norm(z.wert2026));
            expect(text, z.bezeichnung).toContain(norm(z.quelle.titel));
        }
    });

    it('Szenario-Beispiele: Sozialabgaben stammen aus berechne() mit und ohne Szenario', () => {
        for (const brutto of BEISPIELE_2027) {
            const b = j.beispiele.find((x) => x.brutto === brutto)!;
            const eingabe = musterfall(brutto, 1).eingabe;
            const alt = berechne({ ...eingabe, szenarioId: '2026' }).sozialabgaben.summe / 12;
            const neu = berechne({ ...eingabe, szenarioId: '2027' }).sozialabgaben.summe / 12;
            expect(b.sv26).toBeCloseTo(alt, 1);
            expect(b.sv27).toBeCloseTo(neu, 1);
        }
    });

    it('PAP 2027 und Einkommensteuerreform sind benannt: Primärquelle, Datum, nicht modelliert', () => {
        expect(j.papText).toContain('04.12.2026');
        expect(j.papText).toContain('nicht bekannt gemacht');
        expect(BMF_UEBERGANG_LSTABZUG_2027.url).toContain('bundesfinanzministerium.de');
        expect(j.reformText).toContain('nicht eingerechnet');
        expect(j.reformText).not.toContain('nichtModelliert');
        for (const p of [REFORM_2027.grundfreibetrag, REFORM_2027.kinderfreibetrag, REFORM_2027.arbeitnehmerPauschbetrag]) {
            expect(p.rechtsstatus).toBe('regierungsentwurf');
            expect(j.reformText).toContain(euro(p.wert, 0));
        }
        expect(j.nichtModelliert).toEqual(RECHTSSTAND_2027.nichtModelliert);
    });

    it('Register, Brotkrumen und FAQ-JSON-LD', () => pruefeRegisterUndFaq('/2027'));

    it('gerenderte Seite enthält Antwort und FAQ ohne zusammengeklebte Wörter', () => {
        const text = sichtbarerText(React.createElement(Jahr2027Seite));
        expect(text).toContain(norm(j.antwort));
        for (const x of j.faq) expect(text).toContain(norm(x.answer));
        expect(ohneKennungen(text).match(ZUSAMMENGEKLEBT) ?? []).toEqual([]);
    });
});
