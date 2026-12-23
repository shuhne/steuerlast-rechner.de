'use client';

import React, { useState } from 'react';
import { ArrowDown, Calculator, ChevronDown, ChevronUp, Euro, RotateCcw, Settings2, Trash2 } from 'lucide-react';
import { RECHTSSTAENDE, RECHTSSTAND_GELTEND, RECHTSSTATUS_LABEL, svWerte, SV_GELTEND } from '../../lib/tax';
import { formatEuro, useRechner } from './useRechner';
import {
    alsEingabe, BUNDESLAENDER, einheitenHinweis, parseZahl, prozentFuerStunden, RENTENFRAGEN_AB_ALTER,
} from './zustand';
import { InfoTooltip } from './InfoTooltip';
import { Etikett, Feld, Regler, Auswahlpfeil, ZahlFeld, inputKlasse, auswahlKlasse, ohneSpinner } from './Felder';
import { cn, JA_NEIN, KARTE, PERIODEN, STEUER_HOEHE, Umschalter } from './ui';

const STATUS_FARBE: Record<string, string> = {
    geltendes_recht: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    verkuendet: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
    beschlossen: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    regierungsentwurf: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    referentenentwurf: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    politische_ankuendigung: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    amtliche_projektion: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    eigene_annahme: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export function RechtsstatusChip({ status, klein }: { status: string; klein?: boolean }) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full border font-semibold',
                klein ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs',
                STATUS_FARBE[status] ?? 'bg-slate-700/40 text-slate-300 border-slate-600'
            )}
        >
            {RECHTSSTATUS_LABEL[status as keyof typeof RECHTSSTATUS_LABEL] ?? status}
        </span>
    );
}

type Props = ReturnType<typeof useRechner>;

/** Laienerklaerung je Steuerklasse (§ 38b EStG). */
const STEUERKLASSEN_TEXT: Record<number, string> = {
    1: 'Klasse I: ledig, geschieden oder dauernd getrennt lebend – ohne Anspruch auf eine andere Klasse.',
    2: 'Klasse II: alleinerziehend, mit mindestens einem Kind im Haushalt und ohne weitere erwachsene Person dort. Bringt einen zusätzlichen Entlastungsbetrag.',
    3: 'Klasse III: verheiratet oder verpartnert, meist für die Person mit dem deutlich höheren Gehalt. Die andere Person hat dann Klasse V. Wenig Abzug im Monat, Steuererklärung ist Pflicht.',
    4: 'Klasse IV: verheiratet oder verpartnert, beide werden wie Einzelne besteuert. Passt bei ähnlich hohen Gehältern.',
    5: 'Klasse V: das Gegenstück zu III. Hoher Abzug im Monat; die endgültige Jahressteuer des Paares klärt die Steuererklärung.',
    6: 'Klasse VI: für den zweiten und jeden weiteren Job. Ohne Freibeträge, deshalb der höchste Abzug.',
};

export function EingabePanel(p: Props) {
    const [expertenmodus, setExpertenmodus] = useState(false);
    const sv = svWerte(SV_GELTEND);
    const zusatzUeberschrieben = p.rechtsstand.svUeberschreibungen?.kvZusatz;
    const einheit = p.bruttoFehler ? null : einheitenHinweis(p.z.bruttoEingabe, p.z.periode);

    // Auswahl der Zielstunden in halben Schritten; ein krummer Wert vom Regler
    // wird zusaetzlich angeboten, damit Anzeige und Regler uebereinstimmen.
    const voll = p.z.wochenstunden;
    const stundenOptionen: number[] = [];
    if (Number.isFinite(voll) && voll >= 1 && voll <= 80) {
        for (let h = Math.ceil(voll * 2 - 1) / 2; h >= voll * 0.1 && h > 0; h -= 0.5) stundenOptionen.push(h);
        if (p.z.arbeitszeitProzent !== 100 && !stundenOptionen.includes(p.wochenstundenEffektiv)) {
            stundenOptionen.push(p.wochenstundenEffektiv);
            stundenOptionen.sort((a, b) => b - a);
        }
    }

    return (
        <div className={cn(KARTE.standard, 'druck-aus space-y-4 shadow-xl shadow-slate-950/50')}>
            <div className="flex h-6 items-center justify-between">
                <div className="flex items-center gap-2 text-indigo-400">
                    <Calculator className="h-5 w-5" />
                    <h2 className="text-lg font-semibold text-white">Deine Angaben</h2>
                </div>
                {p.hatEingabe && (
                    <button
                        onClick={p.zuruecksetzen}
                        className="relative rounded p-1 text-slate-400 transition-colors after:absolute after:-inset-2.5 hover:bg-slate-800 hover:text-slate-300"
                        title="Zurücksetzen"
                        aria-label="Alle Eingaben zurücksetzen"
                    >
                        <Trash2 className="h-4 w-4" />
                    </button>
                )}
            </div>

            {/* Der Periodenschalter sitzt rechts neben dem Gehaltsfeld. */}
            <Feld label="Bruttogehalt">
                <div className="flex gap-2">
                    <div className="group relative min-w-0 flex-1">
                        <Euro className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-400" />
                        <input
                            type="text"
                            inputMode="decimal"
                            value={p.z.bruttoEingabe}
                            onChange={(e) => p.setzen('bruttoEingabe', e.target.value)}
                            onBlur={() => {
                                const v = parseZahl(p.z.bruttoEingabe);
                                if (v > 0) p.setzen('bruttoEingabe', alsEingabe(v));
                            }}
                            placeholder="50.000"
                            className={cn(inputKlasse, 'pl-10 font-mono text-xl sm:text-xl')}
                            aria-label={`Bruttogehalt ${p.monatlich ? 'pro Monat' : 'pro Jahr'}`}
                            aria-invalid={!!p.bruttoFehler}
                            aria-describedby={p.bruttoFehler ? 'brutto-fehler' : undefined}
                        />
                    </div>
                    <Umschalter
                        label="Bruttogehalt angeben"
                        optionen={PERIODEN}
                        wert={p.monatlich}
                        setzen={p.setMonatlich}
                    />
                </div>
            </Feld>

            {einheit && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-100">
                    <span>Meintest du {formatEuro(einheit.betrag, Number.isInteger(einheit.betrag) ? 0 : 2)} {einheit.periode === 'monat' ? 'im Monat' : 'im Jahr'}?</span>
                    {/* Wechselt nur die Einheit, die Zahl bleibt - anders als der Umschalter. */}
                    <button
                        type="button"
                        onClick={() => p.setzen('periode', einheit.periode)}
                        className="min-h-9 rounded-md border border-amber-400/50 px-3 font-semibold hover:bg-amber-500/20 focus-visible:outline-2 focus-visible:outline-amber-300"
                    >
                        Ja, {einheit.periode === 'monat' ? 'pro Monat' : 'pro Jahr'}
                    </button>
                </div>
            )}

            {p.bruttoFehler && <p id="brutto-fehler" role="alert" className="text-sm text-rose-300">{p.bruttoFehler}</p>}

            {/* Rechtsstand */}
            {/* Ohne Status-Chip: Der Rechtsstand steht bereits im Namen der
                Auswahl, und bei Szenarien weist die Ergebniskarte deutlich
                genug darauf hin. Ein farbiger Chip an jedem Zustand - auch am
                Normalfall "geltendes Recht" - war visuelles Rauschen. */}
            <Feld label="Rechtsstand" hinweis={p.ansicht === 'historisch' ? 'Historischer Vergleich mit 1958: wahlweise lohn- oder kaufkraftbereinigt. Die Grenzen des Modells stehen im Ergebnis.' : p.rechtsstand.beschreibung}>
                <div className="relative">
                    <select
                        value={p.ansicht === 'historisch' ? 'historisch-1958' : p.z.szenarioId}
                        onChange={(e) => {
                            const historisch = e.target.value === 'historisch-1958';
                            p.setzen('szenarioId', historisch ? RECHTSSTAND_GELTEND.id : e.target.value);
                            p.setAnsicht(historisch ? 'historisch' : 'rechner');
                        }}
                        className={auswahlKlasse}
                        aria-label="Rechtsstand oder Szenario wählen"
                    >
                        {RECHTSSTAENDE.map((r) => (
                            <option key={r.id} value={r.id}>
                                {r.bezeichnung}
                            </option>
                        ))}
                        <option value="historisch-1958">Zeitreise 1958 (historischer Vergleich)</option>
                    </select>
                    <Auswahlpfeil />
                </div>
            </Feld>

            {/* Steuerklasse */}
            <Feld label="Steuerklasse" hinweis={STEUERKLASSEN_TEXT[p.z.steuerklasse]}>
                <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="Steuerklasse">
                    {[1, 2, 3, 4, 5, 6].map((k) => (
                        <button
                            key={k}
                            onClick={() => p.setzen('steuerklasse', k)}
                            aria-pressed={p.z.steuerklasse === k}
                            className={cn(
                                STEUER_HOEHE,
                                'rounded-md border font-mono text-sm font-semibold transition-colors',
                                p.z.steuerklasse === k
                                    ? 'border-indigo-500 bg-indigo-600 text-white'
                                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                            )}
                        >
                            {k}
                        </button>
                    ))}
                </div>
                {p.z.steuerklasse === 2 && !p.z.hatKinder && (
                    <p role="alert" className="mt-2 text-sm text-amber-200">
                        Klasse II gibt es nur für Alleinerziehende. Stelle „Elternteil“ auf „Ja“ oder wähle eine andere Klasse.
                    </p>
                )}
            </Feld>

            {/* Paarweise gruppiert: Ort und Konfession, Person und Umfang,
                Elternstatus und Kinderzahl, Kasse und Beitrag. */}
            <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-4">
                <Feld label="Bundesland">
                    <div className="relative">
                        <select
                            aria-label="Bundesland"
                            value={p.z.bundesland}
                            onChange={(e) => p.setzen('bundesland', e.target.value)}
                            className={auswahlKlasse}
                        >
                            {BUNDESLAENDER.map(([k, n]) => (
                                <option key={k} value={k}>{n}</option>
                            ))}
                        </select>
                        <Auswahlpfeil />
                    </div>
                </Feld>

                <Feld label="Kirchensteuer">
                    <Umschalter
                        label="Kirchensteuer"
                        optionen={JA_NEIN}
                        wert={p.z.kirchensteuer}
                        setzen={(v) => p.setzen('kirchensteuer', v)}
                        className="w-full"
                    />
                </Feld>

                <Feld
                    label="Wochenstunden"
                    hinweis="Grundlage für den Stundenlohn. Trage hier deine heutige Stundenzahl ein. Weniger Stunden rechnest du im Feld daneben durch."
                >
                    <ZahlFeld
                        wert={p.z.wochenstunden}
                        setzen={(v) => p.setzen('wochenstunden', v)}
                        min={1}
                        max={80}
                        schritt={0.5}
                        ariaLabel="Wochenstunden"
                    />
                </Feld>

                <Feld label="Neue Stunden" hinweis="Rechnet Brutto, Netto und Stundenlohn für weniger Wochenstunden durch. Dein eingegebenes Gehalt bleibt stehen. Derselbe Wert wie der Regler „Arbeitszeit“ unter „Weitere Angaben“.">
                    <div className="relative">
                        <select
                            aria-label="Wochenstunden ändern auf"
                            value={p.z.arbeitszeitProzent === 100 ? '' : String(p.wochenstundenEffektiv)}
                            onChange={(e) => p.setzen('arbeitszeitProzent', e.target.value === '' ? 100 : prozentFuerStunden(Number(e.target.value), voll))}
                            className={auswahlKlasse}
                        >
                            <option value="">unverändert</option>
                            {stundenOptionen.map((h) => (
                                <option key={h} value={h}>{h.toLocaleString('de-DE')} h</option>
                            ))}
                        </select>
                        <Auswahlpfeil />
                    </div>
                </Feld>

                <Feld label="Alter" zusatz={p.z.alter > 64 && <Etikett>Altersentlastung</Etikett>}>
                    <ZahlFeld
                        wert={p.z.alter}
                        setzen={(v) => p.setzen('alter', v)}
                        min={14}
                        max={100}
                        ariaLabel="Alter"
                    />
                </Feld>

                <Feld label="Elternteil" hinweis="Für die Pflegeversicherung gilt die Elterneigenschaft lebenslang, auch wenn alle Kinder älter als 25 sind. Steuerliche Kinderfreibeträge sind die separate Angabe daneben.">
                    <Umschalter
                        label="Elterneigenschaft"
                        optionen={JA_NEIN}
                        wert={p.z.hatKinder}
                        setzen={p.setElternteil}
                        className="w-full"
                    />
                </Feld>
                <Feld label="Kinderfreibeträge" hinweis="Steuerlicher Zähler, meist 0,5 je Kind und Elternteil. Unabhängig von den Kindern unter 25 in der Pflegeversicherung. Wirkt auf Solidaritätszuschlag und Kirchensteuer.">
                    <ZahlFeld wert={p.z.kinderfreibetraege} setzen={(v) => p.setzen('kinderfreibetraege', v)} min={0} max={20} schritt={0.5} ariaLabel="Kinderfreibeträge lt. ELStAM" />
                </Feld>

                {p.z.hatKinder && <Feld label="Kinder unter 25" hinweis="Nur ganze Kinder zählen für die Beitragsabschläge der Pflegeversicherung. Sind alle Kinder älter, trage 0 ein; die Elterneigenschaft bleibt bestehen.">
                    <ZahlFeld wert={p.z.kinderUnter25} setzen={(v) => p.setzen('kinderUnter25', v)} min={0} max={20} ariaLabel="Kinder unter 25" />
                </Feld>}

                {/* Beginnt immer in einer neuen Zeile, damit Kasse und Beitrag
                    nebeneinander stehen - auch wenn das Kinderfeld fehlt. */}
                <Feld
                    label={'Kranken\u00adversicherung'}
                    className="col-start-1"
                    hinweis={`${p.pkvMoeglich ? 'Dein Gehalt liegt über der' : 'Privat versichern kannst du dich als Angestellte oder Angestellter erst oberhalb der'} Jahresarbeitsentgeltgrenze (JAEG, auch Versicherungspflichtgrenze) von ${formatEuro(p.rechtsstand.sv.jaeg.wert, 0)} im Jahr (Rechtsstand ${p.rechtsstand.jahr}). Ob und ab wann ein Wechsel möglich ist, hängt von deinem Versicherungsstatus ab; Sonderregeln für Bestandsfälle sind nicht abgebildet.`}
                    zusatz={p.pkvMoeglich && <Etikett>PKV möglich</Etikett>}
                >
                    <div className="relative">
                        <select
                            value={p.z.krankenversicherung}
                            onChange={(e) => p.setzen('krankenversicherung', e.target.value as 'gesetzlich' | 'privat')}
                            aria-label="Krankenversicherung"
                            className={cn(auswahlKlasse, 'disabled:opacity-60')}
                        >
                            <option value="gesetzlich">Gesetzlich</option>
                            <option value="privat">Privat</option>
                        </select>
                        <Auswahlpfeil />
                    </div>
                </Feld>

                {/* KV-Zusatzbeitrag: jetzt Hauptfeld statt wirkungslosem Expertenfeld */}
                {p.z.krankenversicherung === 'gesetzlich' ? (
                    <Feld
                        label="Zusatzbeitrag"
                        hinweis={`Zusatzbeitrag deiner Krankenkasse. Standard ist der rechnerische Durchschnitt von ${(sv.kvZusatzDurchschnitt * 100)
                            .toLocaleString('de-DE', { minimumFractionDigits: 1 })} % nach § 242a SGB V. Der tatsächlich gewichtete Kassendurchschnitt lag im Januar 2026 bei rund 3,1 %. Den eigenen Satz findest du auf der Website deiner Kasse.`}
                    >
                        <div className="space-y-2">
                            {zusatzUeberschrieben !== undefined && (
                                <div className="relative">
                                    <select aria-label="Zusatzbeitrag verwenden" className={auswahlKlasse} value={p.z.eigenerZusatzbeitrag ? 'eigen' : 'szenario'} onChange={(e) => p.setzen('eigenerZusatzbeitrag', e.target.value === 'eigen')}>
                                        <option value="szenario">Szenario: {(zusatzUeberschrieben * 100).toLocaleString('de-DE')} %</option>
                                        <option value="eigen">Eigener Satz</option>
                                    </select>
                                    <Auswahlpfeil />
                                </div>
                            )}
                            {(p.z.eigenerZusatzbeitrag || zusatzUeberschrieben === undefined) && <ZahlFeld
                                wert={p.z.kvZusatzProzent}
                                setzen={(v) => p.setzen('kvZusatzProzent', v)}
                                min={0}
                                max={10}
                                schritt={0.1}
                                suffix="%"
                                ariaLabel="Zusatzbeitrag der Krankenkasse"
                            />}
                        </div>
                    </Feld>
                ) : (
                    <Feld
                        label="PKV / Monat"
                        hinweis="Voller Monatsbeitrag inklusive Pflegepflichtversicherung. Der Arbeitgeberzuschuss wird durch den halben Beitrag und die Grenzen des gewählten Rechtsstands begrenzt. Die Aufteilung in Basisabsicherung und Mehrleistungen ist nicht modelliert."
                    >
                        <div className="relative">
                            <Euro className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type="number"
                                min={0}
                                step={10}
                                aria-label="PKV-Beitrag im Monat"
                                value={p.z.pkvMonatsbeitrag || ''}
                                onChange={(e) => p.setzen('pkvMonatsbeitrag', Math.max(0, parseFloat(e.target.value) || 0))}
                                placeholder="z. B. 700"
                                className={cn(inputKlasse, 'pl-9 font-mono', ohneSpinner)}
                            />
                        </div>
                    </Feld>
                )}
            </div>

            {p.z.krankenversicherung === 'privat' && !p.pkvMoeglich && <p className="text-sm text-amber-200">Unter der allgemeinen Jahresarbeitsentgeltgrenze: Die Auswahl bildet eine bestehende PKV ab. Ob du privat versichert bleiben darfst, hängt von deinem Versicherungsstatus ab.</p>}

            {/* Expertenmodus - wirkt jetzt tatsaechlich */}
            <div className="overflow-hidden rounded-lg border border-slate-800">
                <button
                    onClick={() => setExpertenmodus(!expertenmodus)}
                    aria-expanded={expertenmodus}
                    className={cn(STEUER_HOEHE, 'flex w-full items-center justify-between bg-slate-950 px-4 transition-colors hover:bg-slate-900')}
                >
                    <span className="flex items-center gap-2 text-sm font-semibold text-slate-300">
                        <Settings2 className="h-4 w-4 text-indigo-400" />
                        Weitere Angaben
                    </span>
                    {expertenmodus ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                </button>

                {expertenmodus && (
                    <div className="space-y-5 border-t border-slate-800 bg-slate-900 p-4">
                        {/* Was-waere-wenn: die beiden Regler aus der frueheren Fassung,
                            wieder an ihrem alten Platz im Expertenbereich. Sie
                            veraendern nur das Ergebnis, nicht das Eingabefeld. */}
                        <div className="space-y-4 rounded-lg border border-slate-800 bg-slate-950/50 p-3">
                        <div className="flex h-5 items-center justify-between">
                            <span className="text-sm font-semibold text-slate-300">
                                Was wäre wenn{'\u00a0'}
                                <InfoTooltip
                                    label="Was wäre wenn"
                                    text="Beide Regler wirken nur auf das Ergebnis. Dein eingegebenes Gehalt bleibt unverändert, du kannst also jederzeit auf den Ausgangswert zurück."
                                />
                            </span>
                            {p.hatAnpassung && (
                                <button
                                    onClick={() => {
                                        p.setzen('lohnerhoehungProzent', 0);
                                        p.setzen('arbeitszeitProzent', 100);
                                    }}
                                    className="relative flex items-center gap-1 text-xs text-slate-400 transition-colors after:absolute after:-inset-x-2 after:-inset-y-3 hover:text-slate-300"
                                >
                                    <RotateCcw className="h-3 w-3" />
                                    zurücksetzen
                                </button>
                            )}
                        </div>

                        <Regler
                            label="Gehaltserhöhung"
                            wert={p.z.lohnerhoehungProzent}
                            setzen={(v) => p.setzen('lohnerhoehungProzent', v)}
                            min={0}
                            max={50}
                            schritt={1}
                            einheit="%"
                            farbe="text-emerald-400"
                        />

                        <Regler
                            label="Arbeitszeit"
                            wert={p.z.arbeitszeitProzent}
                            setzen={(v) => p.setzen('arbeitszeitProzent', v)}
                            min={10}
                            max={100}
                            schritt={1}
                            einheit="%"
                            farbe="text-indigo-400"
                        />

                        {p.hatAnpassung && (
                            <div className="space-y-1 rounded-lg border border-slate-800 bg-slate-900 p-3 text-sm">
                                <div className="flex justify-between text-slate-400">
                                    <span>Brutto neu</span>
                                    <span className="font-mono text-white">
                                        {formatEuro(p.monatlich ? p.bruttoJahr / 12 : p.bruttoJahr, 0)}
                                        {p.monatlich ? ' / Monat' : ' / Jahr'}
                                    </span>
                                </div>
                                <div className="flex justify-between text-slate-400">
                                    <span>Wochenstunden</span>
                                    <span className="font-mono text-white">
                                        {p.wochenstundenEffektiv.toLocaleString('de-DE', { maximumFractionDigits: 1 })} h
                                    </span>
                                </div>
                            </div>
                        )}
                            </div>

                        {p.z.steuerklasse === 4 && (
                            <Feld label="Faktor" hinweis="Nur beim Faktorverfahren in Klasse IV. Der Faktor steht im Bescheid des Finanzamts bzw. in deinen ELStAM, drei Nachkommastellen, z. B. 0,957.">
                                <input
                                    type="text"
                                    inputMode="decimal"
                                    aria-label="Faktor"
                                    value={p.z.faktor}
                                    onChange={(e) => p.setzen('faktor', e.target.value)}
                                    placeholder="ohne Faktor"
                                    className={cn(inputKlasse, 'font-mono')}
                                />
                            </Feld>
                        )}

                        <Feld label="Geldwerter Vorteil (€ pro Monat)" hinweis="Steht auf dem Lohnzettel, z. B. Dienstwagen. Er erhöht Steuer und Sozialbeiträge, wird aber nicht ausgezahlt.">
                            <div className="relative">
                                <Euro className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="number"
                                    min={0}
                                    step={50}
                                    aria-label="Geldwerter Vorteil pro Monat"
                                    value={p.z.geldwerterVorteilMonat || ''}
                                    onChange={(e) => p.setzen('geldwerterVorteilMonat', Math.max(0, parseFloat(e.target.value) || 0))}
                                    placeholder="0"
                                    className={cn(inputKlasse, 'pl-9 font-mono', ohneSpinner)}
                                />
                            </div>
                        </Feld>

                        {p.ergebnisMinijob && (
                            <Feld label="Von der Rentenversicherung befreit" hinweis="Im Minijob kannst du dich von der Rentenversicherungspflicht befreien lassen. Ohne Befreiung zahlst du einen eigenen Beitrag und erwirbst volle Rentenpunkte.">
                                <Umschalter label="Von der Rentenversicherung befreit" optionen={JA_NEIN} wert={p.z.minijobRvBefreiung} setzen={(v) => p.setzen('minijobRvBefreiung', v)} className="w-full" />
                            </Feld>
                        )}

                        {p.z.alter >= RENTENFRAGEN_AB_ALTER && (
                            <>
                                <Feld label="Regelaltersgrenze erreicht" hinweis="Das Alter, ab dem du die reguläre Altersrente bekommst. Danach zahlst du keinen Beitrag zur Arbeitslosenversicherung mehr.">
                                    <Umschalter label="Regelaltersgrenze erreicht" optionen={JA_NEIN} wert={p.z.regelaltersgrenzeErreicht} setzen={(v) => p.setzen('regelaltersgrenzeErreicht', v)} className="w-full" />
                                </Feld>
                                {p.z.regelaltersgrenzeErreicht && (
                                    <>
                                        <Feld label="Ich beziehe eine volle Altersrente">
                                            <Umschalter label="Volle Altersrente" optionen={JA_NEIN} wert={p.z.vollrente} setzen={(v) => p.setzen('vollrente', v)} className="w-full" />
                                        </Feld>
                                        <Feld label="Aktivrente nutzen" hinweis="Ein Teil deines Lohns bleibt ab der Regelaltersgrenze steuerfrei (§ 3 Nr. 21 EStG), aber nicht beitragsfrei.">
                                            <Umschalter label="Aktivrente nutzen" optionen={JA_NEIN} wert={p.z.aktivrente} setzen={(v) => p.setzen('aktivrente', v)} className="w-full" />
                                        </Feld>
                                    </>
                                )}
                            </>
                        )}

                        <Feld
                            label="Bonus im Dezember"
                            hinweis="Einmalzahlung bei ganzjähriger Beschäftigung mit gleichbleibendem Monatslohn. Sozialbeiträge bis zur noch freien Jahresgrenze (§ 23a SGB IV), Besteuerung als sonstiger Bezug (§ 39b Abs. 3 EStG). Andere Zahlungsmonate, Unterbrechungen und Mini-/Midijobs sind nicht modelliert."
                        >
                            <div className="relative">
                                <Euro className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="number"
                                    min={0}
                                    step={100}
                                    aria-label="Bonus im Dezember"
                                    value={p.z.sonstigeBezuege || ''}
                                    onChange={(e) => p.setzen('sonstigeBezuege', Math.max(0, parseFloat(e.target.value) || 0))}
                                    placeholder="0"
                                    className={cn(inputKlasse, 'pl-9 font-mono', ohneSpinner)}
                                />
                            </div>
                        </Feld>

                        <Feld
                            label="Freibetrag lt. ELStAM"
                            hinweis="Ein beim Finanzamt eingetragener Lohnsteuerfreibetrag, z. B. für hohe Werbungskosten oder Fahrtkosten."
                        >
                            <div className="relative">
                                <Euro className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="number"
                                    min={0}
                                    step={100}
                                    aria-label="Freibetrag lt. ELStAM"
                                    value={p.z.jahresfreibetrag || ''}
                                    onChange={(e) => p.setzen('jahresfreibetrag', Math.max(0, parseFloat(e.target.value) || 0))}
                                    placeholder="0"
                                    className={cn(inputKlasse, 'pl-9 font-mono', ohneSpinner)}
                                />
                            </div>
                        </Feld>

                        {p.z.kirchensteuer && (
                            <Feld
                                label="Kirchensteuer-Kappung"
                                hinweis="Nur für die Veranlagung relevant und in den meisten Ländern nur auf Antrag. Beim laufenden Lohnsteuerabzug gibt es keine Kappung. Leer lassen, wenn unsicher."
                            >
                                <div className="relative">
                                    <input
                                        type="number"
                                        min={2}
                                        max={4.5}
                                        step={0.25}
                                        aria-label="Kirchensteuer-Kappung"
                                value={p.z.kirchensteuerKappungProzent ?? ''}
                                        onChange={(e) =>
                                            p.setzen(
                                                'kirchensteuerKappungProzent',
                                                e.target.value === '' ? null : parseFloat(e.target.value)
                                            )
                                        }
                                        placeholder="keine Kappung"
                                        className={cn(inputKlasse, 'pr-8 font-mono', ohneSpinner)}
                                    />
                                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">%</span>
                                </div>
                            </Feld>
                        )}
                    </div>
                )}
            </div>

            {p.eingabeFehler && !p.bruttoFehler && <p role="alert" className="text-sm text-rose-300">{p.eingabeFehler}</p>}

            {/* Auf schmalen Bildschirmen liegt das Ergebnis weit unterhalb des
                Panels. Frueher sprang die Seite nach dem Klick auf "Berechnen"
                dorthin; seit der Sofortberechnung gibt es diesen Moment nicht
                mehr, deshalb dieser ausdrueckliche Sprung. */}
            {p.hatEingabe && p.ergebnis && (
                <a
                    href="#ergebnis"
                    className={cn(
                        STEUER_HOEHE,
                        'flex items-center justify-center gap-2 rounded-lg border border-indigo-500/30 bg-indigo-950/40 px-4 text-sm font-semibold text-indigo-200 transition-colors hover:bg-indigo-900/40',
                        'lg:pointer-events-none lg:h-auto lg:border-transparent lg:bg-transparent lg:font-normal lg:text-slate-400'
                    )}
                >
                    <span>{p.ansicht === 'historisch' ? 'Zum Vergleich mit 1958' : `${formatEuro(p.ergebnis.netto.monat)} netto im Monat`}</span>
                    <ArrowDown className="h-4 w-4 lg:hidden" />
                </a>
            )}
        </div>
    );
}
