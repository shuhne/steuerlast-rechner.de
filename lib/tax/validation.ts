import { z } from 'zod';
import { bonusModellUnterstuetzt, eingabeFehlerFuer } from './rechner';
import { RECHTSSTAENDE } from './parameter/rechtsstaende';

/**
 * Eingabevalidierung fuer die oeffentliche API.
 *
 * Die Oberflaeche rechnet seit dem Umbau lokal im Browser; die API-Routen
 * bleiben als dokumentierte oeffentliche Schnittstelle bestehen.
 */

export const BUNDESLAENDER = [
    'BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV',
    'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH',
] as const;

const szenarioIds = RECHTSSTAENDE.map((r) => r.id) as [string, ...string[]];

export const RechnerEingabeSchema = z.object({
    bruttoJahr: z.number().min(0).max(10_000_000),
    steuerklasse: z.number().int().min(1).max(6),
    bundesland: z.enum(BUNDESLAENDER),
    kirchensteuer: z.boolean(),
    kirchensteuerKappungProzent: z.number().min(0).max(10).nullable().optional(),
    alter: z.number().int().min(14).max(120),
    kinderfreibetraege: z.number().min(0).max(20),
    kinderFuerPflege: z.number().int().min(0).max(20),
    hatKinder: z.boolean().optional(),
    eigenerZusatzbeitrag: z.boolean().optional(),
    krankenversicherung: z.enum(['gesetzlich', 'privat']),
    kvZusatzProzent: z.number().min(0).max(15),
    pkvMonatsbeitrag: z.number().min(0).max(10_000).optional(),
    pkvArbeitgeberzuschussMonat: z
        .union([z.number().min(0).max(10_000), z.literal('maximal')])
        .optional(),
    jahresfreibetrag: z.number().min(0).max(1_000_000).optional(),
    sonstigeBezuege: z.number().min(0).max(10_000_000).optional(),
    rentenversicherungspflichtig: z.boolean().optional(),
    arbeitslosenversicherungspflichtig: z.boolean().optional(),
    faktor: z.number().gt(0).lt(1).optional(),
    geldwerterVorteilMonat: z.number().min(0).max(100_000).optional(),
    regelaltersgrenzeErreicht: z.boolean().optional(),
    vollrente: z.boolean().optional(),
    aktivrente: z.boolean().optional(),
    minijobRvBefreiung: z.boolean().optional(),
    szenarioId: z.enum(szenarioIds).nullable().optional(),
}).refine(bonusModellUnterstuetzt, { message: 'Bonus bei Mini- und Midijobs ist nicht modelliert.', path: ['sonstigeBezuege'] })
.superRefine((e, ctx) => {
    if (!bonusModellUnterstuetzt(e)) return;
    const fehler = eingabeFehlerFuer(e);
    if (fehler) ctx.addIssue({ code: 'custom', message: fehler });
})
.refine((e) => e.krankenversicherung !== 'privat' || (e.pkvMonatsbeitrag ?? 0) > 0, { message: 'PKV-Beitrag fehlt.', path: ['pkvMonatsbeitrag'] });

export const Eingabe1958Schema = z.object({
    bruttoJahrEur: z.number().min(0).max(10_000_000),
    bereinigung: z.enum(['lohn', 'preis']),
    veranlagung: z.enum(['einzel', 'zusammen']),
    kirchensteuer: z.boolean(),
    bundesland: z.enum(BUNDESLAENDER),
});

/**
 * Anfrage an POST /api/calculate. Liegt hier statt in der Route, damit die
 * OpenAPI-Beschreibung dasselbe Schema ausgibt, das die Route prüft.
 */
export const RechenAnfrageSchema = z.discriminatedUnion('modus', [
    z.object({
        modus: z.literal('aktuell'),
        eingabe: RechnerEingabeSchema,
        analysen: z
            .object({
                teilzeit: z.object({ wochenstunden: z.number().min(1).max(80) }).optional(),
                kurve: z.boolean().optional(),
            })
            .optional(),
    }),
    z.object({ modus: z.literal('historisch'), eingabe: Eingabe1958Schema }),
]);

export type ValidierteEingabe = z.infer<typeof RechnerEingabeSchema>;
