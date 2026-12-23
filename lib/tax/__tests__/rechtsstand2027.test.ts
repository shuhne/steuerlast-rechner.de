import { describe, expect, it } from 'vitest';
import {
    berechne,
    eingabeFehlerFuer,
    monatsvergleich,
    nettoZuBrutto,
    RECHTSSTAENDE,
    RECHTSSTAND_GELTEND,
    REFORM_2027,
    SV_2027,
    teilzeitanalyse,
} from '..';
import type { Parameter, RechnerEingabe } from '..';
import { RechnerEingabeSchema } from '../validation';
import { berechneLohnsteuer } from '../lohnsteuer';

/** Handrechnungen gegen die Gesetzeswerte, unabhängig vom Code. */
const basis = (o: Partial<RechnerEingabe> = {}): RechnerEingabe => ({
    bruttoJahr: 48_000,
    steuerklasse: 1,
    bundesland: 'BE',
    kirchensteuer: false,
    alter: 30,
    kinderfreibetraege: 0,
    kinderFuerPflege: 0,
    krankenversicherung: 'gesetzlich',
    kvZusatzProzent: 2.9,
    ...o,
});
const rentner = { alter: 67, regelaltersgrenzeErreicht: true } as const;

describe('Rechtsstände 2027', () => {
    it('Standard ist der verkündete Rechtsstand 2027', () => {
        expect(RECHTSSTAND_GELTEND).toMatchObject({ id: '2027', jahr: 2027, rechtsstatus: 'geltendes_recht' });
        expect(berechne(basis()).rechtsstand.id).toBe('2027');
        expect(berechne(basis()).hinweise.join(' ')).toContain('§ 41c EStG');
        expect(berechne(basis({ szenarioId: '2026' })).hinweise.join(' ')).not.toContain('§ 41c');
    });

    it('kein interner Arbeitsauftrag erreicht den Leser', () => {
        const texte: string[] = [];
        for (const r of RECHTSSTAENDE) {
            texte.push(r.beschreibung, ...r.nichtModelliert, ...r.annahmen.map((a) => a.text));
            for (const p of Object.values(r.sv)) {
                if (typeof p === 'object') texte.push((p as Parameter<number>).hinweis ?? '');
            }
        }
        expect(texte.join(' ')).not.toMatch(/hochstufen|geltendes_recht/i);
    });

    it('PNOG: Zuschlag 0,9 und Pflege-BBG 76.500 nur im Szenario', () => {
        // 48.000 × (1,8 + 0,6) % = 1.152; × (1,8 + 0,9) % = 1.296.
        expect(berechne(basis()).sozialabgaben.pv).toBe(1152);
        expect(berechne(basis({ szenarioId: '2027-entwurf' })).sozialabgaben.pv).toBe(1296);
        // 76.500 × 2,7 % = 2.065,50
        expect(berechne(basis({ bruttoJahr: 90_000, szenarioId: '2027-entwurf' })).sozialabgaben.pv).toBe(2065.5);
    });

    it('Fernszenarien: Kinderlosenzuschlag mindestens 0,9', () => {
        for (const r of RECHTSSTAENDE.filter((x) => x.jahr > 2027)) {
            expect(r.svUeberschreibungen!.pvZuschlagKinderlose).toBeGreaterThanOrEqual(0.009);
        }
    });

    it('Reformbeträge sind abgelegt, aber nicht eingerechnet', () => {
        expect(REFORM_2027.grundfreibetrag.rechtsstatus).toBe('regierungsentwurf');
        expect(berechne(basis()).steuern.lohnsteuer).toBe(berechne(basis({ szenarioId: '2026' })).steuern.lohnsteuer);
    });

    it('Minijob 600 €: Arbeitgeber 2027 (15 + 17,5) % = 2.340 €, 2026 (15 + 13) % = 2.016 €', () => {
        expect(berechne(basis({ bruttoJahr: 7200 })).arbeitgeber.summe).toBe(2340);
        expect(berechne(basis({ bruttoJahr: 7200, szenarioId: '2026' })).arbeitgeber.summe).toBe(2016);
    });

    it('Minijob: Befreiung sichtbar, Entgeltpunkte nur 15/18,6 (§ 76b SGB VI)', () => {
        const befreit = berechne(basis({ bruttoJahr: 7200 }));
        expect(befreit.minijob).toEqual({ rvBefreit: true });
        expect(befreit.entgeltpunkte).toBe(0.1086); // 7.200 / 53.452 × 15 / 18,6
        const pflichtig = berechne(basis({ bruttoJahr: 7200, minijobRvBefreiung: false }));
        expect(pflichtig.entgeltpunkte).toBe(0.1347); // 7.200 / 53.452
        expect(pflichtig.sozialabgaben.rv).toBe(259.2); // 3,6 %
        expect(teilzeitanalyse(basis({ bruttoJahr: 7200 }), 10, [100])[0].entgeltpunkte).toBe(0.1086);
    });

    it('Faktor F 2027 = 0,7683 im Übergangsbereich', () => {
        const r = berechne(basis({ bruttoJahr: 14_400 }));
        // BE_AN = 2000 / (2000 − 633) × (1200 − 633) = 829,55 im Monat; RV 9,3 %.
        expect(r.sozialabgaben.rv).toBeCloseTo((2000 / 1367) * 567 * 12 * 0.093, 1);
        // BE gesamt = F·G + (2000 − F·G)/(2000 − G) × (AE − G)
        const fg = 0.7683 * 633;
        const be = (fg + ((2000 - fg) / 1367) * 567) * 12;
        expect(r.arbeitgeber.rv + r.sozialabgaben.rv).toBeCloseTo(be * 0.186, 1);
        expect(SV_2027.faktorF.wert).toBe(0.7683);
    });
});

describe('Versicherungsfreiheit und Rente', () => {
    it('ohne RV- und AV-Pflicht fallen keine Beiträge an, auch nicht beim Arbeitgeber', () => {
        const r = berechne(basis({ rentenversicherungspflichtig: false, arbeitslosenversicherungspflichtig: false }));
        expect([r.sozialabgaben.rv, r.sozialabgaben.av, r.arbeitgeber.rv, r.arbeitgeber.av]).toEqual([0, 0, 0, 0]);
        expect(r.entgeltpunkte).toBe(0);
        expect(() => berechne(basis({ bruttoJahr: 14_400, rentenversicherungspflichtig: false }))).toThrow('nicht modelliert');
    });

    it('Vollrente nach Regelaltersgrenze: nur Arbeitgeberhälften, KV ermäßigt', () => {
        const r = berechne(basis({ ...rentner, vollrente: true }));
        expect(r.sozialabgaben.rv).toBe(0);
        expect(r.sozialabgaben.av).toBe(0);
        expect(r.arbeitgeber.rv).toBe(4464); // 48.000 × 9,3 %
        expect(r.arbeitgeber.av).toBe(624); // 48.000 × 1,3 %
        expect(r.sozialabgaben.kv).toBe(4056); // 48.000 × (14,0 + 2,9) / 2 %
        expect(r.sozialabgaben.pv).toBe(1152);
    });

    it('Regelaltersgrenze ohne Vollrente: RV bleibt', () => {
        const r = berechne(basis(rentner));
        expect(r.sozialabgaben.rv).toBe(4464);
        expect(r.sozialabgaben.av).toBe(0);
    });

    it('Aktivrente: 24.000 € steuerfrei, Beiträge unverändert', () => {
        const ohne = berechne(basis({ ...rentner, vollrente: true }));
        const mit = berechne(basis({ ...rentner, vollrente: true, aktivrente: true }));
        expect(mit.aktivrenteSteuerfrei).toBe(24_000);
        expect(mit.sozialabgaben).toEqual(ohne.sozialabgaben);
        expect(mit.steuern.lohnsteuer).toBe(
            berechneLohnsteuer({
                bruttoJahr: 24_000, steuerklasse: 1, kinderfreibetraege: 0, alter: 67, bundesland: 'BE',
                kirchensteuer: false, kvZusatzbeitragProzent: 2.9, kinderFuerPflegeversicherung: 0,
                krankenversicherung: { art: 'gesetzlich' }, arbeitslosenversicherungspflichtig: false,
                rentenversicherungspflichtig: false, jahresfreibetrag: 0, sonstigeBezuege: 0, kalenderjahr: 2027,
            }).lohnsteuer
        );
        expect(mit.netto.jahr).toBeGreaterThan(ohne.netto.jahr);
    });

    it('nicht modellierte Fälle werden abgelehnt', () => {
        for (const e of [
            basis({ aktivrente: true }),
            basis({ ...rentner, bruttoJahr: 7200 }),
            basis({ ...rentner, krankenversicherung: 'privat', pkvMonatsbeitrag: 500 }),
            basis({ faktor: 0.9 }),
            basis({ steuerklasse: 4, faktor: 0.9999 }),
            basis({ bruttoJahr: 14_400, geldwerterVorteilMonat: 50 }),
        ]) {
            expect(eingabeFehlerFuer(e)).toBeTruthy();
            expect(RechnerEingabeSchema.safeParse(e).success).toBe(false);
            expect(() => berechne(e)).toThrow(RangeError);
        }
    });
});

describe('Faktor und geldwerter Vorteil', () => {
    it('Faktor mindert die Lohnsteuer in Klasse IV', () => {
        const ohne = berechne(basis({ steuerklasse: 4 }));
        const mit = berechne(basis({ steuerklasse: 4, faktor: 0.9 }));
        // PAP: LSTJAHR = ST × f, auf volle Euro abgerundet.
        expect(Math.abs(mit.steuern.lohnsteuer - ohne.steuern.lohnsteuer * 0.9)).toBeLessThanOrEqual(1);
        expect(mit.sozialabgaben).toEqual(ohne.sozialabgaben);
    });

    it('geldwerter Vorteil erhöht die Bemessung und wird nicht ausgezahlt', () => {
        const mit = berechne(basis({ geldwerterVorteilMonat: 400 }));
        const gleich = berechne(basis({ bruttoJahr: 52_800 }));
        expect(mit.steuern.summe).toBe(gleich.steuern.summe);
        expect(mit.sozialabgaben.summe).toBe(gleich.sozialabgaben.summe);
        expect(mit.geldwerterVorteil).toBe(4800);
        expect(mit.brutto).toBe(48_000);
        expect(mit.netto.jahr).toBeCloseTo(gleich.netto.jahr - 4800, 2);
    });
});

describe('nettoZuBrutto', () => {
    const { bruttoJahr: _weg, ...ohne } = basis();
    void _weg;

    it.each([6000, 7596, 7597, 9000, 14_400, 23_999, 24_000, 24_001, 48_000, 90_000, 150_000])(
        'Hin und zurück bei %i €',
        (brutto) => {
            const ziel = berechne(basis({ bruttoJahr: brutto })).netto.jahr;
            const r = nettoZuBrutto(ziel, ohne)!;
            expect(r.nettoJahr).toBeGreaterThanOrEqual(ziel);
            expect(r.bruttoJahr).toBeLessThanOrEqual(brutto);
            expect(berechne(basis({ bruttoJahr: r.bruttoJahr - 1 })).netto.jahr).toBeLessThan(ziel);
        }
    );

    it('liefert das kleinste Brutto auch über die Sprünge in Klasse V', () => {
        const e = { ...ohne, steuerklasse: 5 };
        const netto = (bruttoJahr: number) => berechne({ ...e, bruttoJahr }).netto.jahr;
        const ziel = netto(7590);
        const r = nettoZuBrutto(ziel, e)!;
        let erstes = 1;
        while (netto(erstes) < ziel) erstes++;
        expect(r.bruttoJahr).toBe(erstes);
    }, 20_000);

    it('beginnt bei nicht modellierten Bereichen oberhalb des Midijobs und meldet Unerreichbares', () => {
        expect(nettoZuBrutto(30_000, { ...ohne, geldwerterVorteilMonat: 100 })!.nettoJahr).toBeGreaterThanOrEqual(30_000);
        expect(nettoZuBrutto(9_000_000, ohne)).toBeNull();
        expect(nettoZuBrutto(0, ohne)).toBeNull();
    });
});

describe('monatsvergleich', () => {
    it('stellt jede Position 2026 und 2027 gegenüber', () => {
        const e = basis({ kvZusatzProzent: 3.5, eigenerZusatzbeitrag: true, bruttoJahr: 90_000 });
        const v = monatsvergleich(e, '2026', '2027');
        const p = Object.fromEntries(v.positionen.map((x) => [x.schluessel, x]));
        // 69.750 bzw. 76.500 × (14,6 + 3,5) / 2 % / 12
        expect(p.kv.von).toBe(526.03);
        expect(p.kv.nach).toBe(576.94);
        expect(p.kv.differenz).toBe(50.91);
        expect(p.netto.nach).toBe(berechne(e).netto.monat);
        expect(() => monatsvergleich(e, '2025', '2027')).toThrow(RangeError);
    });
});
