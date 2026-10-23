import { llmsText } from '../../lib/schnittstelle/llms';

/** Beim Build erzeugt; ändert sich nur mit dem Code. */
export const dynamic = 'force-static';

export function GET() {
    // text/plain statt text/markdown: wird von allen Abrufwerkzeugen als Text
    // angezeigt statt heruntergeladen.
    return new Response(llmsText(), {
        headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Access-Control-Allow-Origin': '*',
        },
    });
}
