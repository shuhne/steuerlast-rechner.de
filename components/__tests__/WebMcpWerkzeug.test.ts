import { describe, expect, it } from 'vitest';
import { berechne } from '../../lib/tax';
import { werkzeugAnmelden, WERKZEUG_NAME, type ModelContext } from '../WebMcpWerkzeug';

type Werkzeug = Parameters<ModelContext['registerTool']>[0];

function attrappe() {
    const erfasst: { werkzeug?: Werkzeug; signal?: AbortSignal } = {};
    const kontext: ModelContext = {
        registerTool: (werkzeug, optionen) => {
            erfasst.werkzeug = werkzeug;
            erfasst.signal = optionen?.signal;
        },
    };
    return { kontext, erfasst };
}

describe('WebMCP-Werkzeug', () => {
    it('meldet ein lesendes Werkzeug mit Eingabeschema an und rechnet wie berechne()', async () => {
        const { kontext, erfasst } = attrappe();
        const abbruch = new AbortController();
        await werkzeugAnmelden(kontext, abbruch.signal);

        const w = erfasst.werkzeug!;
        expect(w.name).toBe(WERKZEUG_NAME);
        expect(w.annotations?.readOnlyHint).toBe(true);
        expect(erfasst.signal).toBe(abbruch.signal);
        expect(Object.keys((w.inputSchema as { properties: object }).properties)).toContain('bruttoMonat');

        const antwort = JSON.parse(await w.execute({ bruttoMonat: 5000 }));
        expect(antwort.ok).toBe(true);
        expect(antwort.antwort.netto).toEqual(
            berechne({
                bruttoJahr: 60000, steuerklasse: 1, bundesland: 'BE', kirchensteuer: false, alter: 30,
                kinderfreibetraege: 0, kinderFuerPflege: 0, krankenversicherung: 'gesetzlich', kvZusatzProzent: 2.9,
            }).netto
        );
    });

    it('gibt Agenten bei falscher Eingabe eine Fehlermeldung statt einer Ausnahme', async () => {
        const { kontext, erfasst } = attrappe();
        await werkzeugAnmelden(kontext, new AbortController().signal);
        const antwort = JSON.parse(await erfasst.werkzeug!.execute({ bruttoJahr: 60000, steuerklase: 1 }));
        expect(antwort.ok).toBe(false);
    });

    it('meldet nichts an, wenn die Seite vor dem Nachladen verlassen wurde', async () => {
        const { kontext, erfasst } = attrappe();
        const abbruch = new AbortController();
        abbruch.abort();
        await werkzeugAnmelden(kontext, abbruch.signal);
        expect(erfasst.werkzeug).toBeUndefined();
    });

    it('unterstützt die frühe Fassung mit unregister()', async () => {
        let abgemeldet = false;
        const kontext: ModelContext = { registerTool: () => ({ unregister: () => { abgemeldet = true; } }) };
        const abmelden = await werkzeugAnmelden(kontext, new AbortController().signal);
        abmelden?.();
        expect(abgemeldet).toBe(true);
    });
});
