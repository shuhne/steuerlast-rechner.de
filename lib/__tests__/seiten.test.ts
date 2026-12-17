import { afterEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sitemap from '../../app/sitemap';
import { Herkunft } from '../../components/Herkunft';
import { anzahlPruefwerte, herkunftAbsatz, rechtsstandDatum } from '../herkunft';
import { llmsText } from '../schnittstelle/llms';
import { absolut } from '../seite';
import { alleSeiten, brotkrumen, indexierbareSeiten, letzteAenderung, metadatenFuer } from '../seiten';
import { seitenGraph } from '../strukturierte-daten';
import fixture from '../tax/__tests__/fixtures/pruftabelle-2026.json';

afterEach(() => vi.useRealTimers());

function knoten(pfad: string, typ: string) {
    return seitenGraph(pfad)['@graph'].filter((k) => k['@type'] === typ);
}

describe('Seitenregister und Sitemap', () => {
    it('Sitemap enthält genau die indexierbaren Seiten des Registers', () => {
        const urls = sitemap().map((e) => e.url);
        expect(urls).toEqual(indexierbareSeiten().map((s) => absolut(s.pfad)));
        expect(urls).not.toContain(absolut('/impressum'));
    });

    it('lastModified ist das spätere Datum aus Seiten-Stand und Rechtsstand, nicht das Build-Datum', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2031-05-05T12:00:00Z'));
        const rechtsstand = rechtsstandDatum();
        for (const eintrag of sitemap()) {
            const s = indexierbareSeiten().find((x) => absolut(x.pfad) === eintrag.url)!;
            const erwartet = s.stand >= rechtsstand ? s.stand : rechtsstand;
            expect(eintrag.lastModified).toBe(erwartet);
            expect(eintrag.lastModified).toBe(letzteAenderung(s.pfad));
            expect(String(eintrag.lastModified)).not.toContain('2031');
        }
    });

    it('jede Seite hat gültige Eltern und Metadaten mit og:url', () => {
        const pfade = alleSeiten().map((s) => s.pfad);
        for (const s of alleSeiten()) {
            if (s.eltern) expect(pfade).toContain(s.eltern);
            expect(brotkrumen(s.pfad).at(-1)?.pfad).toBe(s.pfad);
            const og = metadatenFuer(s.pfad).openGraph as { title: string; url: string; description: string };
            expect(og.url).toBe(s.pfad);
            expect(og.title).toBe(s.titel);
            expect(og.description).toBe(s.beschreibung);
        }
        expect((metadatenFuer('/impressum').robots as { index: boolean }).index).toBe(false);
    });
});

describe('Vertrauensnachweis', () => {
    const erwartet =
        fixture.allgemein.zeilen.length * 6 + fixture.besonders.zeilen.length * 6;

    it('zählt die Prüfwerte aus der Fixture (so wie pruftabelle.test.ts sie prüft)', () => {
        expect(anzahlPruefwerte()).toBe(erwartet);
        expect(erwartet).toBeGreaterThan(0);
    });

    it('nennt dieselbe Zahl in Komponente und llms.txt', () => {
        const n = erwartet.toLocaleString('de-DE');
        const html = renderToStaticMarkup(React.createElement(Herkunft));
        expect(html).toContain(`${n} Werte der amtlichen Prüftabelle`);
        expect(html).toContain('Toleranz 0');
        expect(herkunftAbsatz()).toContain(`${n} Werte`);
        expect(llmsText()).toContain(herkunftAbsatz());
    });
});

describe('Strukturierte Daten', () => {
    for (const s of indexierbareSeiten()) {
        it(`${s.pfad}: je ein WebApplication, WebPage und (Unterseiten) BreadcrumbList`, () => {
            expect(knoten(s.pfad, 'WebApplication')).toHaveLength(1);
            expect(knoten(s.pfad, 'WebPage')).toHaveLength(1);
            expect(knoten(s.pfad, 'BreadcrumbList')).toHaveLength(s.eltern ? 1 : 0);
            expect(knoten(s.pfad, 'Person')).toHaveLength(1);
            expect(knoten(s.pfad, 'Organization')).toHaveLength(0);
            const seite = knoten(s.pfad, 'WebPage')[0];
            expect(seite.dateModified).toBe(letzteAenderung(s.pfad));
        });
    }

    it('Tabelle trägt zusätzlich ein Dataset, dessen license auf die Nutzungserklärung zeigt, FAQ eine FAQPage', () => {
        const ds = knoten('/brutto-netto-tabelle', 'Dataset');
        expect(ds).toHaveLength(1);
        // Pflichtfeld für Google: eine URL auf die Bedingungen, keine erfundene SPDX-/CC-Lizenz.
        expect(ds[0].license).toBe(absolut('/impressum#nutzung'));
        expect(ds[0].usageInfo).toBe(absolut('/llms.txt#nutzung'));
        expect(knoten('/faq', 'FAQPage')).toHaveLength(1);
        expect(knoten('/', 'FAQPage')).toHaveLength(0);
    });
});
