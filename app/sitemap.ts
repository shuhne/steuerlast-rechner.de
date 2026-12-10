import { MetadataRoute } from 'next';
import { absolut } from '../lib/seite';
import { indexierbareSeiten, letzteAenderung } from '../lib/seiten';

/**
 * Wird beim Build statisch erzeugt. Seiten und Prioritäten stehen im Register
 * `lib/seiten.ts`; `lastModified` ist das spätere Datum aus Seiten-Stand und
 * Rechtsstand - nie das Build-Datum, das dem Crawler nichts über den Inhalt
 * sagt. Das Impressum steht auf noindex und fehlt deshalb.
 */
export default function sitemap(): MetadataRoute.Sitemap {
    return indexierbareSeiten().map((s) => ({
        url: absolut(s.pfad),
        lastModified: letzteAenderung(s.pfad),
        changeFrequency: s.changeFrequency,
        priority: s.priority,
    }));
}
