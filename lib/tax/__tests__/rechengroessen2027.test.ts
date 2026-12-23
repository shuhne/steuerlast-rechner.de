import { describe, expect, it } from 'vitest';
import { berechne, jaeg, RechnerEingabe } from '../rechner';
import { teilzeitanalyse } from '../analysen';
import { maximalerPkvZuschuss } from '../sozialabgaben';
import { RECHTSSTAND_GELTEND } from '../parameter/rechtsstaende';
import { SV_2026, SV_2027 } from '../parameter/sozialversicherung';

const eingabe = (extra: Partial<RechnerEingabe> = {}): RechnerEingabe => ({
    bruttoJahr: 120_000,
    steuerklasse: 1,
    bundesland: 'BE',
    kirchensteuer: false,
    alter: 30,
    kinderfreibetraege: 0,
    kinderFuerPflege: 0,
    krankenversicherung: 'gesetzlich',
    kvZusatzProzent: 2.9,
    szenarioId: '2027',
    ...extra,
});

// Unabhängige Referenz: SVBezGrV 2027, BGBl. 2026 I Nr. 387; Zusatzbeitrag 2,9 % nach BMG 30.10.2026.
// Pflege: PNOG-RefE, Fassung 05.06.2026, Art. 1 Nr. 48 b, S. 46:
// BBG entspricht § 6 Abs. 6 SGB V, nicht der KV-BBG.
// Beitrags-Sollwerte kaufmännisch auf Jahrescent berechnet; Zusatzbeitrag
// 3,5 % ist die bestehende Szenarioannahme, keine amtliche Bekanntmachung.
describe('Rechengrößen 2027 nach SVBezGrV 2027', () => {
    it.each([
        ['bbgRvAv', 106_200],
        ['bbgKv', 76_500],
        ['bbgPv', 72_900],
        ['jaeg', 84_150],
        ['durchschnittsentgelt', 53_452],
    ] as const)('%s trägt Entwurfswert und Provenienz', (name, wert) => {
        const p = RECHTSSTAND_GELTEND.sv[name];
        expect(p.wert).toBe(wert);
        expect(p.rechtsstatus).toBe('geltendes_recht');
        expect(p.gueltigAb).toBe(2027);
        expect(p.belastbarkeit).toBe(name === 'bbgPv' ? 'hergeleitet' : 'belegt');
        expect(p.quelle.url).toBe('https://www.recht.bund.de/bgbl/1/2026/387/VO.html');
        expect(p.quelle.stand).toBe('2026-12-18');
    });

    it('verwendet die allgemeine JAEG und belässt den Rechtsstand 2026', () => {
        expect(jaeg()).toBe(84_150);
        expect(jaeg('2026')).toBe(77_400);
        expect(SV_2026.bbgKv.wert).toBe(69_750);
        expect(SV_2026.bbgPv.wert).toBe(69_750);
        expect(SV_2026.bbgRvAv.wert).toBe(101_400);
    });

    it('begrenzt Arbeitnehmer- und Arbeitgeberbeiträge an den neuen Grenzen', () => {
        const r = berechne(eingabe());
        expect(r.sozialabgaben).toMatchObject({
            rv: 9876.60, av: 1380.60, kv: 6693.75, pv: 1749.60,
        });
        expect(r.arbeitgeber).toMatchObject({
            rv: 9876.60, av: 1380.60, kv: 6693.75, pv: 1312.20,
        });
    });

    it('lässt Beiträge bis zur jeweiligen Grenze steigen und kappt erst dort', () => {
        // Je 120 EUR Jahresbrutto unter/über der jeweiligen Grenze.
        for (const [grenze, zweig, darunter, maximum] of [
            [76_500, 'kv', 6683.25, 6693.75],
            [72_900, 'pv', 1746.72, 1749.60],
            [106_200, 'rv', 9865.44, 9876.60],
            [106_200, 'av', 1379.04, 1380.60],
        ] as const) {
            expect(berechne(eingabe({ bruttoJahr: grenze - 120 })).sozialabgaben[zweig]).toBe(darunter);
            expect(berechne(eingabe({ bruttoJahr: grenze })).sozialabgaben[zweig]).toBe(maximum);
            expect(berechne(eingabe({ bruttoJahr: grenze + 120 })).sozialabgaben[zweig]).toBe(maximum);
        }
    });

    it('berechnet Pflege oberhalb der KV-Grenze weiter, auch in Sachsen und mit Kindern', () => {
        const r = berechne(eingabe({ bruttoJahr: 80_000, bundesland: 'SN', kinderFuerPflege: 2 }));
        expect(r.sozialabgaben.kv).toBe(6693.75);
        expect(r.sozialabgaben.pv).toBe(1494.45);
        expect(r.arbeitgeber.pv).toBe(947.70);
    });

    it('verwendet getrennte Grenzen auch für den PKV-Höchstzuschuss', () => {
        expect(maximalerPkvZuschuss('BE', 3.5, SV_2027)).toEqual({
            kv: 576.94, pv: 109.35, summe: 686.29,
        });
        // Sachsen: 6.075 × 1,3 % = 78,975 liegt exakt auf einem halben Cent und
        // wird kaufmännisch auf 78,98 gerundet (deckte einen Gleitkomma-Fehler in
        // runden() auf, der halbe Cents abrundete).
        expect(maximalerPkvZuschuss('SN', 3.5, SV_2027)).toEqual({
            kv: 576.94, pv: 78.98, summe: 655.92,
        });
        const r = berechne(eingabe({
            krankenversicherung: 'privat', pkvMonatsbeitrag: 2000,
            pkvArbeitgeberzuschussMonat: 1000,
        }));
        expect(r.arbeitgeber.kv).toBe(8005.95);
        expect(r.sozialabgaben.kv).toBe(15994.05);
    });

    it('verwendet neue Rentengrenze und Durchschnittsentgelt auch in der Teilzeitanalyse', () => {
        const punkte = teilzeitanalyse(eingabe(), 40, [100, 80]);
        expect(punkte[0].entgeltpunkte).toBe(1.9868); // 106.200 / 53.452
        expect(punkte[1].entgeltpunkte).toBe(1.796); // 96.000 / 53.452
        const heute = teilzeitanalyse(eingabe({ szenarioId: '2026' }), 40, [100]);
        expect(heute[0].entgeltpunkte).toBe(1.9521); // 101.400 / 51.944
    });

    it('benennt die Grenze der Steuer-Modellrechnung', () => {
        expect(RECHTSSTAND_GELTEND.nichtModelliert.join(' ')).toContain('Vorsorgepauschale');
    });
});
