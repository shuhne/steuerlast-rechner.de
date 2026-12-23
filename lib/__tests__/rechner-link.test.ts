import { describe, it, expect } from 'vitest';
import { lesen, rechnerLink } from '../rechner-link';
import { STANDARD, type RechnerZustand } from '../../components/rechner/zustand';
import { RECHTSSTAENDE } from '../tax';

const hash = (link: string) => link.slice(1);

describe('rechnerLink / lesen', () => {
    it('ergibt nach Hin- und Rückweg denselben Zustand', () => {
        const z: RechnerZustand = {
            ...STANDARD, bruttoEingabe: '3.200,5', periode: 'monat', steuerklasse: 3, bundesland: 'BY',
            kirchensteuer: true, hatKinder: true, kinderUnter25: 2, kinderfreibetraege: 1.5,
            arbeitszeitProzent: (29 / 37) * 100, partnerBrutto: '2 000', mehrBrutto: '150',
            szenarioId: RECHTSSTAENDE[1].id, wunschNetto: '3.000', faktor: '0,957', geldwerterVorteilMonat: 500,
            regelaltersgrenzeErreicht: true, vollrente: true, aktivrente: true, minijobRvBefreiung: false,
        };
        const link = lesen(hash(rechnerLink(z, { vollstaendig: true })))!;
        expect(link.vollstaendig).toBe(true);
        expect({ ...STANDARD, ...link.werte }).toEqual({ ...z, bruttoEingabe: '3.200,5', partnerBrutto: '2.000' });
    });

    it('nennt im geteilten Link nur Abweichungen, Beträge immer mit Einheit', () => {
        expect(rechnerLink(STANDARD, { vollstaendig: true })).toBe('/#rechner?geteilt=1');
        expect(rechnerLink({ ...STANDARD, bruttoEingabe: '50.000' }, { vollstaendig: true }))
            .toBe('/#rechner?geteilt=1&bruttoEingabe=50000&periode=jahr');
    });

    it('nennt in Inhaltslinks auch übergebene Standardwerte', () => {
        expect(rechnerLink({ bruttoEingabe: '3000', periode: 'monat', steuerklasse: 1 }))
            .toBe('/#rechner?bruttoEingabe=3000&periode=monat&steuerklasse=1');
    });

    it('verwirft Kaputtes und Unbekanntes feldweise', () => {
        const link = lesen('#rechner?bruttoEingabe=abc&steuerklasse=9&alter=30.5&bundesland=XX&kirchensteuer=ja&szenarioId=nix&wochenstunden=1e9&__proto__=1&foo=bar&periode=monat')!;
        expect(link).toEqual({ werte: { periode: 'monat' }, vollstaendig: false });
        expect(lesen('#rechner?%E0%A4%A&bruttoEingabe=-5')!.werte).toEqual({});
    });

    it('lässt andere Anker in Ruhe', () => {
        for (const h of ['', '#ergebnis', '#analysen', '#rechner']) expect(lesen(h)).toBeNull();
    });
});
