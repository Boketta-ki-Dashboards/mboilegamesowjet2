# Messwerte 0.14.1 → 0.16.0

Alles hier stammt aus der Cloud: gerechnete Spielläufe ohne Bild und ein Browser **ohne Grafikkarte**. **Kein Wert ist eine Bildrate vom Mac.** Die misst nur das Spiel selbst: **Grafik → FPS anzeigen**.

## Begegnungen und Gefahren je Stadt

`npx tsx tools/statistik.ts <städte> 20 <datei> normal`. Je Karte 20 Läufe mit festen Startwerten auf „Standard“: zwölf zielstrebig mit Lampe, drei ohne zu blenden, fünf spazieren vier Minuten. Zusammen 300 Läufe, dazu je 120 auf „Erkundung“ und „Albtraum“. Rohdaten: [0.16.0.json](0.16.0.json).

„Kontakte“ sind Leute, die von sich aus kamen und den Spieler wirklich erreichten, je fünf Minuten ruhiger Spielzeit.

| Stadt | Spielzeit | Erstes Gespräch | Kontakte je 5 min | gescheiterte Versuche je Lauf | Geister alle | davon gesehen | Schreck je Lauf | Jagden je Lauf | Dauer im Mittel | geschafft |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Workuta | 285 s | 16 s | 8,1 | 3,4 | 40 s | 66 % | 0,8 | 2,9 | 17 s | 4 von 15 |
| Norilsk | 225 s | 15 s | 8,8 | 1,9 | 42 s | 78 % | 0,8 | 2,4 | 20 s | 5 von 15 |
| Murmansk | 260 s | 20 s | 8,8 | 3,1 | 40 s | 74 % | 1,1 | 2,1 | 24 s | 7 von 15 |
| Leningrad | 271 s | 16 s | 8,3 | 3,3 | 38 s | 69 % | 1,1 | 2,0 | 17 s | 3 von 15 |
| Wolgograd | 254 s | 16 s | 7,4 | 3,1 | 34 s | 66 % | 1,2 | 2,2 | 18 s | 6 von 15 |
| Swerdlowsk | 217 s | 21 s | 9,0 | 2,0 | 36 s | 72 % | 0,7 | 1,0 | 21 s | 7 von 15 |
| Nowosibirsk | 248 s | 17 s | 8,8 | 2,3 | 37 s | 73 % | 0,8 | 1,1 | 30 s | 5 von 15 |
| Magadan | 252 s | 19 s | 7,9 | 2,7 | 37 s | 68 % | 0,8 | 2,2 | 24 s | 6 von 15 |
| Wladiwostok | 243 s | 17 s | 10,0 | 2,2 | 37 s | 68 % | 0,8 | 2,5 | 16 s | 2 von 15 |
| Moskau | 246 s | 15 s | 7,6 | 3,3 | 33 s | 71 % | 0,9 | 1,0 | 15 s | 4 von 15 |
| Sotschi | 204 s | 8 s | 11,2 | 2,1 | 39 s | 73 % | 0,6 | 2,1 | 21 s | 5 von 15 |
| Tbilissi | 164 s | 9 s | 11,2 | 1,6 | 34 s | 73 % | 0,3 | 1,1 | 19 s | 4 von 15 |
| Kiew | 194 s | 13 s | 9,6 | 2,5 | 39 s | 72 % | 0,5 | 1,9 | 20 s | 5 von 15 |
| Odessa | 236 s | 12 s | 11,5 | 3,4 | 38 s | 75 % | 0,6 | 2,6 | 18 s | 6 von 15 |
| Taschkent | 226 s | 9 s | 11,7 | 3,4 | 36 s | 73 % | 0,3 | 2,5 | 14 s | 4 von 15 |

**Stand der Messung:** Die Tabellen entstanden vor den letzten Korrekturen an vier Karten. Diese vier liefen danach noch einmal 20-mal: Leningrad 1 von 15, Swerdlowsk 3 von 15, Magadan 7 von 15, Wladiwostok 1 von 15. Kontakte 8,7 / 8,6 / 7,5 / 9,6 je fünf Minuten, nichts unerreichbar. Bei 15 Versuchen je Karte sind Unterschiede von drei bis vier Läufen Zufall.

**Haupt- gegen Zusatzkarten:** 8,4 zu 11,0 Kontakte je fünf Minuten, also 31 % mehr (Ziel: 25 bis 35 %). Geister im Mittel alle 37 Sekunden auf beiden. Eingriffe auf der Flucht: 1,0 zu 1,3 je Lauf.

**Tbilissi:** erster Kontakt nach rund neun Sekunden, elf je fünf Minuten. Das bemängelte Ausbleiben ist behoben.

### Eingriffe, Schränke, Streifen

Summen über 20 Läufe. „Gekontert“ sind vom Testspieler abgewehrte Beinstellversuche, weitere wichen aus.

| Stadt | Beinstellen | gekontert | Griff | Weg versperrt | Zuruf auf der Flucht | Schrankkontrollen | Streife: Ziel / Abkürzung / Haus / Schrank / frei | Strahl begonnen | geblendet | unfair | nicht erreichbar | hing fest |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Workuta | 9 | 6 | 0 | 0 | 21 | 8 | 10 / 8 / 8 / 3 / 6 | 43 | 40 | 0 | 0 | 0 |
| Norilsk | 12 | 2 | 1 | 2 | 14 | 6 | 7 / 3 / 0 / 4 / 1 | 31 | 28 | 0 | 0 | 0 |
| Murmansk | 6 | 3 | 0 | 0 | 13 | 8 | 11 / 11 / 5 / 5 / 17 | 31 | 28 | 0 | 0 | 0 |
| Leningrad | 7 | 3 | 0 | 2 | 20 | 7 | 11 / 6 / 5 / 7 / 3 | 38 | 36 | 0 | 0 | 0 |
| Wolgograd | 7 | 4 | 3 | 0 | 9 | 9 | 4 / 4 / 4 / 5 / 13 | 19 | 16 | 0 | 0 | 0 |
| Swerdlowsk | 5 | 4 | 0 | 2 | 9 | 8 | 5 / 4 / 6 / 5 / 4 | 18 | 16 | 0 | 0 | 0 |
| Nowosibirsk | 2 | 1 | 0 | 0 | 11 | 10 | 8 / 11 / 5 / 7 / 8 | 30 | 27 | 0 | 0 | 0 |
| Magadan | 8 | 2 | 1 | 0 | 13 | 9 | 11 / 4 / 11 / 6 / 5 | 25 | 22 | 1 | 0 | 0 |
| Wladiwostok | 5 | 4 | 2 | 1 | 10 | 4 | 12 / 4 / 4 / 1 / 5 | 35 | 26 | 0 | 0 | 0 |
| Moskau | 3 | 1 | 1 | 0 | 2 | 5 | 7 / 4 / 5 / 1 / 0 | 13 | 6 | 0 | 0 | 0 |
| Sotschi | 10 | 4 | 0 | 4 | 16 | 4 | 3 / 3 / 6 / 2 / 7 | 40 | 33 | 0 | 0 | 0 |
| Tbilissi | 1 | 0 | 0 | 2 | 5 | 3 | 4 / 3 / 3 / 3 / 3 | 16 | 15 | 0 | 0 | 0 |
| Kiew | 3 | 2 | 2 | 4 | 13 | 10 | 2 / 0 / 4 / 2 / 7 | 30 | 29 | 0 | 0 | 0 |
| Odessa | 12 | 7 | 1 | 5 | 17 | 8 | 9 / 7 / 4 / 5 / 6 | 32 | 30 | 0 | 0 | 0 |
| Taschkent | 3 | 2 | 1 | 7 | 20 | 9 | 9 / 7 / 9 / 4 / 8 | 32 | 26 | 0 | 0 | 0 |

- **Unfair:** ein Fall in 300 Läufen, in Magadan. Der Geist bemerkte den Spieler 0,07 Sekunden lang, während die Miliz neben ihm stand, und brach sofort ab. Kein Angriff, der Lauf wurde geschafft.
- **Unerreichbare Ziele:** keine, auf keiner Karte. **Hängen geblieben:** kein Lauf.
- **Streife:** Die Verteilung weicht von 35/20/15/10/20 ab. Diese Werte gelten für die einzelne Entscheidung. Ist gerade kein Ort der gewählten Art erreichbar, fällt die Wahl auf eine andere.
- **Durchsuchen** von Wohnungen kommt hier nicht vor, der Testspieler kann es nicht. Das prüft `homes.test.ts`.

### Warum Annäherungen scheiterten

| Stadt | Gründe für gescheiterte Annäherung: Miliz nah / zu weit oder zu lange | Gespräche beantwortet / geschwiegen | Horrorereignisse | Alltagsszenen gesehen | häufigste Geisterarten |
| --- | --- | --- | --- | --- | --- |
| Workuta | 25 / 44 | 44 / 12 | 70 (23 Arten) | 105 | Verfolger 42, Passant 30, Beobachter 27 |
| Norilsk | 14 / 26 | 48 / 13 | 63 (18 Arten) | 64 | Verfolger 32, Passant 26, Plakat 24 |
| Murmansk | 25 / 38 | 54 / 9 | 69 (22 Arten) | 114 | Verfolger 35, Plakat 27, Passant 24 |
| Leningrad | 30 / 40 | 48 / 6 | 77 (28 Arten) | 105 | Verfolger 42, Passant 32, Plakat 27 |
| Wolgograd | 29 / 36 | 37 / 8 | 62 (20 Arten) | 85 | Verfolger 41, Passant 32, Plakat 31 |
| Swerdlowsk | 7 / 35 | 54 / 7 | 61 (26 Arten) | 75 | Verfolger 34, Plakat 27, Passant 22 |
| Nowosibirsk | 14 / 32 | 48 / 5 | 68 (19 Arten) | 65 | Verfolger 39, Plakat 29, Passant 25 |
| Magadan | 24 / 31 | 49 / 8 | 65 (23 Arten) | 88 | Verfolger 37, Passant 30, Plakat 26 |
| Wladiwostok | 17 / 31 | 46 / 8 | 65 (27 Arten) | 87 | Verfolger 37, Passant 33, Plakat 27 |
| Moskau | 12 / 54 | 52 / 7 | 76 (24 Arten) | 97 | Verfolger 47, Plakat 33, Passant 22 |
| Sotschi | 32 / 20 | 77 / 7 | 50 (20 Arten) | 67 | Verfolger 45, Passant 22, Doppelgänger 11 |
| Tbilissi | 8 / 27 | 50 / 11 | 51 (18 Arten) | 53 | Verfolger 33, Passant 27, Beobachter 16 |
| Kiew | 22 / 31 | 44 / 13 | 56 (16 Arten) | 391 | Verfolger 36, Passant 18, Beobachter 17 |
| Odessa | 29 / 40 | 79 / 9 | 52 (16 Arten) | 100 | Verfolger 43, Passant 33, Doppelgänger 24 |
| Taschkent | 28 / 42 | 75 / 12 | 55 (17 Arten) | 95 | Verfolger 46, Passant 35, Doppelgänger 20 |

### Was die Zahlen aufgedeckt haben

| Fund | Ursache | Behebung |
| --- | --- | --- |
| Leute liefen stumm nebenher und gaben nach 26 s auf | Sie waren kaum schneller als der Spieler und sprachen nur, wenn sie ihn ansahen | Sie beeilen sich, sprechen im Nebenhergehen, geben nach 18 s an andere ab |
| Kurze Fragen auf der Flucht: 2 in 300 Läufen | Sie hingen an derselben Regel wie Beinstellen | eigene Regel, jetzt 193 in 300 Läufen |
| Miliz überhörte Alarm bei Routinekontrollen am Schrank | Zustand galt als unterbrechungsfrei | Glocke und Zuruf unterbrechen ihn, solange die Tür zu ist |
| Bus oder Bahn versperrte die Straße für immer | Fahrzeug wartete auf einen unbeobachteten Moment | hupt, setzt zurück oder rückt vor |
| Wladiwostok: 1 von 33 geschafft | Kai ohne Deckung, Hafenbüro mit nur einer Tür | drei Mauern mit Überstieg, zwei Schränke, Fluchtfenster, kürzere Sicht |
| Fünf weitere Plakathäuser mit nur einer Tür | alte Bauweise | Fluchtfenster in Workuta, Norilsk, Leningrad, Wolgograd, Nowosibirsk |

## Schwierigkeit

Dasselbe Programm wie bei 0.14.1. Es kennt alle Wege, blendet und kontert, nutzt aber Überstiege und neue Verstecke nicht gezielt.

| Stufe | 0.14.1 | 0.16.0 |
| --- | --- | --- |
| Erkundung | 41 von 45 (91 %) | 62 von 90 (69 %) |
| Standard, Hauptstädte | 83 von 120 (69 %) | 49 von 150 (33 %) |
| Standard, Zusatznächte | 41 von 60 (68 %) | 24 von 75 (32 %) |
| Albtraum | 15 von 45 (33 %) | 15 von 90 (17 %) |

**Woher der Unterschied kommt:** Mit denselben Startwerten schaffte der Testspieler 61 % in 0.14.1, 52 % mit den Wohnungen und 33 % nach dem neuen Verhalten der Miliz. Alles danach (Bevölkerung, Geister, Alltag) änderte kaum etwas. Es ist also der verlangte Kern: Das Blenden braucht 1,1 Sekunden, und die Jagd geht danach weiter. Einzelne Zahlen zu ändern, blieb in über zehn Versuchen im Zufallsbereich.

**Einordnung:** Ein Drittel ist hart. Ein geübter Mensch reagiert besser als dieses Programm. Ob es stimmt, zeigt erst der Spieltest.

## Balancing vorher und nachher

| Wert | 0.14.1 | 0.16.0 | Stelle |
| --- | --- | --- | --- |
| Blendung | sofort beim Tastendruck | 1,1 s auf dem Gesicht, Abwehr ab 0,25 s | `BEAM` |
| Betäubung draußen / drinnen (Standard) | 2,6 s / 3,6 s | 2,2 s / 3,2 s | `DIFF.stun`, `ROOM_STUN` |
| Batterie je Treffer, Sperre | 15 %, 7,5 s | unverändert; abgebrochener Versuch kostet nichts, 1,4 s Pause | `BEAM.miss` |
| Ausdauer nach geglückter Blendung | nichts | +50 / +42 / +30 % (Erkundung / Standard / Albtraum) | `BEAM.breath` |
| Wut nach der Blendung | keine | 2,0 s, +10 % Tempo; Erkundung 1,2 s | `RAGE`, `PRESSURE` |
| Heiße Spur ohne Sicht | Trab mit Pausen | 70 / 86 / 94 % des Jagdtempos für 3 / 5,5 / 8,5 s | `PRESSURE` |
| Streife | Zufall und Hinweise | 35 / 20 / 15 / 10 / 20 | `BEATS` |
| Schrankkontrolle | nur bei Verdacht | 8–12 %, 30–45 %, 75–90 %, gesehen 97 % | `CLOSET` |
| Erkundung: Sicht, Tempo, Suche | 0,75 / 0,92 / 0,75 | 0,70 / 0,88 / 0,60 | `DIFF` |
| Albtraum: Sicht, Tempo, Reaktion | 1,20 / 1,05 / 0,68 | 1,15 / 1,03 / 0,72 | `DIFF` |
| Erster Kontakt | selten, fester Vorrat je Nacht | nach 10–25 s, Zusatz 8–20 s | `FOLK.first` |
| Nächster Kontakt | höchstens wenige je Nacht | alle 21–36 s, Zusatz 17–29 s | `FOLK.every` |
| Beinstellen | gab es nicht | 35 % je Gelegenheit, Zusatz 45 %, danach 18–30 s Ruhe | `CLASH` |
| Zeit zum Kontern | – | 1,0 / 0,85 / 0,7 s | `CLASH.window` |
| Frage auf der Flucht | – | 50 % je Gelegenheit, alle 11–19 s | `CLASH.haste` |
| Geister | selten, oft ungesehen | erste nach 25–50 s, dann im Mittel 37 s, nur Gesehenes zählt | `GHOST` |
| Folgen eines Geisterangriffs | kurzer Schreck | Lampe 2 s, Sprint 2 s, Sicht 2,5–3 s | `SHOCK` |
| Geisterschränke | gab es nicht | 8–12 % der Schränke, höchstens zwei je Nacht | `CLOSET_GHOST` |

## Bildkosten aus denselben Kameras

`tools/bild-messung.mjs`, Qualität „Mittel“, dieselben Kameras in beiden Fassungen. Rohdaten: [bildkosten-0.14.1-0.16.0.json](bildkosten-0.14.1-0.16.0.json).

| Stadt | Aufrufe draußen, Mittel (Spitze) | Aufrufe drinnen, Mittel (Spitze) | Dreiecke draußen | Dreiecke drinnen |
| --- | --- | --- | --- | --- |
| Workuta | 228 (374) → 248 (373) | 112 (330) → 115 (358) | 206k → 221k | 86k → 95k |
| Norilsk | 195 (350) → 210 (368) | 56 (274) → 57 (250) | 183k → 192k | 44k → 49k |
| Murmansk | 205 (341) → 215 (352) | 106 (299) → 99 (283) | 181k → 190k | 93k → 101k |
| Leningrad | 217 (424) → 217 (440) | 57 (248) → 76 (239) | 245k → 250k | 60k → 90k |
| Wolgograd | 204 (354) → 220 (353) | 55 (223) → 75 (221) | 175k → 184k | 41k → 65k |
| Swerdlowsk | 186 (327) → 204 (338) | 60 (215) → 55 (179) | 158k → 169k | 46k → 49k |
| Nowosibirsk | 227 (375) → 241 (396) | 71 (251) → 88 (405) | 214k → 224k | 64k → 86k |
| Magadan | 182 (352) → 187 (375) | 51 (214) → 51 (176) | 141k → 148k | 36k → 44k |
| Wladiwostok | 195 (336) → 210 (365) | 75 (369) → 79 (384) | 173k → 180k | 58k → 67k |
| Moskau | 227 (426) → 223 (434) | 101 (288) → 96 (254) | 222k → 228k | 83k → 93k |
| Sotschi | 256 (692) → 237 (568) | 275 (485) → 247 (413) | 175k → 183k | 178k → 189k |
| Tbilissi | 216 (474) → 244 (494) | 78 (150) → 82 (143) | 150k → 165k | 25k → 29k |
| Kiew | 200 (421) → 217 (454) | 136 (292) → 117 (296) | 177k → 193k | 100k → 88k |
| Odessa | 221 (429) → 226 (439) | 131 (400) → 132 (418) | 176k → 184k | 79k → 85k |
| Taschkent | 188 (356) → 200 (397) | 146 (380) → 137 (347) | 244k → 255k | 141k → 146k |
| **Mittel** | **+5 %** | **±0 %** | **+5 %** | **+13 %** |

Die erste Messung lag noch bei +25 % draußen und +30 % drinnen. Danach zusammengefasst: Hände (24 sichtbare Teile, jetzt 7), geschlossene Türen, Schränke, Schubladen und Bretter an Überstiegen.

## Bildzeiten

`tools/frame-times.mjs`: dieselbe Kamerafahrt durch beide Fassungen, von der Straße ins Haus, abwechselnd je zehn Bilder, PS1-Filter an. Millisekunden auf einem Rechner ohne Grafikkarte: Nur der Vergleich zählt, **nicht die Höhe**. Rohdaten: [bildzeiten-0.14.1-0.16.0.json](bildzeiten-0.14.1-0.16.0.json).

| Stadt | Bilder | Bildzeit, Mitte | Bildzeit, langsamstes 1 % | Rechenzeit im Hauptfaden, Mitte | Aufrufe, Mitte |
| --- | --- | --- | --- | --- | --- |
| Workuta | 280 | 49,3 → 51,1 (+4 %) | 71,5 → 73,9 (+3 %) | 3,1 → 4,0 (+29 %) | 95 → 115 |
| Moskau | 280 | 55,9 → 64,8 (+16 %) | 92,8 → 96,0 (+3 %) | 3,4 → 4,4 (+29 %) | 166 → 210 |
| Kiew | 280 | 59,2 → 60,6 (+2 %) | 82,0 → 84,5 (+3 %) | 3,2 → 3,9 (+22 %) | 220 → 224 |

- Das langsamste Hundertstel, also die Ruckler, liegt überall nur rund 3 % höher.
- Moskau hat zwei Wohnungen mit offenem Fenster direkt am Weg. Beim ersten Durchgang kosteten sie 50 % mehr Aufrufe. Jetzt hängt vor offenen Fenstern ab 13 Metern eine dunkle Scheibe, Zimmertüren und Kleinkram fremder Räume werden erst aus der Nähe gezeichnet.
- Die Rechenzeit steigt um knapp eine Millisekunde je Bild. Bei 60 Bildern je Sekunde stehen 16,7 zur Verfügung.

## Rechenzeit der Simulation

`npx tsx tools/tick-times.ts 1,10,13,12 90 137`, je Schritt, Spitze in 82 Sekunden Spiel:

| Stadt | Mittel je Schritt | Längster Schritt |
| --- | --- | --- |
| Workuta | 0,07 → 0,14 ms | 13,1 → 4,7 ms |
| Moskau | 0,05 → 0,10 ms | 13,6 → 9,7 ms |
| Kiew | 0,05 → 0,11 ms | 2,8 → 5,9 ms |
| Tbilissi | 0,04 → 0,10 ms | 4,9 → 2,4 ms |

Die Simulation tut etwa doppelt so viel wie vorher und bleibt im Mittel bei einem Zehntel Millisekunde.

In Tbilissi suchte die Fahrzeugplanung alle fünf Sekunden 22 Haltestellen auf einmal durch, das kostete bis zu 55 ms und wäre als Ruckler zu sehen gewesen. Jetzt prüft sie eine je Schritt. Dasselbe gilt für die Suche nach dem nächsten Passanten.

## Speicher

Sieben Stadtwechsel hintereinander (Workuta, Wladiwostok, Workuta, Wladiwostok, Workuta, Kiew, Workuta): Workuta belegt ab dem zweiten Besuch jedes Mal genau 2.477 Netze und 272 Texturen. Nichts bleibt liegen.

## Was nur der Mac zeigen kann

- Bilder je Sekunde und 1 % Low mit PS1-Filter, Ziel 60 und 45
- Ruckler beim Drehen in Menschenmengen und beim Öffnen von Wohnungstüren
- Opera GX selbst; geprüft ist Chromium, dieselbe Technik
