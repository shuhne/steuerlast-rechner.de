import { MetadataRoute } from 'next';
import { SEITE, absolut } from '../lib/seite';

/**
 * Wird beim Build statisch erzeugt; `lastModified` ist damit der Stand des
 * Deployments. Das Impressum fehlt absichtlich, es steht auf noindex.
 */
export default function sitemap(): MetadataRoute.Sitemap {
    const stand = new Date();

    return [
        {
            url: SEITE.url,
            lastModified: stand,
            changeFrequency: 'weekly',
            priority: 1,
        },
        {
            url: absolut('/brutto-netto-tabelle'),
            lastModified: stand,
            changeFrequency: 'monthly',
            priority: 0.9,
        },
        {
            url: absolut('/faq'),
            lastModified: stand,
            changeFrequency: 'monthly',
            priority: 0.8,
        },
    ];
}
