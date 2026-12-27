# Messwerte 0.14.0 → 0.14.1

Gemessen in der Cloud **ohne Grafikkarte**. Deshalb stehen hier Zeichenaufrufe, Dreiecke und Zeiten im Vergleich, aber **keine Bilder je Sekunde für den Mac**. Die misst nur das Spiel selbst: **Grafik → FPS anzeigen**.

## Bildkosten aus denselben Kameras

`tools/bild-messung.mjs`, Qualität „Mittel“. Je Stadt sechs Orte (Start, zwei Rundenpunkte, drei Innenräume) mal sechs Blickrichtungen. Rohdaten: [bildkosten-0.14.0-0.14.1.json](bildkosten-0.14.0-0.14.1.json).

| Stadt | Aufrufe draußen, Mittel (Spitze) | Aufrufe drinnen, Mittel (Spitze) | Dreiecke draußen | Dreiecke drinnen |
| --- | --- | --- | --- | --- |
| Workuta | 362 (662) → 230 (374) | 360 (761) → 114 (345) | 344k → 207k | 347k → 86k |
| Norilsk | 304 (635) → 196 (350) | 300 (666) → 57 (296) | 316k → 183k | 306k → 45k |
| Murmansk | 285 (573) → 207 (341) | 292 (666) → 109 (309) | 331k → 181k | 318k → 95k |
| Leningrad | 307 (717) → 218 (432) | 336 (694) → 58 (268) | 371k → 245k | 373k → 61k |
| Wolgograd | 276 (540) → 205 (360) | 306 (603) → 56 (234) | 280k → 175k | 275k → 41k |
| Swerdlowsk | 282 (625) → 187 (327) | 282 (565) → 62 (228) | 275k → 159k | 259k → 47k |
| Nowosibirsk | 336 (591) → 228 (379) | 311 (640) → 72 (265) | 333k → 214k | 334k → 66k |
| Magadan | 255 (529) → 183 (352) | 279 (681) → 52 (229) | 238k → 141k | 240k → 36k |
| Wladiwostok | 290 (495) → 195 (336) | 357 (793) → 76 (377) | 302k → 173k | 297k → 58k |
| Moskau | 344 (712) → 230 (426) | 328 (778) → 102 (304) | 349k → 229k | 314k → 83k |
| Sotschi | 503 (2052) → 269 (807) | 620 (1546) → 291 (618) | 319k → 177k | 389k → 182k |
| Tbilissi | 375 (918) → 220 (497) | 396 (934) → 78 (150) | 260k → 150k | 267k → 25k |
| Kiew | 372 (805) → 206 (421) | 384 (983) → 140 (333) | 303k → 179k | 294k → 103k |
| Odessa | 330 (753) → 223 (437) | 350 (898) → 133 (403) | 292k → 176k | 293k → 79k |
| Taschkent | 309 (718) → 191 (362) | 325 (810) → 151 (404) | 354k → 244k | 286k → 142k |
| **Mittel** | **−35 %** | **−70 %** | **−39 %** | **−75 %** |

## Bildzeiten

`tools/frame-times.mjs`: dieselbe Kamerafahrt durch beide Versionen, in Gehtempo vom Freien ins Gebäude, abwechselnd je zehn Bilder. Alle Zeiten in Millisekunden. Die Grafik rechnet hier der Prozessor, deshalb zählt nur der Vergleich, **nicht die Höhe der Werte**. Rohdaten: [bildzeiten-0.14.0-0.14.1.json](bildzeiten-0.14.0-0.14.1.json).

| Stadt | Bilder | Bildzeit, Mitte | Bildzeit, langsamstes 1 % | Rechenzeit im Hauptfaden, Mitte | Rechenzeit, langsamstes 1 % |
| --- | --- | --- | --- | --- | --- |
| Workuta | 280 | 92,4 → 68,6 (−26 %) | 170,5 → 120,3 (−29 %) | 6,6 → 4,8 (−27 %) | 20,8 → 25,4 (+22 %) |
| Moskau | 230 | 116,5 → 96,4 (−17 %) | 219,5 → 194,8 (−11 %) | 7,8 → 5,3 (−32 %) | 19,5 → 15,9 (−18 %) |
| Kiew | 250 | 104,7 → 88,7 (−15 %) | 191,6 → 151,9 (−21 %) | 7,9 → 5,6 (−29 %) | 18,3 → 21,6 (+18 %) |

- **Bildzeit** ist um 15 bis 26 % kürzer, das langsamste Hundertstel um 11 bis 29 %. Das ist weniger als bei den Zeichenaufrufen, weil die Softwaregrafik vor allem Dreiecke rechnet.
- **Rechenzeit im Hauptfaden** ist in der Mitte um 27 bis 32 % kürzer. Beim langsamsten Hundertstel, hier zwei bis drei Bilder, ist **keine klare Verbesserung** zu sehen. Die teuren Einzelbilder waren meist die ersten nach dem Laden, ein Ausreißer von 33 ms ließ sich in zwei Wiederholungen nicht wiederfinden.
- Die Simulation stand dabei still. Ihre Spitzen (Wegsuche, Speichermüll) stehen unten.
- **Pixelarbeit** steckt nicht in diesen Zeiten, das Messfenster war absichtlich winzig. Bei einem Fenster von 1440 × 800 auf einem Retina-Bildschirm, Qualität „Mittel“, rechnet das Spiel mit PS1-Filter jetzt 972 × 540 statt 2160 × 1200 Bildpunkte: 0,52 statt 2,59 Millionen, **80 % weniger**. Ohne PS1-Filter bleibt die Bildgröße gleich.

## Ursachen der Ruckler

| Ursache in 0.14.0 | Kosten | Jetzt |
| --- | --- | --- |
| Mondschatten alle 3 m neu, mit der ganzen Stadt in Originalauflösung | in genau diesem Bild 157 bis 392 Aufrufe und 154.000 bis 220.000 Dreiecke mehr | eigene Schattenkörper, alle 4 m, nur bei Blick nach draußen: 47 bis 127 Aufrufe, in Sotschi und Odessa um 160 |
| Aussenwelt hinter geschlossenen Türen | Moskauer Treppenhaus: 564 Aufrufe, 423.000 Dreiecke | 53 Aufrufe, 23.000 Dreiecke |
| Türen und Schränke in Einzelteilen | 230 bis 300 von 430 bis 630 Aufrufen | je Material verschmolzen |
| Gelände immer ganz | 51.000 bis 80.000 Dreiecke | Kacheln, nur sichtbare |
| Mantel und Körper der Figuren | je Figur bis 38.000 Dreiecke, auch in 60 m | drei Fassungen |
| PS1-Filter über dem vollen Bild | volle Auflösung samt Kantenglättung, sichtbar sind 270 Zeilen | 540 Zeilen |
| Spiegel in Sotschi, zwei je Bild | 520 Aufrufe je Bild | 77 bis 223 |
| Lange Wegsuche in einem einzigen Schritt | bis 21 ms (Mischa), bis 8 ms (Miliz) auf diesem Rechner | Häppchen, halb so viele Knoten |
| Kurzlebige Objekte der Simulation | 6,3 MB je Spielsekunde in Moskau, 11,6 MB in Nowosibirsk | 2,7 MB in Moskau |

Vorher/Nachher aus derselben Kamera, links 0.14.0, rechts 0.14.1: [Kulisse](../evidence/0141-kulisse.jpg), [Fenster](../evidence/0141-fenster.jpg), [Treppenhaus](../evidence/0141-treppenhaus.jpg). Die Blendung in drei Phasen: [Bild](../evidence/0141-blendung.jpg).

## Wege der Miliz

148 zufällige Wege durch Treppenhäuser, Türen und enge Stellen auf allen 15 Karten, Türen geschlossen, Jagdtempo 4 m/s.

| | 0.14.0 | 0.14.1 |
| --- | --- | --- |
| Zeit gegenüber ununterbrochenem Lauf | +6 bis +12 % | ±1 % |
| Neu ansetzen, weil er festhing | 10-mal, neunmal davon an einer Stelle in Tbilissi, die er nie verließ | einmal |

Eine zweite Reihe mit 666 Wegen in zehn Städten: überall angekommen, dreimal kurz neu angesetzt (Sotschi, dieselbe Ecke im Obergeschoss).

## Schwierigkeit

`tools/messung.ts`: Ein Programm spielt mit denselben Startwerten wie bei 0.14.0. Es kennt alle Wege, reagiert aber schlechter als ein geübter Mensch. Nach der Blendung läuft es jetzt weg, statt daneben weiterzuarbeiten. Rohdaten: [0.14.1.json](0.14.1.json).

| Stufe | 0.14.0 | 0.14.1 |
| --- | --- | --- |
| Erkundung | 28 von 30 (nur Zusatznächte) | 41 von 45 (alle Städte) |
| Standard, Hauptstädte | 95 von 120 (79 %) | 83 von 120 (69 %) |
| Standard, Zusatznächte | 73 von 100 (73 %) | 41 von 60 (68 %) |
| Albtraum | 15 von 30 (nur Zusatznächte) | 15 von 45 (alle Städte) |

Am schwersten sind auf „Standard“ Leningrad (5 von 12), Wladiwostok und Tbilissi (je 6 von 12). Kein Lauf blieb hängen.

## Grenzen dieser Messung

- Ohne Grafikkarte lässt sich nicht sagen, wie viele Bilder je Sekunde der Mac erreicht. Weniger Aufrufe und Dreiecke helfen sicher, aber in unbekanntem Maß.
- Der Rechner lief zeitweise deutlich gedrosselt. Ladezeiten sind deshalb nur im direkten Vergleich brauchbar: Laden dauert hier im Mittel etwa ein Fünftel länger, weil mehr vorbereitet wird.
