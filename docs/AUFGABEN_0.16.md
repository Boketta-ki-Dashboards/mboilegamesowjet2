# Aufgabenliste 0.16.0 „Du bist nicht allein“

Gemeinsame Liste für alle drei Aufträge vom 27. Dezember 2026, wortgetreu gesichert:

- **G** [AUFTRAG_0.16.0.txt](auftraege/AUFTRAG_0.16.0.txt) – Gameplay
- **W** [AUFTRAG_0.16.0_WOHNUNGEN.txt](auftraege/AUFTRAG_0.16.0_WOHNUNGEN.txt) – Wohnungen (höchste Priorität)
- **N** [AUFTRAG_0.16.0_NACHTRAG_0.15.txt](auftraege/AUFTRAG_0.16.0_NACHTRAG_0.15.txt) – fehlende Inhalte aus 0.15.0

**Zu 0.15.0:** Ein eigener Auftrag für 0.15.0 ist in diesem Repository und in dieser Arbeitssitzung nie angekommen. Umgesetzt war davon nichts. Maßgeblich ist, was W und N daraus nennen.

Status: **Offen**, **In Arbeit**, **Implementiert** (im Spiel, noch ohne eigenen Test), **Getestet**, **Eingeschränkt** (mit Grund).

## W – Wohnungen

| Nr. | Anforderung | Status |
| --- | --- | --- |
| W1.1 | Je Wohngeschoss mindestens eine betretbare Wohnung, bei Platz zwei, in allen Städten mit Treppenhaus | Getestet |
| W1.2 | Echte Aussparungen im Hauskörper, Wände, Decken, Fenster, Türen, Gegnernavigation, keine Überschneidung | Getestet |
| W2.1 | Mindestens acht Grundrisse, mehrere Einrichtungen | Getestet |
| W2.2 | Mindestens 60 verschiedene Einrichtungsgegenstände | Getestet |
| W3 | Zehn Wohnungstypen, jede mit eigener kleiner Geschichte, keine Kopien im Haus | Getestet |
| W4 | Durchsuchen: 13 Möbelarten, 1–3 s, abbrechbar, bleibt offen, wird gespeichert, kann auffallen | Getestet |
| W5 | Belohnungen in drei Seltenheiten, mindestens ein sinnvoller Fund je Wohnung | Getestet |
| W6 | Bewohner: acht Arten, Reaktion auf Betreten und Durchsuchen, neun Folgen | Getestet |
| W7.1 | Ein großes Geheimnis je Stadt mit Wohnhaus, dazu kleine | Getestet |
| W7.2 | Dokumente im Archiv, Anzahl in der Auswertung, Hauptmission ohne sie lösbar | Getestet |
| W8.1 | Miliz betritt, durchsucht, verfolgt und wartet in Wohnungen | Getestet |
| W8.2 | Spieler: Türen, Schränke, Erdgeschossfenster, zweiter Ausgang, Hilfe eines Bewohners | Getestet |
| W8.3 | Mischa betritt und verlässt Wohnungen | Getestet |
| W9 | Horrorereignisse in Wohnungen | Getestet |
| W10 | Innenräume nur bei Sicht, Zustand bleibt, keine Ladepausen | Getestet |
| W11.1 | Abnahmesituationen spielbar | Getestet |
| W11.2 | Sieben Spieltest-Szenen | Getestet |
| W11.3 | Übersicht je Karte, Bildschirmfotos, eigener Commit | Getestet |

Einzelheiten und Übersicht je Karte: [WOHNUNGEN.md](WOHNUNGEN.md)

## N – Nachtrag 0.15

| Nr. | Anforderung | Status | Nachweis |
| --- | --- | --- | --- |
| N1.1 | Kiew: Reisende, Familien, Personal, Schlangen, Gepäck, Kioske, Kantine, Fächer, Dienstzimmer, Uhren, Fahrgäste, Schilder | Getestet | `src/levels/13-kyiv/decor.ts`, `station.ts`; `station.test.ts` |
| N1.2 | Kiew: sieben Betriebszustände mit Wirkung auf Mission und Flucht | Getestet | Sieben Zustände in `station.ts` (`OPS`); neun Tests in `station.test.ts` |
| N2.1 | Je Stadt drei eigene Alltagssituationen | Getestet | 45 Szenen in `src/story/everyday.ts`; `everyday.test.ts`, `tools/life-check.ts` |
| N2.2 | Je Stadt zwei neue Nebenorte, wo Platz ist | Getestet | 30 begehbare Nebenorte in `src/world/places.ts`; `places.test.ts` |
| N2.3 | Regionale Geräusche, kleine Geschichten | Getestet | Drei Klänge je Stadt (`REGION`), jeder Nebenort mit eigener Geschichte |
| N3 | Je Karte 4–8 Überstiege, 3–6 Verstecke, 2–3 Fluchtrouten zusätzlich; Miliz nutzt sie; Schleifenschutz bleibt | Getestet | Je Karte 6 Überstiege und 4 Verstecke aus den Nebenorten, dazu Wohnungen und sechs Fluchtfenster in früheren Sackgassen; `tools/annex-check.ts`, `places.test.ts` |
| N4 | Mindestens 25 weitere Horrorereignisse, klein alle 30–60 s in Ruhe, groß selten | Getestet | 30 Ereignisse in `src/gameplay/dread.ts`; `spirits.test.ts` |
| N5.1 | Klangkulisse: Wohnungstüren, Geschirr, Schritte oben, Koffer, Bremsen, Klopfen, Suchgeräusche | Getestet | 62 neue Geräusche in `sfx7`, Untertitel für alle; `tools/audio-check.py` |
| N5.2 | Computerstimmen erfassen, Ersatz mit ElevenLabs vorbereiten, nichts erzeugen | Getestet | 147 Zeilen in [RESTSTIMMEN.md](RESTSTIMMEN.md), nur Trockenlauf, nichts gesendet |
| N6 | Diese Liste mit Endprüfung je Anforderung am Code | Getestet | Diese Liste, am 27. Dezember 2026 Zeile für Zeile am Code geprüft. Dabei gefunden und behoben: stumme Mitläufer, fehlende Fragen auf der Flucht, fehlender Türgriff der Miliz, eine Mauer im Foyer von Magadan |

## G – Gameplay

| Nr. | Anforderung | Status | Nachweis |
| --- | --- | --- | --- |
| G1 | Miliz: Verfolgung bleibt über die Blendung gespeichert, Geräusche wirken, kein Wissen durch Wände | Getestet | `src/enemies/militia.ts` (`memory`, `keen`); `pursuit.test.ts`, Szenen 01, 03, 04 |
| G2 | Wutmodus 2,0 s, +10 %, Haltung, Schritte, Ausruf, nicht stapelbar | Getestet | `RAGE` in `src/gameplay/pursuit.ts`; Szene 02. Auf „Erkundung“ nur 1,2 s |
| G3 | Missionsüberwachung mit Gewichten 35/20/15/10/20 | Getestet | `BEATS`, `src/gameplay/beat.ts`; Szene 05 |
| G4 | Schrankkontrollen: Routine 8–12 %, verdächtig 30–45 %, gemeldet 75–90 %, gesehen fast sicher | Getestet | `CLOSET` in `pursuit.ts`; Szenen 06 bis 08 |
| G5 | Kontroll- und Entdeckungsablauf räumlich, Schlitze, Griff, Schreck | Getestet | Ablauf in `militia.ts` und `gameview.ts`; Szene 09 |
| G6 | Passanten: erste Begegnung 10–25 s (Zusatz 8–20 s), danach alle 25–40 s, Ursache behoben | Getestet | `FOLK` in `src/gameplay/folk.ts`; `folk.test.ts`, Statistik |
| G7.1 | Aktives Zugehen, Anrufen, Mitlaufen, Schulter, Rückfragen | Getestet | `Folk.walk`, `beside`; `folk.test.ts` |
| G7.2 | Mindestens 60 Situationen, 15 Persönlichkeiten, ein bis drei Fragen, Lage der Antwort wechselt, keine gehaltene Taste | Getestet | 77 Situationen (`src/story/street.ts`, `ask.ts`), 15 Persönlichkeiten; `folk.test.ts`, Szene 11 |
| G8 | Bevölkerung in der Verfolgung: sieben Rollen, Zeit bis zum Eintreffen zählt | Getestet | `Folk.hunted`, `stance`; Szene 13 |
| G9 | Tür- und Wegblockaden, ein oder zwei Bürger, wegschubsen in 0,25–0,45 s | Getestet | `Bureau.obstruct2`; Szenen 14 und 15 |
| G10 | Beinstellen mit Konter 0,7–1,0 s, Sturz 1–2 s, Ausweichen, Abklingzeit | Getestet | `CLASH` in `folk.ts`; Szenen 16 und 17 |
| G11 | Festhalten und Losreißen sichtbar, Balken bleibt, Haltefunktion | Getestet | Szenen 12 und 18; Haltefunktion in den Einstellungen |
| G12 | Geister: Hauptkarten 25–50 s, dann 35–60 s; Zusatz 30–50 s; nur Wahrgenommenes zählt | Getestet | `GHOST` in `src/gameplay/spirits.ts`; `spirits.test.ts`, Statistik |
| G13 | Schockzustand: Lampe 2 s, Sprint 2 s, Sicht 2,5–3 s, nicht umgehbar | Getestet | `SHOCK` in `spirits.ts`; Szenen 19 bis 21 |
| G14 | Geisterschränke 8–12 %, höchstens zwei je Lauf | Getestet | `CLOSET_GHOST` in `spirits.ts`; Szene 22 |
| G15 | Zehn Geistervarianten A–J | Getestet | `KINDS` in `spirits.ts`, alle zehn einzeln gezeigt; `spirits.test.ts` |
| G16 | Animationen überarbeitet, Übergänge, Schritte, Gelenkgrenzen | Getestet | `src/animations/rig.ts`, Übersicht in [ANIMATIONEN.md](ANIMATIONEN.md); `rig.test.ts` |
| G17 | Hand und Taschenlampe neu, First-Person-Bewegungen | Getestet | `src/render/hands.ts`, Bilder in `docs/evidence/016-haende.jpg`; Szene 26 |
| G18 | Psychologische Wirkung der Bevölkerung | Getestet | Zwölf Verhaltensweisen (`MOODS` in `folk.ts`); Szene 25 |
| G19 | Gemeinsame Steuerung aller Gefahren, keine gestapelten Kontrollverluste | Getestet | `src/gameplay/arbiter.ts`; Test „kein Kontrollverlust stapelt sich“, Zähler „unfair“ in der Statistik |
| G20.1 | Neue Geräusche | Getestet | `sfx7`, `sfx6`; `tools/audio-check.py` |
| G20.2 | Liste neuer Sprachzeilen mit Verbrauch, nichts erzeugen | Getestet | [RESTSTIMMEN.md](RESTSTIMMEN.md) mit ID, Text, Rolle, Stimmung, Situation, Zeichen |
| G21 | Leistung vorher/nachher aus denselben Kameras | Eingeschränkt | [messungen/BERICHT_0.16.0.md](messungen/BERICHT_0.16.0.md): Vergleich aus denselben Kameras in der Cloud. Bilder je Sekunde kann nur der Mac messen |
| G22 | 30 Testszenen im Kapitelmenü | Getestet | `src/gameplay/probe-016.ts`, im Kapitelmenü oben; `acceptance.test.ts` |
| G23 | 20 Läufe je Karte mit Begegnungsstatistik, Bericht je Stadt | Getestet | 300 Läufe auf Standard, je 120 auf Erkundung und Albtraum; `tools/statistik.ts`, Bericht je Stadt in [BERICHT_0.16.0.md](messungen/BERICHT_0.16.0.md) |
| G25 | Version, Vorschau, Änderungsliste, Werte vorher/nachher, Restfehler, 15-Minuten-Anleitung | Getestet | Version im Hauptmenü, [CHANGELOG](../CHANGELOG.md), [Spieltest](SPIELTEST_0.16.md), Restfehler in [PRODUCTION_STATUS.md](PRODUCTION_STATUS.md) |
