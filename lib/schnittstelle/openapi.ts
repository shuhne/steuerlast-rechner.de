import { z } from 'zod';
import { PAP_META, RECHTSSTAND_GELTEND } from '../tax';
import { RechenAnfrageSchema } from '../tax/validation';
import { SEITE, absolut } from '../seite';
import { beantworte, NETTO_ABFRAGE_JSON_SCHEMA, NettoAbfrageSchema } from './nettoabfrage';

/**
 * OpenAPI-Beschreibung der öffentlichen Schnittstellen.
 *
 * Wird aus denselben Zod-Schemata erzeugt, mit denen die Routen prüfen. Eine
 * Beschreibung, die von Hand gepflegt wird, weicht irgendwann von der
 * Prüfung ab - und ein Agent, der der Beschreibung folgt, bekommt dann 400.
 *
 * Das Antwortbeispiel ist eine echte Berechnung, keine abgeschriebene Zahl.
 */
export function openApiDokument() {
    const { properties } = NETTO_ABFRAGE_JSON_SCHEMA;
    const abfrageParameter = Object.entries(properties).map(([name, schema]) => {
        const { description, ...rest } = schema;
        return { name, in: 'query', required: false, description, schema: rest };
    });

    const beispiel = beantworte(NettoAbfrageSchema.parse({ bruttoMonat: 4000 }));
    const fehler = {
        description: 'Ungültige oder nicht modellierte Eingabe. Die Antwort nennt das betroffene Feld und einen Beispielaufruf.',
        content: { 'application/json': { schema: { type: 'object' } } },
    };
    const zuViele = {
        description: 'Zu viele Anfragen. Nach der in Retry-After genannten Zahl von Sekunden erneut versuchen.',
    };

    return {
        openapi: '3.1.0',
        info: {
            title: `Brutto-Netto-Rechner ${RECHTSSTAND_GELTEND.jahr}`,
            version: `${RECHTSSTAND_GELTEND.jahr}.${PAP_META.version}`,
            description:
                `Berechnet das Nettogehalt in Deutschland. Die Lohnsteuer folgt dem amtlichen ` +
                `Programmablaufplan ${PAP_META.jahr} des Bundesfinanzministeriums (vorläufig weiter gültig) und wird gegen die ` +
                `amtlichen Prüftabellen getestet. Kostenlos, ohne Anmeldung. Abgebildet ist der ` +
                `laufende Lohnsteuerabzug, keine Einkommensteuerveranlagung. Keine Steuerberatung. ` +
                `Hinweis: Bei GET stehen die Angaben in der URL und können in Zugriffsprotokollen ` +
                `erscheinen; POST /api/calculate vermeidet das.`,
            contact: { name: SEITE.betreiber.name, email: SEITE.kontakt, url: SEITE.url },
        },
        servers: [{ url: SEITE.url }],
        externalDocs: { description: 'Überblick für KI-Agenten', url: absolut('/llms.txt') },
        paths: {
            '/api/brutto-netto': {
                get: {
                    operationId: 'bruttoNettoBerechnen',
                    summary: 'Nettogehalt aus Bruttogehalt berechnen',
                    description:
                        'Mindestens bruttoJahr oder bruttoMonat angeben. Alle übrigen Angaben haben ' +
                        'Standardwerte; die Antwort nennt die verwendeten Annahmen im Feld "annahmen" und ' +
                        'fasst das Ergebnis im Feld "zusammenfassung" in einem Satz zusammen. Bei jedem ' +
                        'Rechtsstand außer dem geltenden Recht ist rechtsstand.geltendesRecht false.',
                    parameters: abfrageParameter,
                    responses: {
                        200: {
                            description: 'Ergebnis. Beträge in Euro; ergebnis.* sind Jahreswerte, Quoten in Prozent.',
                            content: { 'application/json': { schema: { type: 'object' }, example: beispiel } },
                        },
                        400: fehler,
                        429: zuViele,
                    },
                },
            },
            '/api/calculate': {
                post: {
                    operationId: 'berechnungDetailliert',
                    summary: 'Ausführliche Berechnung mit allen Feldern, Teilzeitanalyse und Gehaltskurve',
                    description:
                        'Erwartet die vollständige Eingabe ohne Standardwerte. Modus "historisch" vergleicht ' +
                        'mit dem Steuerrecht von 1958.',
                    requestBody: {
                        required: true,
                        content: {
                            'application/json': {
                                schema: z.toJSONSchema(RechenAnfrageSchema, { io: 'input' }),
                            },
                        },
                    },
                    responses: {
                        200: {
                            description: 'Ergebnis. Beträge in Euro pro Jahr, Quoten in Prozent.',
                            content: { 'application/json': { schema: { type: 'object' } } },
                        },
                        400: fehler,
                        429: zuViele,
                    },
                },
            },
        },
    };
}
