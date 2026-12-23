# Reformmonitor

Stand der steuer-, abgaben- und sozialpolitischen Vorhaben, die den Rechner
betreffen.

**Stand 23.12.2026** (III/V und AV-Beitrag: 27.07.2026)

**Für Recherche-Agenten:** Prüfe zuerst, ob ein Vorhaben seinen Status
gewechselt hat. Ein Referentenentwurf, der Gesetz geworden ist, muss von
`referentenentwurf` auf `verkuendet` bzw. `geltendes_recht` hochgestuft und
mit den tatsächlich verkündeten Zahlen ersetzt werden.

Statusdefinitionen: siehe `lib/tax/parameter/typen.ts`.

---

## A0 — Geltendes Recht 2027 (Standard-Rechtsstand `2027`)

| Vorhaben | Inhalt | Fundstelle |
|---|---|---|
| SVBezGrV 2027 | BBG RV/AV 106.200 €, BBG KV 76.500 €, JAEG 84.150 €, § 6 Abs. 7 SGB V 72.900 €, Abs. 8 80.550 €, vorl. Durchschnittsentgelt 53.452 €, Bezugsgröße 49.560 € | [BGBl. 2026 I Nr. 387](https://www.recht.bund.de/bgbl/1/2026/387/VO.html), 18.12.2026 |
| Rentenbeitrag 2027 | 18,6 % | BGBl. 2026 I Nr. 375, 14.12.2026 |
| AV / KV / Zusatzbeitrag | 2,6 % / 14,6 % / 2,9 % | § 341 Abs. 2 SGB III, § 241 SGB V, BMG 30.10.2026 |
| GKV-Beitragssatzstabilisierungsgesetz | Minijob-KV-Pauschale 17,5 % (bisher 13 %); Faktor F nach neuer Formel = 0,7683 | BGBl. 2026 I Nr. 228, Art. 1 Nr. 64 und Art. 2 Nr. 1; [BMAS 21.12.2026](https://www.bmas.de/DE/Service/Presse/Pressemitteilungen/2026/das-aendert-sich-im-neuen-jahr.html) (Bundesanzeiger zum Faktor F nicht belegt) |
| Mindestlohn / Minijobgrenze | 14,60 € / 633 € | MiLoAV 5 |
| Lohnsteuer | PAP 2026 gilt ab Januar 2027 vorläufig weiter, spätere Korrektur nach § 41c EStG | BMF-Schreiben 04.12.2026 |

## A — Geltendes Recht 2026

Im Rechner vollständig abgebildet.

| Vorhaben | Inhalt | Fundstelle |
|---|---|---|
| Einkommensteuertarif 2026 | Grundfreibetrag 12.348 €, Eckwerte 17.799 / 69.878 / 277.825 € | § 32a EStG ab VZ 2026 |
| Solidaritätszuschlag | Freigrenze 20.350 € Jahreslohnsteuer | SolzG; BVerfG 26.03.2025, 2 BvR 1505/20: verfassungsgemäß |
| Rechengrößen 2026 | BBG 101.400 € / 69.750 €, JAEG 77.400 € | SVBezGrV 2026, in Kraft seit 01.01.2026 |
| Beitragssätze | RV 18,6 %, AV 2,6 %, KV 14,6 % + 2,9 %, PV 3,6 % | SGB VI/III/V/XI, BMG-Bekanntmachung |
| Aktivrente | bis 2.000 €/Monat steuerfrei bei Weiterarbeit nach der Regelaltersgrenze | Aktivrentengesetz, Bundesrat 19.12.2025, in Kraft seit 01.01.2026 |
| Pendlerpauschale | einheitlich 38 ct ab dem ersten Kilometer | Steueränderungsgesetz 2025, Bundesrat 19.12.2025 |
| Mindestlohn | 13,90 € | Fünfte Mindestlohnanpassungsverordnung |
| Rentenniveau | Haltelinie 48 % bis einschließlich der Anpassung zum 01.07.2031 | Rentenpaket 2025 |

**Aktivrente:** im Rechenkern seit 23.12.2026 abgebildet (`aktivrente`, § 3 Nr. 21 EStG,
BGBl. 2025 I Nr. 361); Grenzen siehe offene-punkte.md.

---

## B — Beschlossen, noch nicht verkündet

### Pflegeneuordnungsgesetz (PNOG)

| | |
|---|---|
| **Stand** | Bundestag 11.12.2026, BR-Drs. 727/26, [Bundesrat 18.12.2026](https://www.bundesrat.de/SharedDocs/beratungsvorgaenge/2026/0701-0800/0727-26.html) ohne Vermittlungsausschuss; Verkündung am 23.12.2026 nicht belegt |
| **Relevant** | Kinderlosenzuschlag 0,9 (Art. 1 Nr. 47); Pflege-BBG = KV-Grenze (§ 223 Abs. 4 SGB V), 76.500 €; ab 2028 Pflegesatz im Zähler des Faktors F (Art. 4) |
| **Im Rechner** | Szenario `2027-entwurf` („2027 mit Pflegereform“), Status `beschlossen`. Fernszenarien mit Zuschlag 0,9; die Faktor-F-Änderung ab 2028 ist nur als Hinweis genannt |
| **Zu tun** | Verkündung beobachten, siehe Runbook |

---

## C — Entwürfe im Verfahren und Ankündigungen

### Einkommensteuerreform 2027

| | |
|---|---|
| **Stand** | Kabinettsbeschluss 02.09.2026; Bundestag und Bundesrat müssen noch zustimmen ([Bundesregierung, 18.12.2026](https://www.bundesregierung.de/breg-de/aktuelles/einkommensteuerreform-2027-2451192)) |
| **Geplante Beträge 2027** | Grundfreibetrag 12.564 €, Kindergeld 267 € (bisher 259 €), Kinderfreibetrag 10.056 €, Arbeitnehmer-Pauschbetrag 1.430 € |
| **Im Rechner** | `parameter/reform2027.ts` (`regierungsentwurf`), auf `/2027` angezeigt, **nicht** eingerechnet. Die Tarifänderung kommt erst mit dem PAP 2027 |

### Erhöhung des Beitrags zur Arbeitslosenversicherung

Für 2027 gilt 2,6 %. Äußerungen der BA aus Juli 2026 sind nicht als wahrscheinlich zu behandeln.

### Abschaffung der Steuerklassen III und V

**Nicht in Umsetzung.** Das Steuerfortentwicklungsgesetz sah eine Überführung zum 01.01.2030 vor;
nach dem Bruch der Ampelkoalition wurde die Regelung gestrichen.

---

## D — Amtliche Vorausberechnungen

Im Rechner als Szenarien 2030, 2035 und 2039 abgebildet, gekennzeichnet als
`amtliche_projektion`.

### Rentenversicherungsbericht 2025, Übersicht B 2.1

Beitragssatz der allgemeinen Rentenversicherung, mittlere Variante mit Spanne
über alle neun Modellvarianten:

| Jahr | mittlere Variante | Spanne |
|---:|---:|---|
| 2026 | 18,6 % | 18,6 % |
| 2027 | **18,6 %** | 18,6–19,0 % |
| 2028 | 19,8 % | 19,0–20,2 % |
| 2029 | 20,0 % | 19,8–20,2 % |
| 2030 | 20,1 % | 19,8–20,4 % |
| 2035 | 21,0 % | 20,6–21,4 % |
| 2039 | 21,2 % | 20,7–21,6 % |

Sicherungsniveau vor Steuern: bis 2031 durch die Haltelinie bei 48 %, danach
sinkend auf voraussichtlich 46,3 % im Jahr 2039.

**Häufiger Fehler in Sekundärquellen:** „Der Rentenbeitrag steigt 2027 auf
18,8 %." Das ist die untere Lohnvariante 2. In der mittleren und in der oberen
Lohnvariante bleibt es 2027 bei 18,6 %.

Für Kranken- und Pflegeversicherung gibt es keine vergleichbare amtliche
Langfristvorausberechnung. Die Werte in den Szenarien sind Fortschreibungen und
als `eigene_annahme` gekennzeichnet.

---

## Wie dieser Monitor gepflegt wird

1. Status jedes Vorhabens prüfen — Ministeriumsseite, DIP, Bundesrat,
   Bundesgesetzblatt.
2. Bei Statuswechsel: `lib/tax/parameter/rechtsstaende.ts` anpassen,
   `rechtsstatus` hochstufen, angenommene durch verkündete Zahlen ersetzen.
3. Ist ein Punkt aus `nichtModelliert` abbildbar geworden, umsetzen und dort
   streichen.
4. Diese Datei mit neuem Stand versehen.

**Nicht tun:** Ein Vorhaben in den Rechner aufnehmen, weil es politisch
wahrscheinlich erscheint. Der Rechner bildet Rechtslagen ab, keine
Erwartungen an den Gesetzgeber.
