import { runden, SV_GELTEND } from '../tax';
import { musterfall } from '../schnittstelle/nettoabfrage';

/** Raster der Stützstellen im Diagramm. Gestaltungswahl, kein Rechtswert. */
const SCHRITT = 250;

/**
 * Arbeitnehmeranteil zur Sozialversicherung entlang des Übergangsbereichs,
 * jeweils gegen die normalen Beitragssätze auf dasselbe Brutto (wie in
 * `midijob()`). Die Grenzen kommen aus den Parametern, damit das Diagramm beim
 * Jahreswechsel mitwandert.
 */
export function midijobVerlauf() {
    const g = SV_GELTEND.geringfuegigkeitsgrenze.wert;
    const a = SV_GELTEND.uebergangsbereichObergrenze.wert;
    const punkte = [g + 1];
    for (let b = Math.ceil((g + 1) / SCHRITT) * SCHRITT; b < a; b += SCHRITT) punkte.push(b);
    punkte.push(a);

    return punkte.map((brutto) => {
        const e = musterfall(brutto, 1).ergebnis;
        const s = e.sozialabgaben.saetze;
        const regulaer = (e.brutto / 12) * (s.rv + s.av + s.kv + s.pv);
        return { brutto, midijob: runden(e.sozialabgaben.summe / 12, 2), regulaer: runden(regulaer, 2) };
    });
}
