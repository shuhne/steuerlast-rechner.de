import React from 'react';
import type { Metadata } from 'next';
import { FAQClient } from '../../components/FAQClient';
import { StructuredData } from '../../components/StructuredData';
import { metadatenFuer } from '../../lib/seiten';

export const metadata: Metadata = metadatenFuer('/faq');

export default function FAQPage() {
    // WebPage, Brotkrumen und FAQPage erzeugt lib/strukturierte-daten.ts.
    return (
        <>
            <StructuredData pfad="/faq" />
            <FAQClient />
        </>
    );
}
