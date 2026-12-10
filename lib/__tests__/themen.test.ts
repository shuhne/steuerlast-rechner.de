import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { berechne, RECHTSSTATUS_LABEL, runden, SV_2026 } from '../tax';
import { euro, musterfall } from '../schnittstelle/nettoabfrage';
import { alleSeiten, brotkrumen, indexierbareSeiten, metadatenFuer } from '../seiten';
import { seitenGraph } from '../strukturierte-daten';
import {
    themenFaq, THEMEN_PFADE, teilzeit, TEILZEIT_BRUTTO_MONAT, TEILZEIT_WOCHENSTUNDEN,
    steuerklassenPaare, PAAR_BEISPIELE, REFORMSTAND_STEUERKLASSE_V,
} from '../themen';
import TeilzeitSeite from '../../app/teilzeit/page';
import SteuerklassenPaareSeite from '../../app/steuerklassen-paare/page';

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

describe('Themenseiten: Register', () => {
    it('Fußzeilen-Links verweisen auf vorhandene Seiten', () => {
        const pfade = alleSeiten().map((s) => s.pfad);
        for (const p of THEMEN_PFADE) if (pfade.includes(p)) expect(brotkrumen(p)).toBeTruthy();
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
        expect(t.rentenText).toContain(SV_2026.durchschnittsentgelt.wert.toLocaleString('de-DE'));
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
        expect(p.antwort).toContain(`IV / IV ${gesamt(4, 4)}`);
        expect(p.antwort).toContain(`III / V ${gesamt(3, 5)}`);
        expect(p.antwort).toContain(`V / III ${gesamt(5, 3)}`);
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
        expect(p.faktorText).toContain('nichtModelliert');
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
