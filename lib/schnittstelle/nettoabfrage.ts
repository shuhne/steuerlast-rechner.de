import { z } from 'zod';
import {
    berechne,
    PAP_META,
    RECHTSSTAENDE,
    RECHTSSTAND_GELTEND,
    RECHTSSTATUS_LABEL,
    rechtsstandFuer,
    runden,
    SV_GELTEND,
} from '../tax';
import type { RechnerEingabe, RechnerErgebnis, Rechtsstatus } from '../tax';
import { BUNDESLAENDER, RechnerEingabeSchema } from '../tax/validation';
import { SEITE, absolut } from '../seite';

/**
 * Vereinfachte Netto-Abfrage für Software-Agenten
 * ===============================================
 *
 * Eine flache Eingabe mit dokumentierten Standardwerten, damit ein Agent mit
 * einer einzigen Angabe ("4.000 € brutto im Monat") ein belastbares Ergebnis
 * bekommt - und in der Antwort sieht, welche Annahmen dabei getroffen wurden.
 *
 * Genutzt von:
 * - GET /api/brutto-netto       (Agenten, die nur URLs abrufen können)
 * - /openapi.json               (Beschreibung für Werkzeug-Aufrufe)
 * - WebMCP-Werkzeug im Browser  (rechnet lokal, ohne Netzwerkaufruf)
 * - /llms.txt und die Netto-Tabelle (Musterfall)
 *
 * Gerechnet wird ausschließlich über `berechne()`. Die Zahlen sind damit
 * identisch mit denen der Oberfläche und durch den Prüftabellen-Test gedeckt.
 */

/** Durchschnittlicher Zusatzbeitrag nach § 242a SGB V, in Prozent. */
export const ZUSATZBEITRAG_DURCHSCHNITT_PROZENT = runden(SV_GELTEND.kvZusatzDurchschnitt.wert * 100, 3);

const RECHTSSTAND_IDS = RECHTSSTAENDE.map((r) => r.id) as [string, ...string[]];

const RECHTSSTAND_BESCHREIBUNG = RECHTSSTAENDE.map(
    (r) => `"${r.id}" = ${r.bezeichnung} (${RECHTSSTATUS_LABEL[r.rechtsstatus]})`
).join('; ');

export const NettoAbfrageSchema = z
    .object({
        bruttoJahr: z.number().positive().max(10_000_000).optional()
            .describe('Jahresbruttogehalt in Euro ohne Einmalzahlungen. Entweder bruttoJahr oder bruttoMonat angeben.'),
        bruttoMonat: z.number().positive().max(10_000_000 / 12).optional()
            .describe('Monatsbruttogehalt in Euro. Wird mit 12 multipliziert. Entweder bruttoJahr oder bruttoMonat angeben.'),
        steuerklasse: z.number().int().min(1).max(6).default(1)
            .describe('Lohnsteuerklasse 1 bis 6.'),
        bundesland: z.enum(BUNDESLAENDER).default('BE')
            .describe('Bundesland als Kürzel. Bestimmt den Kirchensteuersatz und in Sachsen die Aufteilung des Pflegebeitrags.'),
        kirchensteuer: z.boolean().default(false)
            .describe('Kirchensteuerpflichtig.'),
        alter: z.number().int().min(14).max(120).default(30)
            .describe('Alter in Jahren. Wirkt auf den Kinderlosenzuschlag zur Pflegeversicherung und den Altersentlastungsbetrag.'),
        kinderUnter25: z.number().int().min(0).max(20).default(0)
            .describe('Zahl der Kinder unter 25 Jahren. Bestimmt die Beitragsabschläge in der Pflegeversicherung.'),
        kinderfreibetraege: z.number().min(0).max(20).multipleOf(0.5).default(0)
            .describe('Kinderfreibetragszähler laut ELStAM, in halben Schritten. Wirkt beim Lohnsteuerabzug auf Solidaritätszuschlag und Kirchensteuer.'),
        hatKinder: z.boolean().optional()
            .describe('Elterneigenschaft für die Pflegeversicherung, auch bei Kindern über 25. Ohne Angabe: ja, wenn kinderUnter25 oder kinderfreibetraege größer 0 ist.'),
        krankenversicherung: z.enum(['gesetzlich', 'privat']).default('gesetzlich')
            .describe('Art der Krankenversicherung.'),
        kvZusatzProzent: z.number().min(0).max(15).optional()
            .describe(
                `Kassenindividueller Zusatzbeitrag in Prozent. Ohne Angabe gilt der durchschnittliche ` +
                `Zusatzbeitragssatz nach § 242a SGB V (${ZUSATZBEITRAG_DURCHSCHNITT_PROZENT.toLocaleString('de-DE')} %); ` +
                `in Szenarien dann deren Annahme.`
            ),
        pkvMonatsbeitrag: z.number().positive().max(10_000).optional()
            .describe('Nur bei privater Krankenversicherung: Monatsbeitrag einschließlich Pflegepflichtversicherung in Euro. Der Arbeitgeberzuschuss wird in gesetzlicher Höchsthöhe angesetzt.'),
        bonus: z.number().min(0).max(10_000_000).default(0)
            .describe('Einmalzahlung im Dezember (Bonus, Weihnachtsgeld) in Euro bei ganzjähriger Beschäftigung. Bei Mini- und Midijobs nicht modelliert.'),
        jahresfreibetrag: z.number().min(0).max(1_000_000).default(0)
            .describe('Steuerfreibetrag laut ELStAM in Euro pro Jahr.'),
        faktor: z.number().gt(0).lt(1).optional()
            .describe('Faktor laut Finanzamt für das Faktorverfahren (§ 39f EStG), nur mit Steuerklasse 4, höchstens drei Nachkommastellen.'),
        geldwerterVorteil: z.number().min(0).max(100_000).optional()
            .describe('Steuer- und beitragspflichtiger geldwerter Vorteil (Sachbezug) laut Lohnzettel in Euro pro Monat. Bei Mini- und Midijobs nicht modelliert.'),
        rentenversichert: z.boolean().optional()
            .describe('Rentenversicherungspflichtig. false schaltet die Beiträge und die Vorsorgepauschale ab.'),
        arbeitslosenversichert: z.boolean().optional()
            .describe('Pflichtversichert in der Arbeitslosenversicherung.'),
        regelaltersgrenzeErreicht: z.boolean().optional()
            .describe('Regelaltersgrenze erreicht.'),
        vollrente: z.boolean().optional()
            .describe('Bezug einer Vollrente wegen Alters.'),
        aktivrente: z.boolean().optional()
            .describe('Steuerfreibetrag der Aktivrente nutzen (§ 3 Nr. 21 EStG), nur ab Regelaltersgrenze.'),
        minijobRvBefreiung: z.boolean().optional()
            .describe('Minijob: von der Rentenversicherungspflicht befreit. Ohne Angabe: ja.'),
        rechtsstand: z.enum(RECHTSSTAND_IDS).default(RECHTSSTAND_GELTEND.id)
            .describe(`Rechtsstand der Berechnung. ${RECHTSSTAND_BESCHREIBUNG}.`),
    })
    .strict()
    .refine((a) => (a.bruttoJahr === undefined) !== (a.bruttoMonat === undefined), {
        message: 'Genau eines von bruttoJahr oder bruttoMonat angeben.',
        path: ['bruttoJahr'],
    });

export type NettoAbfrage = z.infer<typeof NettoAbfrageSchema>;

/** JSON Schema der Abfrage, für OpenAPI und WebMCP. */
export const NETTO_ABFRAGE_JSON_SCHEMA = z.toJSONSchema(NettoAbfrageSchema, { io: 'input' }) as {
    properties: Record<string, { type?: string; description?: string } & Record<string, unknown>>;
} & Record<string, unknown>;

/**
 * Suchparameter sind immer Text. Welche Felder Zahlen oder Wahrheitswerte
 * sind, steht hier; ein Test gleicht die Listen mit dem Schema ab.
 */
export const ZAHLENFELDER = [
    'bruttoJahr', 'bruttoMonat', 'steuerklasse', 'alter', 'kinderUnter25',
    'kinderfreibetraege', 'kvZusatzProzent', 'pkvMonatsbeitrag', 'bonus', 'jahresfreibetrag',
    'faktor', 'geldwerterVorteil',
] as const;
export const WAHRHEITSFELDER = [
    'kirchensteuer', 'hatKinder', 'rentenversichert', 'arbeitslosenversichert',
    'regelaltersgrenzeErreicht', 'vollrente', 'aktivrente', 'minijobRvBefreiung',
] as const;

const ZAHLEN = new Set<string>(ZAHLENFELDER);
const WAHRHEITSWERTE = new Set<string>(WAHRHEITSFELDER);

/**
 * Wandelt Text in eine Zahl - aber nur, wenn das eindeutig ist. "60.000"
 * bleibt Text und wird abgelehnt: Ob Tausenderpunkt oder Dezimalpunkt
 * gemeint ist, lässt sich nicht entscheiden, und 60 statt 60.000 Euro wäre
 * eine still falsche Antwort.
 */
function alsZahl(text: string): number | string {
    const t = text.trim();
    // Genau drei Stellen nach Punkt oder Komma sehen aus wie Tausendertrennung.
    if (/^\d{1,3}([.,]\d{3})+$/.test(t)) return text;
    if (/^\d+(\.\d+)?$/.test(t)) return Number(t);
    if (/^\d+,\d+$/.test(t)) return Number(t.replace(',', '.'));
    return text;
}

function alsWahrheitswert(text: string): boolean | string {
    const t = text.trim().toLowerCase();
    if (['true', '1', 'ja'].includes(t)) return true;
    if (['false', '0', 'nein'].includes(t)) return false;
    return text;
}

/**
 * Textwerte in Zahlen- und Wahrheitsfeldern wie bei Suchparametern lesen;
 * Zahlen und alle übrigen Felder bleiben unverändert. Gemeinsam genutzt von
 * der GET-Route und dem MCP-Werkzeug, damit "60.000" überall abgelehnt wird.
 */
export function normalisiereTextwerte(roh: Record<string, unknown>): Record<string, unknown> {
    const aus: Record<string, unknown> = {};
    for (const [schluessel, wert] of Object.entries(roh)) {
        aus[schluessel] = typeof wert !== 'string'
            ? wert
            : ZAHLEN.has(schluessel)
                ? alsZahl(wert)
                : WAHRHEITSWERTE.has(schluessel)
                    ? alsWahrheitswert(wert)
                    : wert;
    }
    return aus;
}

/** Suchparameter einer URL in eine ungeprüfte Abfrage übersetzen. */
export function ausSuchparametern(parameter: URLSearchParams): Record<string, unknown> {
    return normalisiereTextwerte(Object.fromEntries(parameter));
}

/**
 * Untergrenze, unter der ein Jahresbrutto auffällig klein ist. Eingabe-
 * plausibilität, kein Rechtswert: Es soll auffallen, wenn "60.000" als 60
 * ankommt (z. B. als JSON-Zahl 60.000). Gerechnet wird trotzdem.
 */
export const PLAUSIBILITAET_MIN_BRUTTO_JAHR = 1_200;

export const KLEINER_BETRAG_HINWEIS =
    'Sehr kleiner Betrag – war 60.000 gemeint? Dann als 60000 übergeben (ohne Tausendertrennzeichen).';

/** Abfrage auf die Eingabe des Rechenkerns abbilden. */
export function zuEingabe(a: NettoAbfrage): RechnerEingabe {
    return {
        bruttoJahr: a.bruttoJahr ?? runden((a.bruttoMonat ?? 0) * 12, 2),
        steuerklasse: a.steuerklasse,
        bundesland: a.bundesland,
        kirchensteuer: a.kirchensteuer,
        alter: a.alter,
        kinderfreibetraege: a.kinderfreibetraege,
        kinderFuerPflege: a.kinderUnter25,
        hatKinder: a.hatKinder ?? (a.kinderUnter25 > 0 || a.kinderfreibetraege > 0),
        // Wer einen eigenen Satz angibt, will ihn auch im Szenario verwendet sehen.
        eigenerZusatzbeitrag: a.kvZusatzProzent !== undefined,
        krankenversicherung: a.krankenversicherung,
        kvZusatzProzent: a.kvZusatzProzent ?? ZUSATZBEITRAG_DURCHSCHNITT_PROZENT,
        pkvMonatsbeitrag: a.pkvMonatsbeitrag,
        pkvArbeitgeberzuschussMonat: a.krankenversicherung === 'privat' ? 'maximal' : undefined,
        jahresfreibetrag: a.jahresfreibetrag,
        sonstigeBezuege: a.bonus,
        szenarioId: a.rechtsstand,
        faktor: a.faktor,
        geldwerterVorteilMonat: a.geldwerterVorteil,
        rentenversicherungspflichtig: a.rentenversichert,
        arbeitslosenversicherungspflichtig: a.arbeitslosenversichert,
        regelaltersgrenzeErreicht: a.regelaltersgrenzeErreicht,
        vollrente: a.vollrente,
        aktivrente: a.aktivrente,
        minijobRvBefreiung: a.minijobRvBefreiung,
    };
}

const BUNDESLAND_NAME: Record<(typeof BUNDESLAENDER)[number], string> = {
    BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg',
    HB: 'Bremen', HH: 'Hamburg', HE: 'Hessen', MV: 'Mecklenburg-Vorpommern',
    NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen', RP: 'Rheinland-Pfalz',
    SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt',
    SH: 'Schleswig-Holstein', TH: 'Thüringen',
};

export const STEUERKLASSE_ROEMISCH = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'] as const;

export function euro(betrag: number, nachkomma = 2): string {
    return new Intl.NumberFormat('de-DE', {
        style: 'currency',
        currency: 'EUR',
        minimumFractionDigits: nachkomma,
        maximumFractionDigits: nachkomma,
    }).format(betrag);
}

function prozent(wert: number): string {
    return `${wert.toLocaleString('de-DE', { maximumFractionDigits: 2 })} %`;
}

/** Die Annahmen einer Eingabe in einem Satz - für Antworten, Tabelle und llms.txt. */
export function annahmenText(e: RechnerEingabe): string {
    // Szenarien setzen einen eigenen Zusatzbeitrag, solange kein eigener
    // Kassensatz angegeben ist (siehe berechneRoh in rechner.ts).
    const szenarioZusatz = rechtsstandFuer(e.szenarioId ?? RECHTSSTAND_GELTEND.id).svUeberschreibungen?.kvZusatz;
    const zusatz = szenarioZusatz !== undefined && !e.eigenerZusatzbeitrag
        ? `${prozent(runden(szenarioZusatz * 100, 3))} Zusatzbeitrag laut Szenario`
        : `${prozent(e.kvZusatzProzent)} Zusatzbeitrag`;
    const teile = [
        BUNDESLAND_NAME[e.bundesland as keyof typeof BUNDESLAND_NAME] ?? e.bundesland,
        e.kirchensteuer ? 'mit Kirchensteuer' : 'ohne Kirchensteuer',
        e.krankenversicherung === 'privat'
            ? `privat krankenversichert (${euro(e.pkvMonatsbeitrag ?? 0)} im Monat, Arbeitgeberzuschuss in Höchsthöhe)`
            : `gesetzlich krankenversichert mit ${zusatz}`,
        `${e.alter} Jahre`,
        e.hatKinder
            ? `Elternteil, ${e.kinderFuerPflege} ${e.kinderFuerPflege === 1 ? 'Kind' : 'Kinder'} unter 25, ` +
              `Kinderfreibetragszähler ${e.kinderfreibetraege.toLocaleString('de-DE')}`
            : 'kinderlos',
    ];
    if (e.jahresfreibetrag) teile.push(`Freibetrag ${euro(e.jahresfreibetrag, 0)} im Jahr`);
    return teile.join(', ');
}

export interface NettoAntwort {
    zusammenfassung: string;
    rechtsstand: {
        id: string;
        bezeichnung: string;
        rechtsstatus: Rechtsstatus;
        rechtsstatusText: string;
        jahr: number;
        /** false bei jedem Szenario: dann ist das Ergebnis keine geltende Rechtslage. */
        geltendesRecht: boolean;
    };
    /** Die tatsächlich verwendete Eingabe einschließlich aller Standardwerte. */
    eingabe: RechnerEingabe;
    annahmen: string;
    brutto: { jahr: number; monat: number };
    netto: { jahr: number; monat: number };
    /** Vollständiges Ergebnis. Beträge in Euro pro Jahr, Quoten in Prozent. */
    ergebnis: RechnerErgebnis;
    hinweise: string[];
    nichtModelliert: string[];
    methode: string;
    quelle: string;
}

/** Eine geprüfte Abfrage berechnen und für Agenten aufbereiten. */
export function beantworte(a: NettoAbfrage): NettoAntwort {
    const eingabe = zuEingabe(a);
    const ergebnis = berechne(eingabe);
    const stand = rechtsstandFuer(ergebnis.rechtsstand.id);
    const geltend = stand.rechtsstatus === 'geltendes_recht';
    const uebergang = stand.jahr > PAP_META.jahr ? ' Er gilt bis zur Bekanntmachung des neuen Plans vorläufig weiter.' : '';
    const bonus = eingabe.sonstigeBezuege ?? 0;

    const rahmen = geltend
        ? `nach geltendem Recht ${stand.jahr}`
        : `im Szenario „${stand.bezeichnung}“ (${RECHTSSTATUS_LABEL[stand.rechtsstatus]}, kein geltendes Recht)`;

    const zusammenfassung =
        `Bei ${euro(eingabe.bruttoJahr)} Jahresbrutto (${euro(eingabe.bruttoJahr / 12)} im Monat)` +
        (bonus > 0 ? ` zuzüglich ${euro(bonus)} Einmalzahlung im Dezember` : '') +
        ` bleiben ${rahmen} in Steuerklasse ${STEUERKLASSE_ROEMISCH[eingabe.steuerklasse]} ` +
        `${euro(ergebnis.netto.jahr)} netto im Jahr, das sind ${euro(ergebnis.netto.monat)} im Monat` +
        (bonus > 0 ? ' im Jahresdurchschnitt' : '') +
        `. Abzüge: ${euro(ergebnis.steuern.summe)} Steuern und ${euro(ergebnis.sozialabgaben.summe)} ` +
        `Sozialabgaben, Abgabenquote ${prozent(ergebnis.quoten.abgabenquote)}. ` +
        `Annahmen: ${annahmenText(eingabe)}.`;

    return {
        zusammenfassung,
        rechtsstand: {
            id: stand.id,
            bezeichnung: stand.bezeichnung,
            rechtsstatus: stand.rechtsstatus,
            rechtsstatusText: RECHTSSTATUS_LABEL[stand.rechtsstatus],
            jahr: stand.jahr,
            geltendesRecht: geltend,
        },
        eingabe,
        annahmen: annahmenText(eingabe),
        brutto: { jahr: ergebnis.brutto, monat: runden(ergebnis.brutto / 12, 2) },
        netto: ergebnis.netto,
        ergebnis,
        hinweise: [
            ...(eingabe.bruttoJahr < PLAUSIBILITAET_MIN_BRUTTO_JAHR ? [KLEINER_BETRAG_HINWEIS] : []),
            ...ergebnis.hinweise,
            'Abgebildet ist der laufende Lohnsteuerabzug. Die endgültige Steuer ergibt sich erst aus der Einkommensteuerveranlagung.',
            'Keine Steuerberatung.',
        ],
        nichtModelliert: stand.nichtModelliert,
        methode:
            `Lohnsteuer, Solidaritätszuschlag und Kirchensteuer nach dem amtlichen Programmablaufplan ` +
            `${PAP_META.jahr} des Bundesfinanzministeriums (Version ${PAP_META.version}), automatisch ` +
            `gegen die amtlichen Prüftabellen getestet.${uebergang} Sozialabgaben nach den Rechengrößen des Rechtsstands.`,
        quelle: SEITE.url,
    };
}

export type Pruefergebnis =
    | { ok: true; antwort: NettoAntwort }
    | { ok: false; fehler: string; details: unknown };

/**
 * Ungeprüfte Eingabe validieren und berechnen. Prüft zweimal: erst die
 * Agentenabfrage, dann die abgebildete Eingabe gegen das Schema des
 * Rechenkerns - dort liegen die fachlichen Einschränkungen (Bonus bei
 * Midijobs, fehlender PKV-Beitrag).
 */
export function pruefeUndBeantworte(roh: unknown): Pruefergebnis {
    const abfrage = NettoAbfrageSchema.safeParse(roh);
    if (!abfrage.success) {
        return { ok: false, fehler: 'Ungültige Eingabe', details: z.flattenError(abfrage.error) };
    }
    const fachlich = RechnerEingabeSchema.safeParse(zuEingabe(abfrage.data));
    if (!fachlich.success) {
        return { ok: false, fehler: 'Fall nicht modelliert', details: z.flattenError(fachlich.error) };
    }
    return { ok: true, antwort: beantworte(abfrage.data) };
}

/**
 * Musterfall mit allen Standardwerten der Abfrage. Grundlage der
 * Netto-Tabelle und der Beispielwerte in llms.txt - damit sagen Tabelle,
 * Schnittstelle und Agentenbeschreibung für dieselbe Eingabe dasselbe.
 */
export function musterfall(bruttoMonat: number, steuerklasse: number): NettoAntwort {
    return beantworte(NettoAbfrageSchema.parse({ bruttoMonat, steuerklasse }));
}

/** Monatsbruttostufen der Netto-Tabelle. Gestaltungswahl, kein Rechtswert. */
export const TABELLEN_STUFEN_MONAT = [
    1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000, 7000, 8000, 9000, 10000,
] as const;

/**
 * Steuerklassen der Tabelle. IV rechnet bei gleicher Eingabe wie I; II setzt
 * ein Kind voraus und passt nicht zum kinderlosen Musterfall.
 */
export const TABELLEN_STEUERKLASSEN = [1, 3, 5, 6] as const;

export const ZAHLENFORMAT_HINWEIS =
    'Zahlen ohne Tausendertrennzeichen und mit Punkt als Dezimaltrennzeichen angeben, ' +
    'z. B. bruttoJahr=60000 oder bruttoMonat=4000.50.';

/** Beispielaufruf für Dokumentation und Fehlermeldungen. */
export const BEISPIEL_PFAD = '/api/brutto-netto?bruttoMonat=4000&steuerklasse=1&bundesland=NW';
export const BEISPIEL_URL = absolut(BEISPIEL_PFAD);
