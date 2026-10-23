import React from 'react';
import type { Metadata } from 'next';
import { FAQClient } from '../../components/FAQClient';
import { SEITE } from '../../lib/seite';
import { StructuredData } from '../../components/StructuredData';
import { FAQ_ITEMS } from '../../data/faq';

export const metadata: Metadata = {
    title: 'Häufige Fragen (FAQ)',
    description: 'Antworten zu Steuerklassen, Sozialabgaben 2026, Grenzabgabenquote, Teilzeit und der Berechnung des Netto-Gehalts – mit Quellen.',
    alternates: {
        canonical: '/faq',
    },
    openGraph: {
        title: 'Häufige Fragen zum Brutto-Netto-Rechner',
        description: 'Steuerklassen, Sozialabgaben 2026, Grenzabgabenquote und Teilzeit – mit Quellen.',
        url: '/faq',
        siteName: SEITE.name,
        locale: 'de_DE',
        type: 'website',
    },
};

export default function FAQPage() {
    const faqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": FAQ_ITEMS.map(item => ({
            "@type": "Question",
            "name": item.question,
            "acceptedAnswer": {
                "@type": "Answer",
                "text": item.answer
            }
        }))
    };

    return (
        <>
            <StructuredData data={faqSchema} />
            <FAQClient />
        </>
    );
}
