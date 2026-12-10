import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { berechne, RECHTSSTATUS_LABEL, runden, SV_2026 } from '../tax';
import { euro, musterfall } from '../schnittstelle/nettoabfrage';
import { alleSeiten, brotkrumen, indexierbareSeiten, metadatenFuer } from '../seiten';
import { seitenGraph } from '../strukturierte-daten';
import { themenFaq, THEMEN_PFADE, teilzeit, TEILZEIT_BRUTTO_MONAT, TEILZEIT_WOCHENSTUNDEN } from '../themen';
import TeilzeitSeite from '../../app/teilzeit/page';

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
        expect(text.match(ZUSAMMENGEKLEBT) ?? []).toEqual([]);
        expect(RECHTSSTATUS_LABEL.geltendes_recht).toBeTruthy();
    });
});
