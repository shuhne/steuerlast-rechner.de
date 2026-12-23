import { describe, expect, it } from 'vitest';
import { berechne, SV_GELTEND } from '../../tax';
import type { RechnerEingabe } from '../../tax';
import { STANDARD } from '../../../components/rechner/useRechner';
import {
    ausSuchparametern,
    musterfall,
    NETTO_ABFRAGE_JSON_SCHEMA,
    NettoAbfrageSchema,
    pruefeUndBeantworte,
    WAHRHEITSFELDER,
    ZAHLENFELDER,
    ZUSATZBEITRAG_DURCHSCHNITT_PROZENT,
} from '../nettoabfrage';
import { openApiDokument } from '../openapi';
import { llmsText } from '../llms';

const abfrage = (url: string) => pruefeUndBeantworte(ausSuchparametern(new URLSearchParams(url)));

describe('Zahlen in Suchparametern', () => {
    it('liest einfache Zahlen mit Punkt oder Komma als Dezimaltrennzeichen', () => {
        expect(ausSuchparametern(new URLSearchParams('bruttoJahr=60000')).bruttoJahr).toBe(60000);
        expect(ausSuchparametern(new URLSearchParams('bruttoMonat=4000.5')).bruttoMonat).toBe(4000.5);
        expect(ausSuchparametern(new URLSearchParams('kvZusatzProzent=2,5')).kvZusatzProzent).toBe(2.5);
    });

    it('lehnt mehrdeutige Tausendertrennung ab statt still 60 Euro zu rechnen', () => {
        // REGRESSIONSTEST: Die erste Fassung las "60.000" als 60,000 = 60 Euro
        // und lieferte ein plausibel aussehendes Minijob-Ergebnis.
        for (const text of ['60.000', '60,000', '1.250.000']) {
            const r = abfrage(`bruttoJahr=${text}`);
            expect(r.ok, text).toBe(false);
        }
    });

    it('kennt für jedes Zahlen- und Wahrheitsfeld den Typ aus dem Schema', () => {
        const { properties } = NETTO_ABFRAGE_JSON_SCHEMA;
        const zahlen = Object.keys(properties).filter((k) => ['number', 'integer'].includes(properties[k].type ?? ''));
        const wahrheit = Object.keys(properties).filter((k) => properties[k].type === 'boolean');
        expect([...ZAHLENFELDER].sort()).toEqual(zahlen.sort());
        expect([...WAHRHEITSFELDER].sort()).toEqual(wahrheit.sort());
    });

    it('weist Tippfehler in Parameternamen ab', () => {
        const r = abfrage('bruttoJahr=60000&steuerklase=3');
        expect(r.ok).toBe(false);
    });
});

describe('Agentenabfrage rechnet wie die Oberfläche', () => {
    const basis: RechnerEingabe = {
        bruttoJahr: 60000, steuerklasse: 1, bundesland: 'BE', kirchensteuer: false, alter: 30,
        kinderfreibetraege: 0, kinderFuerPflege: 0, krankenversicherung: 'gesetzlich', kvZusatzProzent: 2.9,
    };

    it('nimmt dieselben Standardwerte wie die Oberfläche', () => {
        const a = NettoAbfrageSchema.parse({ bruttoJahr: 1 });
        expect(a.steuerklasse).toBe(STANDARD.steuerklasse);
        expect(a.bundesland).toBe(STANDARD.bundesland);
        expect(a.kirchensteuer).toBe(STANDARD.kirchensteuer);
        expect(a.alter).toBe(STANDARD.alter);
        expect(a.krankenversicherung).toBe(STANDARD.krankenversicherung);
        expect(ZUSATZBEITRAG_DURCHSCHNITT_PROZENT).toBe(STANDARD.kvZusatzProzent);
        expect(ZUSATZBEITRAG_DURCHSCHNITT_PROZENT).toBeCloseTo(SV_GELTEND.kvZusatzDurchschnitt.wert * 100, 10);
    });

    it('liefert für den Standardfall exakt das Ergebnis von berechne()', () => {
        const r = abfrage('bruttoJahr=60000');
        if (!r.ok) throw new Error(JSON.stringify(r.details));
        expect(r.antwort.ergebnis).toEqual(berechne(basis));
        expect(r.antwort.zusammenfassung).toContain('Steuerklasse I');
        expect(r.antwort.zusammenfassung).toContain('kinderlos');
    });

    it('rechnet Monatsbrutto mal zwölf', () => {
        const r = abfrage('bruttoMonat=5000');
        if (!r.ok) throw new Error('unerwarteter Fehler');
        expect(r.antwort.eingabe.bruttoJahr).toBe(60000);
        expect(r.antwort.netto).toEqual(berechne(basis).netto);
    });

    it('verlangt genau eine Bruttoangabe', () => {
        expect(abfrage('steuerklasse=1').ok).toBe(false);
        expect(abfrage('bruttoJahr=60000&bruttoMonat=5000').ok).toBe(false);
    });

    it('verwendet einen angegebenen Zusatzbeitrag auch im Szenario', () => {
        const ohne = abfrage('bruttoJahr=60000&rechtsstand=2027-entwurf');
        const mit = abfrage('bruttoJahr=60000&rechtsstand=2027-entwurf&kvZusatzProzent=4.5');
        if (!ohne.ok || !mit.ok) throw new Error('unerwarteter Fehler');
        expect(mit.antwort.eingabe.eigenerZusatzbeitrag).toBe(true);
        // 60.000 × (14,6 + 4,5) / 2 % = 5.730 - siehe ui-regressionen.test.ts.
        expect(mit.antwort.ergebnis.sozialabgaben.kv).toBe(5730);
        const fern = abfrage('bruttoJahr=60000&rechtsstand=2030-projektion');
        if (!fern.ok) throw new Error('unerwarteter Fehler');
        expect(fern.antwort.annahmen).toContain('laut Szenario');
    });

    it('kennzeichnet Szenarien als kein geltendes Recht', () => {
        const r = abfrage('bruttoJahr=60000&rechtsstand=2030-projektion');
        if (!r.ok) throw new Error('unerwarteter Fehler');
        expect(r.antwort.rechtsstand.geltendesRecht).toBe(false);
        expect(r.antwort.zusammenfassung).toContain('kein geltendes Recht');
    });

    it('weist nicht modellierte Fälle ab statt falsch zu rechnen', () => {
        const midijobMitBonus = abfrage('bruttoMonat=1500&bonus=1000');
        expect(midijobMitBonus.ok).toBe(false);
        if (!midijobMitBonus.ok) expect(midijobMitBonus.fehler).toBe('Fall nicht modelliert');
        expect(abfrage('bruttoJahr=90000&krankenversicherung=privat').ok).toBe(false);
    });

    it('rechnet Steuerklasse IV im Musterfall wie I', () => {
        expect(musterfall(4000, 4).netto).toEqual(musterfall(4000, 1).netto);
    });
});

describe('Beschreibungen für Agenten', () => {
    it('beschreibt in OpenAPI genau die Parameter, die geprüft werden', () => {
        const doc = openApiDokument();
        const namen = doc.paths['/api/brutto-netto'].get.parameters.map((p) => p.name);
        expect(namen.sort()).toEqual(Object.keys(NETTO_ABFRAGE_JSON_SCHEMA.properties).sort());
    });

    it('zeigt in OpenAPI ein echt gerechnetes Beispiel', () => {
        const beispiel = openApiDokument().paths['/api/brutto-netto'].get.responses[200].content['application/json'].example;
        expect(beispiel.netto).toEqual(musterfall(4000, 1).netto);
    });

    it('nennt in llms.txt die Werte der Netto-Tabelle und die geltenden Rechengrößen', () => {
        const text = llmsText();
        const netto = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(musterfall(3000, 1).netto.monat);
        expect(text).toContain(netto);
        expect(text).toContain(SV_GELTEND.bbgRvAv.wert.toLocaleString('de-DE'));
        expect(text).toContain('/api/brutto-netto?');
    });
});
