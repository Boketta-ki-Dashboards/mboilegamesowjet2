# Messbericht 0.14.0 gegen 0.13.1

Alles maschinell gemessen. **Kein Mensch hat Zeiten gespielt, keine echte Grafikkarte war beteiligt.** Rohdaten: `0.13.1.json`, `0.14.0.json`, `bildkosten-0.13.1-0.14.0.json`.

## Welt und Bildkosten

Objekte = zusätzlich gesetzte Alltagsmotive (0.13.1: 0), ohne die neuen Häuser, Mauern und Maschinen. Fläche = begehbares Wegenetz.

| Stadt | Objekte (Arten) | Fläche m² vorher → nachher | Zeichenaufrufe | Dreiecke (Tsd.) |
| --- | --- | --- | --- | --- |
| Workuta | 73 (36) | 34.691 → 34.549 | 399 → 362 (-9 %) | 298 → 344 (+15 %) |
| Norilsk | 78 (40) | 31.239 → 31.058 | 323 → 304 (-6 %) | 260 → 316 (+22 %) |
| Murmansk | 74 (43) | 25.655 → 25.450 | 318 → 285 (-10 %) | 295 → 331 (+12 %) |
| Leningrad | 73 (34) | 20.138 → 20.002 | 334 → 307 (-8 %) | 327 → 371 (+13 %) |
| Wolgograd | 70 (37) | 35.661 → 35.507 | 300 → 276 (-8 %) | 248 → 280 (+13 %) |
| Swerdlowsk | 74 (43) | 29.665 → 29.469 | 311 → 282 (-9 %) | 234 → 275 (+17 %) |
| Nowosibirsk | 70 (34) | 33.962 → 33.793 | 378 → 336 (-11 %) | 299 → 333 (+12 %) |
| Magadan | 66 (38) | 29.095 → 28.939 | 283 → 255 (-10 %) | 207 → 238 (+15 %) |
| Wladiwostok | 71 (44) | 24.909 → 24.752 | 336 → 290 (-14 %) | 259 → 302 (+17 %) |
| Moskau | 70 (34) | 29.755 → 29.584 | 370 → 344 (-7 %) | 321 → 349 (+9 %) |
| Sotschi | 80 (41) | 16.244 → 18.175 | 437 → 503 (+15 %) | 267 → 319 (+19 %) |
| Tbilissi | 98 (45) | 8.450 → 12.471 | 329 → 375 (+14 %) | 213 → 260 (+22 %) |
| Kiew | 83 (44) | 13.367 → 14.634 | 304 → 370 (+22 %) | 220 → 304 (+38 %) |
| Odessa | 91 (43) | 9.024 → 10.839 | 311 → 330 (+6 %) | 198 → 292 (+48 %) |
| Taschkent | 76 (37) | 12.360 → 16.847 | 270 → 309 (+14 %) | 274 → 354 (+29 %) |

- **Umgebung:** Chromium ohne Grafikkarte, 480 × 300, Qualität „Mittel“, Mittel aus Startpunkt und zwei Rundenpunkten mit je sechs Blickrichtungen.
- **Richtwert +15 % Zeichenaufrufe:** Kiew liegt mit +22 % darüber. Dort kamen Brücke, Gepäckkeller, Stellwerk und Hang dazu.
- **Fläche der Hauptstädte:** Das Netz ist dort minimal kleiner, weil neue Häuser, Mauern und Gegenstände auf vorher leerem Boden stehen. Neu sind Innenräume und Verbindungen, nicht die Außenfläche.
- **Ladezeit:** Der Aufbau der Welt dauert gleich lang (Workuta 0,53 s alt und neu). Im Softwarebild laden die Hauptstädte bis zu drei Sekunden länger, weil dort jedes Dreieck die CPU kostet. Auf einer echten Grafikkarte ist das nicht gemessen.

## Testspieler

Ein Programm mit echten Eingaben, das die Lösung kennt. Es benutzt Lampe, Schränke und Umwege, aber weder Überstiege noch Mischas Aufträge. Startwerte 100, 137, 174 und so weiter.

| Stadt | Standard 0.13.1 | Standard 0.14 | mittlere Zeit in s | Gespräche je Lauf | Kontrollen je Lauf |
| --- | --- | --- | --- | --- | --- |
| Workuta | 5/8 | 11/12 | 440 → 413 | 1,6 → 3,1 | 0,8 → 0,7 |
| Norilsk | 6/8 | 11/12 | 343 → 302 | 1,5 → 1,9 | 0,5 → 0,5 |
| Murmansk | 7/8 | 12/12 | 359 → 304 | 2,1 → 2,1 | 0,4 → 1,2 |
| Leningrad | 6/8 | 8/12 | 289 → 365 | 1,5 → 2,1 | 1,0 → 0,8 |
| Wolgograd | 4/8 | 9/12 | 345 → 368 | 1,8 → 2,2 | 0,4 → 0,4 |
| Swerdlowsk | 5/8 | 6/12 | 290 → 293 | 1,5 → 2,2 | 1,0 → 1,0 |
| Nowosibirsk | 8/8 | 12/12 | 372 → 361 | 1,4 → 1,7 | 0,2 → 0,6 |
| Magadan | 7/8 | 10/12 | 300 → 307 | 1,0 → 1,8 | 0,2 → 0,2 |
| Wladiwostok | 6/8 | 9/12 | 400 → 286 | 2,5 → 2,8 | 1,1 → 1,2 |
| Moskau | 7/8 | 7/12 | 374 → 372 | 1,9 → 1,8 | 0,6 → 1,0 |
| Sotschi | 8/8 | 16/20 | 120 → 221 | 0,1 → 2,5 | 0,0 → 0,2 |
| Tbilissi | 5/8 | 14/20 | 224 → 264 | 1,1 → 1,8 | 0,0 → 0,1 |
| Kiew | 5/8 | 17/20 | 107 → 268 | 0,3 → 1,3 | 0,2 → 0,3 |
| Odessa | 3/8 | 14/20 | 232 → 220 | 0,9 → 1,9 | 0,1 → 0,3 |
| Taschkent | 6/8 | 12/20 | 84 → 268 | 1,1 → 3,2 | 0,0 → 0,1 |

**Summe:** Hauptstädte 95 von 120, Zusatznächte 73 von 100. In keinem der 280 Läufe blieb der Testspieler hängen.

**Nicht ganz gleich gemessen:** Der Testspieler von 0.14 rennt im Finale zum Ausgang durch, wenn der Weg frei ist. Der von 0.13.1 konnte das nicht. Workuta und Leningrad sind in 0.14 etwas nachsichtiger eingestellt.

## Zusatznächte

| Nacht | kürzester Weg | Faktor | Schritte | Auswahl mit Folgen | Erkundung | Standard | Albtraum |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sotschi | 263 → 438 m | 1,7 | 7 | 0 → 2 | 5/6 | 16/20 | 3/6 |
| Tbilissi | 400 → 641 m | 1,6 | 8 | 0 → 3 | 6/6 | 14/20 | 4/6 |
| Kiew | 229 → 539 m | 2,4 | 7 | 1 → 3 | 6/6 | 17/20 | 3/6 |
| Odessa | 194 → 466 m | 2,4 | 6 | 1 → 2 | 6/6 | 14/20 | 2/6 |
| Taschkent | 213 → 600 m | 2,8 | 7 | 1 → 3 | 5/6 | 12/20 | 3/6 |

„Auswahl mit Folgen“ zählt Stellen, an denen ein Fehlgriff möglich ist und Lärm macht. Fluchtweg, Strom, Kabine und Last kommen als freie Entscheidungen dazu.

Das Ziel von 8 bis 12 aktiven Minuten für einen Menschen ist **nicht nachgemessen**. Der Testspieler sucht und liest nicht.

## Gangarten

Je acht Läufe mit denselben Startwerten auf „Standard“ (`STIL=schleichen npx tsx tools/messung.ts 12,1 8 normal`).

| Stadt | Gangart | geschafft | mittlere Laufzeit in s | Gespräche | Meldungen | Jagden |
| --- | --- | --- | --- | --- | --- | --- |
| Workuta | dauernd geduckt, ohne Lampe | 0/8 | 504 | 3,3 | 0,8 | 7,2 |
| Workuta | normal | 7/8 | 411 | 2,9 | 1,5 | 3,4 |
| Workuta | dauernd rennend, mit Lampe | 1/8 | 148 | 0,8 | 0,8 | 1,6 |
| Tbilissi | dauernd geduckt, ohne Lampe | 3/8 | 405 | 3,0 | 0,1 | 5,5 |
| Tbilissi | normal | 4/8 | 235 | 1,6 | 0,0 | 3,9 |
| Tbilissi | dauernd rennend, mit Lampe | 3/8 | 109 | 0,5 | 0,4 | 1,4 |

- Wer rennt, wird seltener angesprochen: Rennende gelten nicht als ansprechbar.
- Dauerndes Ducken ist in Workuta zu langsam, die Miliz holt über die Spuren auf. Ruhiges Gehen ohne Lampe schaffte dort 7 von 8 Läufen, Dauerrennen 3 von 8 (`tools/style-runs.ts 1 8`).
- **Tbilissi hatte im Vergleichsvideo null Gespräche.** Ursache war kein Zählfehler: Es gab dort je Lauf nur 0,25 Passanten, die von sich aus auf den Spieler zugehen konnten. Jetzt sind es 1,8 Gespräche je Lauf.
