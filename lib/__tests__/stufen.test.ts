import { describe, expect, it } from 'vitest';
import sitemap from '../../app/sitemap';
import { generateStaticParams } from '../../app/brutto-netto/[stufe]/page';
import { berechne } from '../tax';
import { absolut } from '../seite';
import { alleSeiten, brotkrumen, metadatenFuer } from '../seiten';
import { seitenGraph } from '../strukturierte-daten';
import { llmsText } from '../schnittstelle/llms';
import { euro, TABELLEN_STUFEN_MONAT, zuEingabe, NettoAbfrageSchema } from '../schnittstelle/nettoabfrage';
import {
    antwortsatz, entsprechung, nachbarn, STUFEN, STUFEN_JAHR, STUFEN_MONAT, stufeAusSlug, stufenDaten,
} from '../stufen';

describe('Gehaltsstufen-Seiten', () => {
    it('erzeugt alle Slugs, eindeutig und im vorgegebenen Muster', () => {
        const slugs = generateStaticParams().map((p) => p.stufe);
        expect(slugs).toHaveLength(STUFEN_MONAT.length + STUFEN_JAHR.length);
        expect(new Set(slugs).size).toBe(slugs.length);
        expect(slugs).toContain('3500-euro');
        expect(slugs).toContain('50000-euro-jahr');
        expect(slugs.every((s) => /^\d+-euro(-jahr)?$/.test(s))).toBe(true);
    });

    it('jede Stufe steht im Register und in der Sitemap, mit Brotkrumen über die Tabelle', () => {
        const urls = sitemap().map((e) => e.url);
        for (const s of STUFEN) {
            expect(alleSeiten().map((x) => x.pfad)).toContain(s.pfad);
            expect(urls).toContain(absolut(s.pfad));
            expect(brotkrumen(s.pfad).map((x) => x.pfad)).toEqual(['/', '/brutto-netto-tabelle', s.pfad]);
            expect(metadatenFuer(s.pfad).alternates?.canonical).toBe(s.pfad);
        }
    });

    it('jede Monatsstufe steht auch in der Tabelle, damit ihre Zeile verlinken kann', () => {
        for (const b of STUFEN_MONAT) expect(TABELLEN_STUFEN_MONAT as readonly number[]).toContain(b);
    });

    it.each(['3500-euro', '1000-euro', '60000-euro-jahr'])('Antwortsatz %s stimmt mit berechne() überein', (slug) => {
        const s = stufeAusSlug(slug)!;
        const eingabe = zuEingabe(NettoAbfrageSchema.parse(
            s.zeitraum === 'monat' ? { bruttoMonat: s.brutto } : { bruttoJahr: s.brutto },
        ));
        const r = berechne(eingabe);
        const satz = antwortsatz(stufenDaten(s));
        expect(satz).toContain(euro(r.netto.monat));
        expect(satz).toContain(euro(r.netto.jahr));
        expect(satz).toContain('Annahmen:');
        expect(satz).toContain('Steuerklasse I ');
    });

    it('Antwortsatz 3500-euro hat die vereinbarte Form', () => {
        const satz = antwortsatz(stufenDaten(stufeAusSlug('3500-euro')!));
        expect(satz).toMatch(/^Bei 3\.500\s€ brutto im Monat bleiben 2026 in Steuerklasse I [\d.]+,\d\d\s€ netto \(Jahr: [\d.]+,\d\d\s€\)\. Annahmen: .+\.$/);
    });

    it('Grenzbelastung: 100 € abzüglich Grenzabgabenquote', () => {
        const d = stufenDaten(stufeAusSlug('3500-euro')!);
        expect(d.vonHundert).toBeCloseTo(100 - d.standard.ergebnis.quoten.grenzabgabenquote, 2);
    });

    it('Nachbarn und Entsprechung bleiben im Bestand', () => {
        expect(nachbarn(stufeAusSlug('1000-euro')!).zurueck).toBeUndefined();
        expect(nachbarn(stufeAusSlug('10000-euro')!).weiter).toBeUndefined();
        expect(nachbarn(stufeAusSlug('3500-euro')!).weiter?.slug).toBe('4000-euro');
        const e = entsprechung(stufeAusSlug('5000-euro')!);
        expect(e.stufe.slug).toBe('60000-euro-jahr');
        expect(e.genau).toBe(true);
        expect(entsprechung(stufeAusSlug('3500-euro')!).genau).toBe(false);
    });

    it('JSON-LD enthält WebPage, Brotkrumen und genau eine Frage mit dem Antwortsatz', () => {
        const s = stufeAusSlug('3500-euro')!;
        const graph = seitenGraph(s.pfad)['@graph'];
        expect(graph.some((k) => k['@type'] === 'WebPage')).toBe(true);
        expect(graph.some((k) => k['@type'] === 'BreadcrumbList')).toBe(true);
        const faq = graph.find((k) => k['@type'] === 'FAQPage') as { mainEntity: Array<{ acceptedAnswer: { text: string } }> };
        expect(faq.mainEntity).toHaveLength(1);
        expect(faq.mainEntity[0].acceptedAnswer.text).toBe(antwortsatz(stufenDaten(s)));
    });

    it('llms.txt nennt das Linkmuster, aber nicht jede Stufe einzeln', () => {
        const text = llmsText();
        expect(text).toContain('/brutto-netto/<stufe>');
        expect(text).not.toContain(absolut('/brutto-netto/4500-euro'));
    });
});
