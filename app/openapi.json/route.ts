import { NextResponse } from 'next/server';
import { openApiDokument } from '../../lib/schnittstelle/openapi';
import { OFFENE_KOEPFE } from '../../lib/schnittstelle/http';

/** Beim Build erzeugt; ändert sich nur mit dem Code. */
export const dynamic = 'force-static';

export function GET() {
    // Bewusst application/json statt application/openapi+json: Einige
    // Agenten-Werkzeuge behandeln unbekannte Medientypen als Download.
    return NextResponse.json(openApiDokument(), { headers: OFFENE_KOEPFE });
}
