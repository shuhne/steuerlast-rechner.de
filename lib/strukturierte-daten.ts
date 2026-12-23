import { PAP_META, RECHTSSTAND_GELTEND } from './tax';
import { SEITE, absolut } from './seite';
import { amtlicheQuellen } from './herkunft';
import { brotkrumen, letzteAenderung, seite } from './seiten';
import { STEUERKLASSE_ROEMISCH, TABELLEN_STEUERKLASSEN, TABELLEN_STUFEN_MONAT } from './schnittstelle/nettoabfrage';
import { FAQ_ITEMS } from '../data/faq';
import { antwortsatz, frage, stufeAusPfad, stufenDaten } from './stufen';
import { themenFaq } from './themen';

/**
 * Strukturierte Daten (JSON-LD) für jede Seite, an einer Stelle erzeugt.
 *
 * Jede Seite bekommt denselben Grundgraphen (WebSite, Betreiber, Anwendung)
 * und dazu ihre eigenen Knoten: WebPage mit `dateModified` wie in der Sitemap,
 * BreadcrumbList auf Unterseiten und, wo es passt, FAQPage oder Dataset.
 * Alles nur aus festen, vertrauenswürdigen Werten - nie aus Nutzereingaben.
 *
 * Der Betreiber ist laut Impressum eine natürliche Person und wird deshalb als
 * `Person` ausgewiesen, nicht als erfundene Organisation.
 */

type Knoten = Record<string, unknown>;

const ID = {
    website: absolut('/#website'),
    betreiber: absolut('/#betreiber'),
    rechner: absolut('/#rechner'),
};

function seitenId(pfad: string): string {
    return `${absolut(pfad)}#webseite`;
}

function quellenKnoten() {
    return amtlicheQuellen().map((q) => ({
        '@type': 'CreativeWork',
        name: q.titel,
        url: q.url,
        publisher: { '@type': 'Organization', name: q.herausgeber },
    }));
}

function grundKnoten(): Knoten[] {
    return [
        {
            '@type': 'WebSite',
            '@id': ID.website,
            url: SEITE.url,
            name: SEITE.name,
            inLanguage: SEITE.sprache,
            publisher: { '@id': ID.betreiber },
        },
        {
            '@type': 'Person',
            '@id': ID.betreiber,
            name: SEITE.betreiber.name,
            url: SEITE.betreiber.url,
            sameAs: [SEITE.quellcode],
        },
        {
            '@type': 'WebApplication',
            '@id': ID.rechner,
            name: `Brutto-Netto-Rechner ${RECHTSSTAND_GELTEND.jahr}`,
            url: SEITE.url,
            applicationCategory: 'FinanceApplication',
            operatingSystem: 'Web',
            inLanguage: SEITE.sprache,
            isAccessibleForFree: true,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
            author: { '@id': ID.betreiber },
            publisher: { '@id': ID.betreiber },
            featureList: [
                `Lohnsteuer nach dem amtlichen Programmablaufplan ${PAP_META.jahr} des BMF`,
                'Sozialabgaben mit Arbeitgeberanteilen',
                'Teilzeitanalyse und Grenzabgabenquote',
                'Szenarien künftiger Beitragssätze mit ausgewiesenem Rechtsstatus',
                'Öffentliche Rechenschnittstelle (OpenAPI) für Software-Agenten',
            ],
            description: `Kostenloser Brutto-Netto-Rechner für ${RECHTSSTAND_GELTEND.jahr}. Die Lohnsteuer folgt dem amtlichen Programmablaufplan ${PAP_META.jahr} des Bundesfinanzministeriums (für ${RECHTSSTAND_GELTEND.jahr} vorläufig weiter gültig) und wird gegen die amtlichen Prüftabellen getestet.`,
            isBasedOn: quellenKnoten(),
            sameAs: [SEITE.quellcode],
        },
    ];
}

function webPage(pfad: string): Knoten {
    const s = seite(pfad);
    const quellen = quellenKnoten();
    return {
        '@type': 'WebPage',
        '@id': seitenId(pfad),
        url: absolut(pfad),
        name: s.titel,
        description: s.beschreibung,
        inLanguage: SEITE.sprache,
        isPartOf: { '@id': ID.website },
        dateModified: letzteAenderung(pfad),
        about: pfad === '/' ? { '@id': ID.rechner } : { '@type': 'Thing', name: s.thema },
        isBasedOn: quellen,
        citation: quellen,
        author: { '@id': ID.betreiber },
        publisher: { '@id': ID.betreiber },
        ...(s.eltern ? { breadcrumb: { '@id': `${absolut(pfad)}#brotkrumen` } } : {}),
        ...(pfad === '/' ? { mainEntity: { '@id': ID.rechner } } : {}),
    };
}

function brotkrumenListe(pfad: string): Knoten {
    return {
        '@type': 'BreadcrumbList',
        '@id': `${absolut(pfad)}#brotkrumen`,
        itemListElement: brotkrumen(pfad).map((s, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: s.titel,
            item: absolut(s.pfad),
        })),
    };
}

function faqKnoten(pfad: string, items: Array<{ question: string; answer: string }>): Knoten {
    return {
        '@type': 'FAQPage',
        '@id': `${absolut(pfad)}#fragen`,
        mainEntityOfPage: { '@id': seitenId(pfad) },
        mainEntity: items.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
    };
}

function faqSeite(pfad: string): Knoten {
    return faqKnoten(pfad, FAQ_ITEMS);
}

/** FAQPage einer Themenseite: dieselben Fragen wie sichtbar, aus `lib/themen.ts`. */
function themenFaqSeite(pfad: string): Knoten {
    return faqKnoten(pfad, themenFaq(pfad));
}

function datensatz(pfad: string): Knoten {
    const jahr = RECHTSSTAND_GELTEND.jahr;
    const klassen = TABELLEN_STEUERKLASSEN.map((k) => STEUERKLASSE_ROEMISCH[k]).join(', ');
    const [von, bis] = [TABELLEN_STUFEN_MONAT[0], TABELLEN_STUFEN_MONAT[TABELLEN_STUFEN_MONAT.length - 1]];
    return {
        '@type': 'Dataset',
        '@id': `${absolut(pfad)}#datensatz`,
        name: `Brutto-Netto-Tabelle ${jahr}`,
        description:
            `Monatsnetto für Monatsbrutto von ${von} bis ${bis} Euro in den Steuerklassen ${klassen}, ` +
            `berechnet nach dem amtlichen Programmablaufplan ${PAP_META.jahr} des Bundesfinanzministeriums (vorläufig weiter gültig) und den ` +
            `Sozialversicherungs-Rechengrößen ${jahr}, mit allen Annahmen.`,
        url: absolut(pfad),
        inLanguage: SEITE.sprache,
        temporalCoverage: `${jahr}-01-01/${jahr}-12-31`,
        spatialCoverage: {
            '@type': 'Place',
            name: 'Deutschland',
            address: { '@type': 'PostalAddress', addressCountry: 'DE' },
        },
        variableMeasured: [
            { '@type': 'PropertyValue', name: 'Monatsbrutto', unitText: 'EUR je Monat' },
            { '@type': 'PropertyValue', name: 'Monatsnetto je Steuerklasse', unitText: 'EUR je Monat' },
            { '@type': 'PropertyValue', name: 'Lohnsteuer, Solidaritätszuschlag und Sozialabgaben', unitText: 'EUR je Monat' },
        ],
        creator: { '@id': ID.betreiber },
        isBasedOn: quellenKnoten(),
        dateModified: letzteAenderung(pfad),
        isAccessibleForFree: true,
        distribution: [
            { '@type': 'DataDownload', encodingFormat: 'text/html', contentUrl: absolut(pfad) },
            { '@type': 'DataDownload', encodingFormat: 'text/plain', contentUrl: absolut('/llms.txt') },
        ],
        // `license` verweist auf die Nutzungserklärung der Seite (Impressum, „Urheberrecht und
        // Nutzung“: Tabellen dürfen mit Quellenangabe und Link zitiert werden). Das ist eine
        // URL auf ein Dokument, das die Bedingungen nennt - schema.org erlaubt das ausdrücklich.
        // Bewusst kein SPDX-/Creative-Commons-Link: eine solche Lizenz hat niemand erklärt,
        // und im Repository liegt keine LICENSE-Datei für die Daten.
        license: absolut('/impressum#nutzung'),
        usageInfo: absolut('/llms.txt#nutzung'),
    };
}

/** Gehaltsstufen-Seite: genau die Frage der Seite mit dem Antwortsatz als Antwort. */
function stufenFrage(pfad: string): Knoten {
    const s = stufeAusPfad(pfad);
    if (!s) throw new Error(`Keine Gehaltsstufe für ${pfad}`);
    return {
        '@type': 'FAQPage',
        '@id': `${absolut(pfad)}#fragen`,
        mainEntityOfPage: { '@id': seitenId(pfad) },
        mainEntity: [
            {
                '@type': 'Question',
                name: frage(s),
                acceptedAnswer: { '@type': 'Answer', text: antwortsatz(stufenDaten(s)) },
            },
        ],
    };
}

/** Zusatzknoten einzelner Seiten; neue Seitenarten tragen sich hier ein. */
const ZUSATZ: Record<string, (pfad: string) => Knoten> = {
    '/faq': faqSeite,
    '/brutto-netto-tabelle': datensatz,
    '/teilzeit': themenFaqSeite,
    '/steuerklassen-paare': themenFaqSeite,
    '/midijob': themenFaqSeite,
    '/2027': themenFaqSeite,
};

/** JSON-LD-Dokument einer Seite des Registers. */
export function seitenGraph(pfad: string): { '@context': string; '@graph': Knoten[] } {
    const knoten = [...grundKnoten(), webPage(pfad)];
    if (seite(pfad).eltern) knoten.push(brotkrumenListe(pfad));
    const zusatz = ZUSATZ[pfad] ?? (stufeAusPfad(pfad) ? stufenFrage : undefined);
    if (zusatz) knoten.push(zusatz(pfad));
    return { '@context': 'https://schema.org', '@graph': knoten };
}
