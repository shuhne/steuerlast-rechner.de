import { NextRequest, NextResponse } from 'next/server';
import { berechne, berechne1958, teilzeitanalyse, gehaltskurve } from '../../../lib/tax';
import { RechenAnfrageSchema } from '../../../lib/tax/validation';
import { OFFENE_KOEPFE, vorabanfrage } from '../../../lib/schnittstelle/http';

/**
 * Oeffentliche Rechen-API.
 *
 * Die Oberflaeche selbst nutzt diese Route NICHT mehr: Sie rechnet seit dem
 * Umbau vollstaendig im Browser, damit keine Gehaltsdaten das Geraet
 * verlassen. Die Route bleibt als dokumentierte Schnittstelle fuer Dritte
 * bestehen. Fuer Agenten, die nur URLs abrufen koennen, gibt es zusaetzlich
 * GET /api/brutto-netto; beide sind in /openapi.json beschrieben.
 */

export function OPTIONS() {
    return vorabanfrage();
}

export async function POST(request: NextRequest) {
    try {
        const parsed = RechenAnfrageSchema.safeParse(await request.json());
        if (!parsed.success) {
            return NextResponse.json(
                { fehler: 'Ungültige Eingabe', details: parsed.error.flatten() },
                { status: 400, headers: OFFENE_KOEPFE }
            );
        }

        if (parsed.data.modus === 'historisch') {
            return NextResponse.json(berechne1958(parsed.data.eingabe), { headers: OFFENE_KOEPFE });
        }

        const eingabe = parsed.data.eingabe;
        const ergebnis = berechne(eingabe);
        const analysen = parsed.data.analysen;

        return NextResponse.json(
            {
                ergebnis,
                teilzeit: analysen?.teilzeit
                    ? teilzeitanalyse(eingabe, analysen.teilzeit.wochenstunden)
                    : undefined,
                kurve: analysen?.kurve ? gehaltskurve(eingabe) : undefined,
            },
            { headers: OFFENE_KOEPFE }
        );
    } catch (error) {
        console.error('Berechnungsfehler:', error instanceof Error ? error.message : error);
        return NextResponse.json(
            { fehler: 'Berechnung fehlgeschlagen' },
            { status: 500, headers: OFFENE_KOEPFE }
        );
    }
}
