import { alsEingabe } from '../../components/rechner/zustand';
import { rechnerLink } from '../rechner-link';
import { RECHTSSTAND_GELTEND } from '../tax';
import type { RechnerEingabe } from '../tax';

/**
 * Link in den Rechner mit genau den Annahmen eines gezeigten Beispiels. Es
 * werden auch Standardwerte mitgegeben: Sonst blieben frühere Eingaben im Tab
 * stehen und der Rechner zeigte ein anderes Netto als die Seite.
 */
export function beispielLink(
    e: RechnerEingabe,
    brutto: number,
    periode: 'jahr' | 'monat',
    zusatz: { steuerklasse?: number; wochenstunden?: number; partnerBrutto?: number } = {}
): string {
    return rechnerLink({
        bruttoEingabe: alsEingabe(brutto),
        periode,
        steuerklasse: zusatz.steuerklasse ?? e.steuerklasse,
        bundesland: e.bundesland,
        kirchensteuer: e.kirchensteuer,
        alter: e.alter,
        hatKinder: e.hatKinder,
        kinderUnter25: e.kinderFuerPflege,
        kinderfreibetraege: e.kinderfreibetraege,
        krankenversicherung: e.krankenversicherung,
        eigenerZusatzbeitrag: false,
        kvZusatzProzent: e.kvZusatzProzent,
        sonstigeBezuege: 0,
        jahresfreibetrag: 0,
        lohnerhoehungProzent: 0,
        arbeitszeitProzent: 100,
        szenarioId: RECHTSSTAND_GELTEND.id,
        ...(zusatz.wochenstunden ? { wochenstunden: zusatz.wochenstunden } : {}),
        ...(zusatz.partnerBrutto ? { partnerBrutto: alsEingabe(zusatz.partnerBrutto) } : {}),
    });
}
