# Messwerte 0.16.0 → 0.17.0

Alles hier stammt aus der Cloud: gerechnete Spielläufe ohne Bild und ein Browser **ohne Grafikkarte**. **Kein Wert ist eine Bildrate vom Mac.** Die misst nur das Spiel selbst: **Grafik → FPS anzeigen**.

## Kurz

- An denselben Kameras zeichnet 0.17 im Mittel **2 % mehr Aufrufe und 1 % mehr Dreiecke** als 0.16, trotz Tasche, Anhänger, Handschuhen und umwerfbaren Hindernissen.
- **Jekaterinburg** kostet nach dem Umbau 7 % mehr Aufrufe. **Omsk, Kasan und Tschernobyl** liegen im Rahmen der alten Karten, Kasan am oberen Rand.
- Die Bildzeit auf derselben Kamerafahrt ist praktisch gleich geblieben.

## Bildkosten aus denselben Kameras

`tools/bild-messung.mjs`, Qualität „Mittel“, 18 Blicke draußen und 18 drinnen je Karte, Mittelwerte. Rohdaten: [bildkosten-0.16.0-0.17.0.json](bildkosten-0.16.0-0.17.0.json).

| Stadt | Aufrufe draußen | Dreiecke draußen | Aufrufe drinnen | teuerster Blick, Aufrufe |
| --- | --- | --- | --- | --- |
| Workuta | 237 → 238 (±0 %) | 215.707 → 215.280 (±0 %) | 116 → 118 | 375 → 392 |
| Norilsk | 204 → 206 (+1 %) | 190.312 → 190.736 (±0 %) | 59 → 60 | 368 → 372 |
| Murmansk | 214 → 217 (+1 %) | 190.283 → 190.767 (±0 %) | 101 → 101 | 346 → 354 |
| Leningrad | 216 → 221 (+2 %) | 250.145 → 252.435 (+1 %) | 77 → 78 | 434 → 445 |
| Wolgograd | 215 → 217 (+1 %) | 181.545 → 182.411 (±0 %) | 76 → 75 | 355 → 358 |
| Jekaterinburg | 198 → 212 (+7 %) | 166.804 → 183.138 (+10 %) | 57 → 59 | 332 → 356 |
| Nowosibirsk | 238 → 241 (+1 %) | 222.711 → 223.576 (±0 %) | 89 → 88 | 398 → 388 |
| Magadan (Archiv) | 184 → 187 (+2 %) | 146.674 → 146.979 (±0 %) | 52 → 51 | 365 → 372 |
| Wladiwostok | 204 → 208 (+2 %) | 178.114 → 179.949 (+1 %) | 80 → 80 | 368 → 373 |
| Moskau | 222 → 226 (+2 %) | 226.609 → 227.649 (±0 %) | 96 → 95 | 435 → 427 |
| Sotschi | 236 → 242 (+3 %) | 182.500 → 185.079 (+1 %) | 256 → 260 | 568 → 578 |
| Tbilissi | 230 → 233 (+1 %) | 160.575 → 159.522 (-1 %) | 83 → 85 | 494 → 497 |
| Kiew | 215 → 218 (+1 %) | 191.091 → 193.398 (+1 %) | 119 → 121 | 445 → 453 |
| Odessa | 224 → 226 (+1 %) | 182.016 → 181.326 (±0 %) | 133 → 134 | 439 → 451 |
| Taschkent | 194 → 199 (+3 %) | 253.207 → 255.259 (+1 %) | 138 → 141 | 348 → 371 |
| Prag (neu) | 164 | 175.835 | 98 | 324 |
| Ordschonikidse (Archiv) (neu) | 222 | 194.650 | 87 | 414 |
| Grosny (neu) | 225 | 191.467 | 87 | 434 |
| Omsk (neu) | 215 | 189.215 | 113 | 440 |
| Kasan (neu) | 268 | 216.422 | 86 | 502 |
| Tschernobyl (neu) | 207 | 181.567 | 131 | 424 |

Die Zeilen ohne Pfeil sind neue Karten ohne Vorgänger. Gemessen wurden die alten Karten vor dem Nachtrag, Jekaterinburg und die drei neuen danach.

## Bildzeiten

`tools/frame-times.mjs`: dieselbe Kamerafahrt durch beide Fassungen, von der Straße ins Haus, abwechselnd je zehn Bilder, PS1-Filter an. Millisekunden auf einem Rechner ohne Grafikkarte: Nur der Vergleich zählt, **nicht die Höhe**. Rohdaten: [bildzeiten-0.16.0-0.17.0.json](bildzeiten-0.16.0-0.17.0.json).

| Stadt | Bilder | Bildzeit, Mitte | Bildzeit, 95 % | Rechenzeit im Hauptfaden, Mitte | Aufrufe, Mitte |
| --- | --- | --- | --- | --- | --- |
| Workuta | 100 | 72,9 → 69,7 (−4 %) | 105,4 → 106,0 (+1 %) | 6,4 → 5,6 | 97 → 99 |
| Moskau | 140 | 81,2 → 79,1 (−3 %) | 170,3 → 133,6 (−22 %) | 6,7 → 6,0 | 191 → 196 |
| Kiew | 150 | 83,5 → 85,5 (+2 %) | 117,4 → 119,4 (+2 %) | 6,7 → 6,8 | 249 → 260 |

Das langsamste Hundertstel besteht hier aus ein bis zwei Bildern und springt von Lauf zu Lauf: 119 → 132, 242 → 329 und 148 → 137 ms. Daraus lässt sich nichts ableiten, ob es auf dem Mac ruckelt. **Das muss Niklas messen.**

## Rechenzeit der Simulation

`npx tsx tools/tick-times.ts 1,10,13 60 137`, beide Fassungen nacheinander auf ruhigem Rechner:

| Stadt | Mittel je Schritt | 99,9 % | längster Schritt |
| --- | --- | --- | --- |
| Workuta | 0,22 → 0,21 ms | 1,9 → 2,4 ms | 4,1 → 5,0 ms |
| Moskau | 0,15 → 0,19 ms | 1,5 → 3,5 ms | 5,7 → 4,5 ms |
| Kiew | 0,15 → 0,18 ms | 1,8 → 2,5 ms | 3,3 → 3,1 ms |
| Omsk (neu) | 0,23 ms | 4,6 ms | 8,8 ms |
| Kasan (neu) | 0,22 ms | 5,0 ms | 5,9 ms |
| Tschernobyl (neu) | 0,09 ms | 6,2 ms | 7,0 ms |

Bei 60 Bildern je Sekunde stehen 16,7 ms zur Verfügung.

## Balance: 20 Läufe je Karte

`tools/statistik.ts`, Stufe „Normal“, feste Startwerte, 380 Läufe ohne Bild: zwölf zielstrebig mit Lampe, drei ohne jede Blendung, fünf nur spazieren. **Gewertet werden die 15, die das Ziel verfolgen.** Rohdaten: [0.17.0.json](0.17.0.json).

| Stadt | geschafft von 15 (0.16 → 0.17) | Dauer, Mitte | Jagden | mittlere Jagd | Strahl begonnen / geblendet | Schrankkontrollen | Arten Horrorereignis | nicht erreichbar / hing fest |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Workuta | 4 → 4 | 7:18 | 67 | 17,9 s | 49 / 44 | 10 | 31 | 0 / 0 |
| Leningrad | 3 → 5 | 5:25 | 34 | 16,7 s | 27 / 23 | 6 | 30 | 0 / 0 |
| Norilsk | 5 → 6 | 4:37 | 28 | 32,9 s | 28 / 25 | 5 | 22 | 0 / 0 |
| Wladiwostok | 2 → 2 | 6:51 | 60 | 16,5 s | 49 / 44 | 4 | 29 | 0 / 0 |
| Wolgograd | 6 → 6 | 5:34 | 39 | 18,7 s | 23 / 18 | 7 | 23 | 0 / 0 |
| Jekaterinburg | 7 → 9 | 5:32 | 31 | 16,6 s | 29 / 27 | 4 | 31 | 0 / 0 |
| Murmansk | 7 → 7 | 5:04 | 40 | 26,6 s | 35 / 34 | 5 | 26 | 0 / 0 |
| Omsk | 7 | 5:34 | 44 | 18,3 s | 37 / 36 | 4 | 25 | 0 / 0 |
| Nowosibirsk | 5 → 9 | 5:42 | 22 | 27,1 s | 26 / 24 | 13 | 29 | 0 / 0 |
| Moskau | 4 → 6 | 6:14 | 20 | 29,7 s | 27 / 24 | 6 | 26 | 0 / 0 |
| Kasan | 5 | 6:38 | 32 | 27,5 s | 27 / 26 | 7 | 27 | 0 / 0 |
| Sotschi | 5 → 5 | 3:40 | 41 | 17,4 s | 31 / 26 | 8 | 20 | 0 / 0 |
| Tbilissi | 4 → 4 | 6:36 | 41 | 19,5 s | 43 / 40 | 4 | 20 | 0 / 0 |
| Kiew | 5 → 3 | 4:28 | 39 | 18,1 s | 49 / 45 | 5 | 12 | 0 / 0 |
| Odessa | 6 → 7 | 4:17 | 48 | 15,5 s | 32 / 28 | 11 | 11 | 0 / 0 |
| Taschkent | 4 → 5 | 4:34 | 43 | 19,5 s | 39 / 35 | 5 | 16 | 0 / 0 |
| Prag | 3 | 5:07 | 29 | 19 s | 36 / 32 | 7 | 12 | 0 / 0 |
| Tschernobyl | 9 | 6:43 | 36 | 15,7 s | 14 / 10 | 12 | 17 | 0 / 0 |
| Grosny | 1 | 8:36 | 45 | 15,1 s | 49 / 39 | 11 | 17 | 0 / 0 |

- **Gesamt: 103 von 285 (36 %).** Auf den 14 Karten, die es in beiden Fassungen gibt: 67 → 78 von 210 (32 → 37 %). Die Schwierigkeit ist also gleich geblieben.
- Das Programm benutzt **weder Tasche noch umwerfbare Hindernisse noch den Ausbruch aus dem Schrank absichtlich**. Ein Mensch hat hier mehr Möglichkeiten, als die Zahl zeigt.
- **Prag und Grosny** waren mit 0 und 1 von 15 zu hart. Mit weniger Zeugen und etwas langsamerer Miliz sind es 3 und 1, auf „Erkundung“ 6 und 6. Grosny bleibt als letzte Nacht die schwerste Karte.
- In der ersten Runde hingen zwei Läufe fest, und ein Empfänger im Park von Prypjat war zu Fuß nicht erreichbar. Die Ursachen stehen unten; alle sind behoben.

## Was die Prüfungen aufgedeckt haben

- **Prypjat stürzte ab**, sobald die Karte die Fluchtwege einzeichnen wollte. Gefunden im Browsertest, behoben, `night.test.ts` prüft es jetzt auf allen Karten.
- **Zweiter Fluchtweg endete am falschen Ausgang:** In Nächten mit zwei Ausgängen lief die zweite Linie auf der Karte zum ersten. Behoben.
- **Blick ins Leere hinter dem Geheimregal:** seit 0.16 in fast allen Städten, wenn man in der rechten Wohnung das Regal öffnet. Behoben, `homes.test.ts` prüft alle.
- **Eingesperrt in der verschlossenen Wohnung:** Wer über den Balkon hineinkam, brauchte von innen einen Schlüssel für die eigene Tür. Jetzt dreht man den Riegel auf. Der Fehler war seit 0.16 im Spiel.
- **Kanalbrücke in Kasan:** Das Geländer ragte unter die Brücke, der Weg darunter war zu niedrig.
- **Podest am Riesenrad:** Der Rand war im Wegenetz gesperrt, der dritte Empfänger lag auf einer Insel. Der neue Test flutet die Karte vom Start aus.
- **Durchlaufbare Körper** auf den neuen Karten: Dampfer, Eisschollen, Feuerturm, Kremltürme, Zirkus, Schiffschaukeln, untere Gondeln, Brunnen, ein Baum in der Universität. Alle haben jetzt Kollision oder stehen woanders.
- **Der Unbekannte** stand anfangs schon nach zehn Sekunden neben dem Spieler. Er erscheint jetzt erst, wenn die Wohnung gefunden ist.

## Was nur der Mac zeigen kann

FPS und 1 % Low in den neuen Karten, das Aufreißen des Kartenfensters bei der Ankunft, Omsk mitten im Sturm und Kasan mit Blick auf den Kreml. Anleitung: [SPIELTEST_0.17.md](../SPIELTEST_0.17.md).
