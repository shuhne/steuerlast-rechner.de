# Runbook: Jahreswechsel

Schritt-für-Schritt-Anleitung, um den Rechner auf ein neues Jahr umzustellen.
Gedacht für einen Agenten oder eine Person, die den Kontext nicht kennt.

Der Zeitplan folgt dem Veröffentlichungsrhythmus der Quellen. Alle Fundstellen
stehen im [Quellenregister](quellenregister.md).

---

## Zeitplan

| Wann | Was |
|---|---|
| Anfang Oktober | Kabinettsbeschluss zu den Sozialversicherungsrechengrößen — Werte vorbereiten, Status `regierungsentwurf` |
| Anfang November | BMG gibt den durchschnittlichen Zusatzbeitrag bekannt |
| Mitte November | **PAP des Folgejahres einspielen** — der wichtigste Schritt |
| Ende November | Rechengrößen verkündet — Status auf `geltendes_recht` |
| November | Rentenversicherungsbericht — Szenarien aktualisieren |
| Dezember | Jahressteuergesetz prüfen: Tarifänderungen, Freibeträge |
| 1. Januar | Umstellung scharf schalten |
| April | Destatis-Verdiensterhebung |
| Januar | Verbraucherpreisindex, Bundesbank-Kaufkrafttabelle |

---

## Offen für 2027: zwei Ereignisse

### Sobald das PNOG verkündet ist

1. BGBl.-Fundstelle und Inkrafttreten prüfen (Zuschlag, Pflege-BBG, Faktor F ab 2028).
2. `sozialversicherung.ts`: `bbgPv` und `pvZuschlagKinderlose` aus `SV_2027_ENTWURF` nach
   `SV_2027` übernehmen, `rechtsstatus: 'geltendes_recht'`, Quelle = BGBl.
3. `rechtsstaende.ts`: Szenario `2027-entwurf` auf denselben Inhalt wie `2027` setzen (ID wegen
   API-Kompatibilität behalten) oder als Alias führen; Texte „noch nicht verkündet“ ändern
   (`RECHTSSTAND_GELTEND.beschreibung`, Fern-Annahme, `lib/themen/jahr2027.ts`).
4. Handrechnungen in `lib/tax/__tests__/rechtsstand2027.test.ts` und `rechengroessen2027.test.ts`
   anpassen (48.000 € kinderlos: Pflege 1.296 € statt 1.152 €).
5. Faktor F ab 2028 (Art. 4) in `mitFernWerten` abbilden.

### Sobald der PAP 2027 bekannt gemacht ist

1. Schritt 1 unten (XML, Generator, Prüftabellen-Fixture 2027).
2. `lohnsteuer.ts` muss je Jahr den passenden Plan wählen: Der Rechtsstand `2026` und die
   Prüftabelle 2026 müssen mit dem PAP 2026 weiterlaufen.
3. `UEBERGANG_LOHNSTEUER_HINWEIS` und „vorläufig weiter gültig“ entfernen (Suche danach in `lib/`
   und `app/`), `PRUEFTABELLEN` in `lib/herkunft.ts` ergänzen.
4. Einkommensteuerreform: erst dann entfallen `REFORM_2027`-Anzeige und der Eintrag unter
   `nichtModelliert`; die Beträge kommen aus dem PAP, nicht aus `reform2027.ts`.

---

## Schritt 1 — Programmablaufplan einspielen

Der einzige Weg, den Rechenkern zu ändern.

1. Aktuelle XML holen von
   <https://www.bmf-steuerrechner.de/interface/pseudocodes.xhtml>
   und als `tools/lohnsteuer/Lohnsteuer<JAHR>.xml` ablegen.

   Die Seite verlangt teilweise einen Referer-Header:

   ```bash
   curl -sSL -H "Referer: https://www.bmf-steuerrechner.de/interface/pseudocodes.xhtml" \
     -o tools/lohnsteuer/Lohnsteuer2027.xml \
     "https://www.bmf-steuerrechner.de/javax.faces.resource/daten/xmls/Lohnsteuer2027.xml.xhtml"
   ```

2. Generator laufen lassen:

   ```bash
   PAP_YEAR=2027 npm run gen:lohnsteuer
   ```

   Der Generator gibt Version und Stand der XML aus. Beides gehört in die
   Commit-Nachricht.

3. **Wenn der Generator abbricht**, hat der PAP eine neue Sprachkonstruktion
   eingeführt. Der Generator behandelt bewusst nur die Konstruktionen, die
   tatsächlich vorkommen, und wirft bei allem anderen eine Ausnahme statt still
   etwas Falsches zu erzeugen. Erweitere `tools/lohnsteuer/generate.mjs` um den
   neuen Fall.

   Anlaufstellen dort: `rewriteScaledCalls` (Java `divide`/`setScale`),
   `makeTranslator` (Methodennamen und Konstanten), `emitStatements`
   (Kontrollfluss).

4. Prüftabellen aus Anlage 1 des BMF-Schreibens (letzte beiden Seiten) in
   `lib/tax/__tests__/fixtures/pruftabelle-<JAHR>.json` übertragen. Format
   siehe bestehende Datei. Aus dem PDF mit `pdftotext -layout` extrahieren.

5. Test laufen lassen:

   ```bash
   npm test -- pruftabelle
   ```

   **Toleranz ist null Euro.** Jede Abweichung bedeutet, dass die Portierung
   falsch ist. Niemals die Erwartungswerte anpassen — sie sind eine amtliche
   Veröffentlichung.

### Was sich beim PAP zwischen Jahren ändern kann

Nicht nur Zahlen. Beobachtet wurden bereits:

- neue Eingabeparameter (2025: `PVA` für Beitragsabschläge, 2026: `PKPVAGZ`
  für den Arbeitgeberzuschuss zur PKV)
- geänderte Bedeutung bestehender Merker (`KRV` bedeutete früher West/Ost,
  heute rentenversicherungspflichtig ja/nein)
- weggefallene Ausgabeparameter
- umbenannte interne Variablen bei gleichbleibender Logik

Deshalb nach dem Generieren **immer** `lib/tax/lohnsteuer.ts` durchsehen: Werden
alle neuen Eingaben gesetzt? Existieren alle gelesenen Ausgaben noch? Der
Typecheck fängt das nicht, weil die generierte Datei `@ts-nocheck` trägt.

---

## Schritt 2 — Sozialversicherungsparameter

Datei: `lib/tax/parameter/sozialversicherung.ts`

Neues `SV_<JAHR>`-Objekt anlegen, nicht das alte überschreiben — Vorjahre
bleiben als wählbarer Rechtsstand verfügbar.

Zu prüfen:

- [ ] Beitragsbemessungsgrenze Renten-/Arbeitslosenversicherung
- [ ] Beitragsbemessungsgrenze Kranken-/Pflegeversicherung
- [ ] Jahresarbeitsentgeltgrenze
- [ ] vorläufiges Durchschnittsentgelt
- [ ] Beitragssätze RV, AV, KV allgemein, PV
- [ ] durchschnittlicher Zusatzbeitrag (§ 242a SGB V)
- [ ] Zuschlag für Kinderlose, Abschlag je Kind
- [ ] Geringfügigkeitsgrenze und Faktor F
- [ ] Mindestlohn

Bei jedem Wert `quelle.stand` und `gueltigAb` mitpflegen.

Faktor F gegenrechnen (seit 2027): (allgemeiner KV-Satz + durchschnittlicher Zusatzbeitrag +
15 %) geteilt durch den Gesamtsozialversicherungsbeitragssatz. Weicht das Ergebnis von der
BMAS-Bekanntmachung ab, stimmt eine der eingetragenen Zahlen nicht.

---

## Schritt 3 — Rechtsstände und Szenarien

Datei: `lib/tax/parameter/rechtsstaende.ts`

- [ ] Neues Jahr wird `RECHTSSTAND_GELTEND` und `SV_GELTEND`; die Jahresangaben der Seite folgen daraus
- [ ] Bisheriges Jahr bleibt als Vergleich wählbar
- [ ] Entwurfsszenarien prüfen: Ist aus dem Entwurf Gesetz geworden? Dann
      Status hochstufen und die Zahlen durch die verkündeten ersetzen
- [ ] Projektionen aus dem neuen Rentenversicherungsbericht aktualisieren
      (Übersicht B 2.1, mittlere Variante plus Spanne)
- [ ] `nichtModelliert` durchsehen: Ist ein Punkt inzwischen abbildbar?

---

## Schritt 4 — Statistik

- [ ] `lib/statistik/verdienste.ts` — Quantile aus der April-Pressemitteilung
- [ ] `lib/statistik/kaufkraft.ts` — Teuerungsrate des Vorjahres ergänzen,
      `BASISJAHR` hochsetzen
- [ ] `lib/tax/historisch/jahr1958.ts` — Kaufkraftfaktor und dessen Bezugsjahr

---

## Schritt 5 — Texte

- [ ] `data/faq.ts` — Jahreszahlen und Beträge
- [ ] Themenseiten `/teilzeit`, `/steuerklassen-paare`, `/midijob`, `/2027` (`lib/themen/`, `app/<seite>/page.tsx`): Werte kommen aus `SV_*` und `berechne()`. Nachführen: `RECHERCHESTAND` und `REFORMSTAND_STEUERKLASSE_V` in `lib/themen/`, Seiten-`stand` in `lib/seiten.ts`. `/2027` vergleicht `SV_2026` mit `SV_2027`: Jahre und Parameternamen dort auf das neue Jahr umstellen; ein neuer Rechtsstatus (z. B. `geltendes_recht` nach Verkündung) erscheint von selbst in der Tabelle
- [ ] `app/page.tsx` — Fließtext
- [ ] `README.md`

Achte auf Tempus: Sobald ein Jahr läuft, stehen seine Werte fest. Formulierungen
wie „für 2027 werden steigende Beiträge erwartet" sind ab dem 1. Januar 2027
falsch.

---

## Schritt 6 — Abnahme

```bash
npm test           # alle Tests, insbesondere pruftabelle
npx tsc --noEmit
npm run lint
npm run dev        # Stichprobe von Hand
```

Stichprobe: Ein Bruttowert aus der amtlichen Prüftabelle eingeben und die
angezeigte Lohnsteuer mit der Tabelle vergleichen. Das prüft die gesamte Kette
von der Eingabe bis zur Anzeige, nicht nur den Rechenkern.

---

## Häufige Fehler

**Den Rechenkern von Hand patchen.** Genau daraus ist der Fehler entstanden, den
dieses Runbook verhindern soll. Ein Regex-Skript, das Konstanten ersetzt, meldet
Erfolg auch dann, wenn die Hälfte der Muster nicht gegriffen hat.

**Prüftabellenwerte anpassen, damit der Test grün wird.** Der Test ist die
einzige unabhängige Kontrolle, die dieses Projekt hat.

**Sekundärquellen als Beleg nehmen.** Siehe Quellenregister.

**Eine Modellvariante als Prognose darstellen.** Der
Rentenversicherungsbericht enthält neun Varianten. Wer nur eine zitiert,
erzeugt Scheingenauigkeit.

**Politische Ankündigungen einrechnen.** Ohne Referentenentwurf gibt es keine
Beträge. Der Punkt gehört unter `nichtModelliert`.
