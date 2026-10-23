import { NextRequest, NextResponse } from 'next/server';
import {
    ausSuchparametern,
    BEISPIEL_URL,
    pruefeUndBeantworte,
    ZAHLENFORMAT_HINWEIS,
} from '../../../lib/schnittstelle/nettoabfrage';
import { OFFENE_KOEPFE, vorabanfrage } from '../../../lib/schnittstelle/http';
import { absolut } from '../../../lib/seite';

/**
 * Brutto-Netto per GET, für Agenten.
 *
 * Viele KI-Agenten können Webseiten nur abrufen, aber keine POST-Anfragen mit
 * JSON-Körper senden. Diese Route nimmt deshalb alle Angaben als
 * Suchparameter entgegen, ergänzt dokumentierte Standardwerte und liefert
 * neben den Zahlen einen zitierfähigen Satz samt Annahmen.
 *
 * DATENSCHUTZ
 * Anders als beim POST-Körper stehen die Angaben hier in der URL und können
 * in Zugriffsprotokollen des Hosting-Anbieters und in CDN-Caches landen. Die
 * Oberfläche ruft diese Route nie auf; sie rechnet im Browser.
 *
 * Das Ergebnis hängt nur von der URL und vom Stand des Rechenkerns ab und ist
 * deshalb eine Stunde lang cachebar.
 */

export function OPTIONS() {
    return vorabanfrage();
}

export function GET(request: NextRequest) {
    const parameter = request.nextUrl.searchParams;

    if (parameter.size === 0) {
        return NextResponse.json(
            {
                hilfe: 'Brutto-Netto-Rechner. Mindestens bruttoJahr oder bruttoMonat angeben; alle übrigen Angaben haben Standardwerte.',
                beispiel: BEISPIEL_URL,
                dokumentation: absolut('/openapi.json'),
                ueberblick: absolut('/llms.txt'),
            },
            { status: 400, headers: OFFENE_KOEPFE }
        );
    }

    const ergebnis = pruefeUndBeantworte(ausSuchparametern(parameter));
    if (!ergebnis.ok) {
        return NextResponse.json(
            {
                fehler: ergebnis.fehler,
                details: ergebnis.details,
                zahlenformat: ZAHLENFORMAT_HINWEIS,
                beispiel: BEISPIEL_URL,
                dokumentation: absolut('/openapi.json'),
            },
            { status: 400, headers: OFFENE_KOEPFE }
        );
    }

    return NextResponse.json(ergebnis.antwort, {
        headers: {
            ...OFFENE_KOEPFE,
            'Cache-Control': 'public, max-age=300, s-maxage=3600',
        },
    });
}
