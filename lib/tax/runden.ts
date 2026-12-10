import Big from 'big.js';

/**
 * Kaufmaennisches Runden auf Cent - binaerstabil.
 *
 * `Math.round(v * 100) / 100` ist fuer Geldbetraege unbrauchbar, weil viele
 * Zwischenergebnisse binaer nicht exakt darstellbar sind. Beispiel:
 *
 *   5812.50 * 0.018            = 104.62499999999999
 *   Math.round(104.6249... * 100) / 100 = 104.62   // falsch
 *   euroRunden(104.62499999999999)      = 104.63   // richtig
 *
 * Deshalb wird vor dem Runden auf 10 Nachkommastellen normalisiert und dann
 * dezimal gerundet. Das
 * entfernt den Darstellungsfehler, ohne fachlich relevante Stellen zu
 * verlieren (Beitragssaetze haben hoechstens 6 Nachkommastellen).
 */
export function euroRunden(betrag: number): number {
    return runden(betrag, 2);
}

/** Auf eine beliebige Zahl von Nachkommastellen, gleiche Stabilitaet. */
export function runden(wert: number, stellen: number): number {
    if (!Number.isFinite(wert)) return 0;
    // Die Multiplikation mit 10^stellen darf nicht in Gleitkomma geschehen:
    // 78.975 * 100 = 7897.499999999999 und würde abgerundet. Big rundet die
    // normalisierte Dezimaldarstellung exakt (kaufmännisch, halbe Cents auf).
    return Number(new Big(wert.toFixed(10)).round(stellen, Big.roundHalfUp));
}
