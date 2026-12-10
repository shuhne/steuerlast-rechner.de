import { jahr2027 } from './jahr2027';
import { midijob } from './midijob';
import { steuerklassenPaare } from './steuerklassen-paare';
import { teilzeit } from './teilzeit';
import type { FaqEintrag } from './gemeinsam';

export type { FaqEintrag } from './gemeinsam';
export { RECHERCHESTAND, THEMEN_PFADE } from './gemeinsam';
export { teilzeit, TEILZEIT_BRUTTO_MONAT, TEILZEIT_STUFEN, TEILZEIT_WOCHENSTUNDEN } from './teilzeit';
export { steuerklassenPaare, PAAR_BEISPIELE, REFORMSTAND_STEUERKLASSE_V } from './steuerklassen-paare';
export { midijob, MIDIJOB_BEISPIELE } from './midijob';
export { jahr2027, statusEtikett, BEISPIELE_2027 } from './jahr2027';
export type { Zeile2027 } from './jahr2027';

/** FAQ je Seitenpfad: Quelle für die sichtbare Liste und das JSON-LD. */
export function themenFaq(pfad: string): FaqEintrag[] {
    switch (pfad) {
        case '/teilzeit': return teilzeit().faq;
        case '/steuerklassen-paare': return steuerklassenPaare().faq;
        case '/midijob': return midijob().faq;
        case '/2027': return jahr2027().faq;
        default: throw new Error(`Keine Themen-FAQ für ${pfad}`);
    }
}
