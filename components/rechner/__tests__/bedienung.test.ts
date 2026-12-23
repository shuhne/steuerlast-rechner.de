import { describe, it, expect } from 'vitest';
import {
    bruttoAus, einheitenHinweis, elternteilSetzen, parseZahl, partnerEingabe,
    prozentFuerStunden, STANDARD, eingabeAus, parseFaktor, wochenstundenAus, type RechnerZustand,
} from '../zustand';
import { periodeWechseln } from '../useRechner';
import { eingabeFehlerFuer, type RechnerEingabe } from '../../../lib/tax';

const mit = (o: Partial<RechnerZustand>): RechnerZustand => ({ ...STANDARD, ...o });

describe('parseZahl', () => {
    it.each([
        ['3 200', 3200], ['3\u00a0200', 3200], ['3\u202f200', 3200], ['1 000 000,50', 1000000.5],
        ['3200€', 3200], ['3.200 EUR', 3200], ['3.200 €', 3200], ['', 0],
    ])('akzeptiert %j', (text, erwartet) => expect(parseZahl(text)).toBe(erwartet));

    it.each(['3 20', '32 00', '3 200.000', '3,200.00', '€', 'EUR', '3200 Euro', '€3200', '3200€€', '-5'])(
        'lehnt %j ab', (text) => expect(parseZahl(text)).toBeNaN());
});

describe('Einheitenhinweis', () => {
    it('fragt bei kleinem Jahres- und großem Monatsbetrag', () => {
        expect(einheitenHinweis('3200', 'jahr')).toEqual({ betrag: 3200, periode: 'monat' });
        expect(einheitenHinweis('48.000', 'monat')).toEqual({ betrag: 48000, periode: 'jahr' });
    });
    it('schweigt bei plausiblen oder ungültigen Werten', () => {
        for (const [t, p] of [['12000', 'jahr'], ['20000', 'monat'], ['3200', 'monat'], ['', 'jahr'], ['abc', 'jahr'], ['32', 'jahr']] as const) {
            expect(einheitenHinweis(t, p)).toBeNull();
        }
    });
});

describe('Stundenreduktion', () => {
    it('40 auf 30 Stunden sind 75 % Brutto', () => {
        const z = mit({ bruttoEingabe: '60.000', arbeitszeitProzent: prozentFuerStunden(30, 40) });
        expect(z.arbeitszeitProzent).toBe(75);
        expect(bruttoAus(z)).toEqual({ basis: 60000, jahr: 45000 });
        expect(wochenstundenAus(z)).toBe(30);
    });
    it('behält krumme Anteile', () => {
        const z = mit({ wochenstunden: 38.5, arbeitszeitProzent: prozentFuerStunden(30, 38.5) });
        expect(wochenstundenAus(z)).toBe(30);
    });
});

describe('Elternteil', () => {
    it('belegt ein Kind vor, lässt 0 aber zu', () => {
        const ja = elternteilSetzen(STANDARD, true);
        expect(ja.kinderUnter25).toBe(1);
        expect(elternteilSetzen({ ...ja, kinderUnter25: 0 }, true).kinderUnter25).toBe(0);
    });
});

describe('Partnerbrutto', () => {
    const eingabe = { bruttoJahr: 65000, sonstigeBezuege: 2000, jahresfreibetrag: 1000 } as RechnerEingabe;

    it('nimmt leer 60 % als Beispiel', () => {
        expect(partnerEingabe(eingabe, mit({}))!.bruttoJahr).toBe(39000);
    });
    it('nimmt die Eingabe in der gewählten Einheit, ohne Bonus und Freibetrag', () => {
        const p = partnerEingabe(eingabe, mit({ partnerBrutto: '2.000', periode: 'monat' }))!;
        expect(p).toMatchObject({ bruttoJahr: 24000, sonstigeBezuege: 0, jahresfreibetrag: 0 });
    });
    it('rechnet nicht mit Ungültigem', () => {
        expect(partnerEingabe(eingabe, mit({ partnerBrutto: 'viel' }))).toBeNull();
    });
    it('wird beim Einheitenwechsel mit umgerechnet', () => {
        expect(periodeWechseln(mit({ partnerBrutto: '24.000' }), 'monat').partnerBrutto).toBe('2.000');
    });
});

describe('Zustand -> Eingabe', () => {
    it('liest den Faktor mit drei Nachkommastellen', () => {
        expect(parseFaktor('0,957')).toBe(0.957);
        expect(parseFaktor('')).toBeUndefined();
        for (const t of ['1', '0', '0,0', '0,9575', 'x']) expect(parseFaktor(t)).toBeNaN();
    });
    it('lässt Verstecktes nicht wirken', () => {
        const e = eingabeAus(mit({ faktor: '0,9', alter: 40, regelaltersgrenzeErreicht: true, aktivrente: true }), 60000);
        expect(e).toMatchObject({ faktor: undefined, regelaltersgrenzeErreicht: false, aktivrente: false });
        expect(eingabeAus(mit({ faktor: '0,9', steuerklasse: 4 }), 60000).faktor).toBe(0.9);
    });
    it('meldet Minijob mit Dienstwagen statt abzustürzen', () => {
        expect(eingabeFehlerFuer(eingabeAus(mit({ geldwerterVorteilMonat: 500 }), 7200))).toMatch(/geldwerter Vorteil/);
    });
    it('rechnet das Wunschnetto beim Einheitenwechsel mit um', () => {
        expect(periodeWechseln(mit({ wunschNetto: '36.000' }), 'monat').wunschNetto).toBe('3.000');
    });
});
