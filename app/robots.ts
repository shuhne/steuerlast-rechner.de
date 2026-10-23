import { MetadataRoute } from 'next';
import { absolut } from '../lib/seite';

/**
 * Alles ist für alle Crawler freigegeben - ausdrücklich auch für KI-Crawler
 * und nutzerausgelöste Abrufe von Agenten (GPTBot, OAI-SearchBot,
 * ChatGPT-User, ClaudeBot, Claude-SearchBot, Claude-User, PerplexityBot,
 * Google-Extended ...). Einzelne Gruppen je Bot wären wirkungsgleich, aber
 * jede eigene Gruppe ersetzt die `*`-Regeln vollständig und müsste künftige
 * Sperren doppelt pflegen.
 *
 * /api/ ist bewusst NICHT gesperrt: Agenten wie Claude-User beachten
 * robots.txt und könnten die Rechenschnittstelle sonst nicht aufrufen. Gegen
 * eine Indexierung der API-Antworten sorgt der Header `X-Robots-Tag: noindex`
 * in den Routen selbst.
 */
export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: '*',
            allow: '/',
        },
        sitemap: absolut('/sitemap.xml'),
    };
}
