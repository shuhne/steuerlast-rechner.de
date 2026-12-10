import type { Metadata } from 'next';
import { StructuredData } from '../components/StructuredData';
import { Startseite } from '../components/rechner/Startseite';
import { metadatenFuer } from '../lib/seiten';

export const metadata: Metadata = metadatenFuer('/');

/** Serverseitiger Rahmen: Metadaten und JSON-LD kommen aus dem Seitenregister. */
export default function Home() {
    return (
        <>
            <StructuredData pfad="/" />
            <Startseite />
        </>
    );
}
