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
| Kiew | 83 (44) | 13.367 → 14.643 | 304 → 370 (+22 %) | 220 → 304 (+38 %) |
| Odessa | 91 (43) | 9.024 → 10.839 | 311 → 330 (+6 %) | 198 → 292 (+48 %) |
| Taschkent | 76 (37) | 12.360 → 16.847 | 270 → 309 (+14 %) | 274 → 354 (+29 %) |

- **Umgebung:** Chromium ohne Grafikkarte, 480 × 300, Qualität „Mittel“, Mittel aus Startpunkt und zwei Rundenpunkten mit je sechs Blickrichtungen.
- **Richtwert +15 % Zeichenaufrufe:** Kiew liegt mit +22 % darüber. Dort kamen Brücke, Gepäckkeller, Stellwerk und Hang dazu.
- **Fläche der Hauptstädte:** Das Netz ist dort minimal kleiner, weil neue Häuser, Mauern und Gegenstände auf vorher leerem Boden stehen. Neu sind Innenräume und Verbindungen, nicht die Außenfläche.
- **Ladezeit:** Der Aufbau der Welt dauert gleich lang (Workuta 0,53 s alt und neu). Im Softwarebild laden die Hauptstädte bis zu drei Sekunden länger, weil dort jedes Dreieck die CPU kostet. Auf einer echten Grafikkarte ist das nicht gemessen.

## Testspieler

Ein Programm mit echten Eingaben, das die Lösung kennt. Es benutzt Lampe, Schränke und Umwege, aber weder Überstiege noch Mischas Aufträge.

| Stadt | Standard vorher | Standard 0.14 | mittlere Zeit in s | Gespräche je Lauf | Kontrollen je Lauf |
| --- | --- | --- | --- | --- | --- |
| Workuta | 5/8 | 3/8 | 440 → 390 | 1,6 → 3,0 | 0,8 → 0,5 |
| Norilsk | 6/8 | 4/8 | 343 → 334 | 1,5 → 2,2 | 0,5 → 0,6 |
| Murmansk | 7/8 | 8/8 | 359 → 304 | 2,1 → 2,0 | 0,4 → 1,0 |
| Leningrad | 6/8 | 4/8 | 289 → 400 | 1,5 → 2,5 | 1,0 → 1,2 |
| Wolgograd | 4/8 | 6/8 | 345 → 368 | 1,8 → 2,0 | 0,4 → 0,5 |
| Swerdlowsk | 5/8 | 4/8 | 290 → 293 | 1,5 → 2,1 | 1,0 → 0,9 |
| Nowosibirsk | 8/8 | 8/8 | 372 → 340 | 1,4 → 1,9 | 0,2 → 0,5 |
| Magadan | 7/8 | 6/8 | 300 → 335 | 1,0 → 1,8 | 0,2 → 0,0 |
| Wladiwostok | 6/8 | 5/8 | 400 → 353 | 2,5 → 3,1 | 1,1 → 1,1 |
| Moskau | 7/8 | 4/8 | 374 → 451 | 1,9 → 2,4 | 0,6 → 1,0 |
| Sotschi | 8/8 | 18/20 | 120 → 221 | 0,1 → 2,6 | 0,0 → 0,2 |
| Tbilissi | 5/8 | 14/20 | 224 → 264 | 1,1 → 1,8 | 0,0 → 0,1 |
| Kiew | 5/8 | 14/20 | 107 → 244 | 0,3 → 1,1 | 0,2 → 0,1 |
| Odessa | 3/8 | 11/20 | 232 → 204 | 0,9 → 1,9 | 0,1 → 0,3 |
| Taschkent | 6/8 | 12/20 | 84 → 268 | 1,1 → 3,2 | 0,0 → 0,1 |

In keinem der 240 Läufe blieb der Testspieler hängen.

## Zusatznächte

| Nacht | kürzester Weg | Faktor | Erkundung | Standard | Albtraum |
| --- | --- | --- | --- | --- | --- |
| Sotschi | 263 → 438 m | 1,7 | 5/6 | 18/20 | 3/6 |
| Tbilissi | 400 → 641 m | 1,6 | 6/6 | 14/20 | 4/6 |
| Kiew | 229 → 539 m | 2,4 | 6/6 | 14/20 | 6/6 |
| Odessa | 194 → 466 m | 2,4 | 6/6 | 11/20 | 2/6 |
| Taschkent | 213 → 600 m | 2,8 | 4/6 | 12/20 | 4/6 |

Das Ziel von 8 bis 12 aktiven Minuten für einen Menschen ist **nicht nachgemessen**. Der Testspieler sucht und liest nicht.
