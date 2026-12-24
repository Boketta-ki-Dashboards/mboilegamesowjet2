# Produktionsstand

Stand: 24. Dezember 2026 · Version 0.10.0 „Zehn Städte, zehn Nächte“ · Zweig `claude/modest-wozniak-1sgyq0` · Grundlage: 0.9.1, Commit `a8b1c81`

**Wer hier weiterarbeitet, liest zuerst diese Datei.** Was neu ist, steht in [CHANGELOG.md](../CHANGELOG.md).

## Kurzfassung

Alle zehn Kapitel sind von Anfang bis Ende spielbar. Jede Stadt hat jetzt eine eigene Regel, zwei Fluchtwege und ein eigenes Ende. Es fehlen: Sprachaufnahmen, ein Test auf echter Hardware und ein menschliches Ohr für den Ton.

## Aktuelles Ziel

Vorgabe von Niklas Boketta:

- Das Spiel ist **vorerst nur für ihn selbst**. Keine Veröffentlichung, GitHub Pages bleibt aus, keine automatische Übernahme nach `main`.
- Zuerst soll er es **einmal bis zum Ende durchspielen** können. Was dabei fehlt oder stört, wird als Nächstes erledigt.
- Es bleibt ein Einzelspieler-Spiel.

## Nachweise zum Auftrag 0.10.0

| Nr. | Prüfung | Nachweis |
| --- | --- | --- |
| 1 | Alle Kapitel und 90 Plakate erreichbar, 60 Abschlüsse der letzten Dreiergruppe (6 Reihenfolgen × 10 Städte) | `levels.test.ts`, `campaign-*.test.ts`, `campaign.spec.ts` |
| 2 | Norilsk: vorher 1,8 s vom letzten Plakat bis ins Freie, jetzt mindestens 9,6 s | `tools/finale-paths.ts` auf beiden Ständen, Tabelle unten |
| 3 | Riskantes und vorsichtiges Spiel in Wolgograd, Nowosibirsk und den übrigen Städten | `tools/style-runs.ts`, Abschnitt unten |
| 4 | Geist: geradeaus, schräg unten, am Rand, hinter Tür und Spieler, Abwenden, Deckung, Treffer nahe der Miliz | `night.test.ts` („Geist“), `polar.spec.ts` |
| 5 | Passant, Zeuge, Mischa bei 18, 80 und 100 %, Speichern, Neustart, Kapitelwechsel | `night.test.ts`, `cities.spec.ts` |
| 6 | Blendung, Sperre, Schrank, Zugriff; Abschluss mit offener Karte, gehaltenem E, Überspringen, Wiederholen, letztes Kapitel | `session.test.ts`, `flashlight.test.ts`, `cities.spec.ts` |
| 7 | Produktions-Build, verweigerte Maussperre, Touch im Querformat, Controller, Fokusverlust, defekte Sprachdatei, Konsole ohne Fehler | `cities.spec.ts`, `input.spec.ts`, `start.spec.ts` |
| 8 | Leistung vorher und nachher in denselben Szenen | Tabelle unten |

**Simuliert, nicht echt:** Controller, Touch und Maussperre werden im Test nachgebildet. Grafik läuft ohne Grafikkarte.

Bilder: `docs/evidence/100-*.jpg`. Vorher und nachher aus derselben Kamera: `100-vergleich-*.jpg`. Alle Plakate: `100-plakate.jpg`.

## Tests

| Prüfung | Umfang |
| --- | --- |
| Unit-Tests | 228 Tests |
| Browser-Tests (Chromium) | 28 Tests, darunter die ganze Kampagne |
| WebKit und Firefox | Starttests in der CI. WebKit ist die Engine von Safari, aber nicht Safari selbst. |
| Asset-Prüfung | 252 Dateien mit Lizenz, 31,3 MB, neu mit Prüfung des Maßstabs |
| Tonprüfung | 163 Einzelklänge und alle Schleifen ohne Auffälligkeit |

## Fluchtwege

Freier Sprint vom letzten Fund bis ins Freie in Sekunden. „Vorher“ ist der günstigste Fund in 0.9.1.

| Kapitel | Vorher | Plakat 7 | Plakat 8 | Plakat 9 | Weg А / Б ab Plakat 9 (m) |
| --- | --- | --- | --- | --- | --- |
| Workuta | 2,5 | 37,9 | 35,1 | 11,2 | 54 / 91 |
| Norilsk | 1,8 | 13,2 | 15,4 | 9,6 | 49 / 79 |
| Murmansk | 2,4 | 17,4 | 16,5 | 12,0 | 59 / 97 |
| Leningrad | 3,0 | 16,7 | 32,4 | 13,3 | 71 / 99 |
| Wolgograd | 2,5 | 11,5 | 25,7 | 25,0 | 120 / 143 |
| Swerdlowsk | 2,0 | 9,3 | 11,4 | 23,7 | 135 / 166 |
| Nowosibirsk | 2,6 | 41,8 | 12,5 | 27,8 | 136 / 216 |
| Magadan | 2,3 | 39,7 | 33,9 | 12,1 | 57 / 107 |
| Wladiwostok | 2,3 | 14,3 | 18,7 | 11,0 | 50 / 74 |
| Moskau | 16,4 | 20,6 | 25,9 | 15,3 | 74 / 99 |

## Riskant oder vorsichtig

`npx tsx tools/style-runs.ts <stadt> <läufe>` schickt denselben Testspieler mit denselben Startwerten zweimal los. Riskant heißt: immer rennen, Lampe an. Vorsichtig heißt: gehen, Lampe aus, Lichtkegel abwarten.

| Kapitel | Riskant entkommen | Vorsichtig entkommen | Jagden riskant → vorsichtig |
| --- | --- | --- | --- |
| Workuta | 3 von 12 | 7 von 12 | 7,3 → 7,1 |
| Norilsk | 4 von 6 | 5 von 6 | 4,7 → 6,2 |
| Murmansk | 2 von 6 | 3 von 6 | 5,3 → 5,8 |
| Leningrad | 1 von 6 | 5 von 6 | 6,7 → 5,3 |
| Wolgograd | 2 von 6 | 6 von 6 | 6,2 → 1,8 |
| Swerdlowsk | 0 von 12 | 5 von 12 | 7,4 → 5,4 |
| Nowosibirsk | 2 von 6 | 5 von 6 | 5,8 → 5,2 |
| Magadan | 3 von 6 | 6 von 6 | 6,2 → 3,7 |
| Wladiwostok | 1 von 6 | 5 von 6 | 7,0 → 7,0 |
| Moskau | 2 von 6 | 4 von 6 | 6,2 → 3,0 |

Kleine Stichproben: Sie zeigen die Richtung, keine genauen Quoten.

- **Wolgograd, Startwert 500:** Der riskante Lauf rennt über den Platz und wird nach dem neunten Plakat siebenmal gejagt. Der vorsichtige wartet am Rand, bis der Lichtkreis vorbei ist, und wird ab dem dritten Plakat gar nicht mehr gejagt. Er braucht 373 statt 298 Sekunden.
- **Nowosibirsk, Startwert 500:** Im riskanten Lauf melden zwei Zeugen das Abreißen, der Beamte läuft zu ihnen, und der Lauf endet mit der Festnahme. Der vorsichtige Lauf wird genauso oft gejagt, bricht aber öfter den Sichtkontakt ab und entkommt.
- **Workuta:** Dieser Vergleich deckte einen Fehler im Entwurf auf. Auch langsame Schritte blieben 48 s lesbar, Vorsicht lohnte sich nicht. Jetzt verwehen sie nach 20 s.

## Messwerte 0.9.1 → 0.10.0

`node tools/perf.mjs medium`, beide Stände gleichzeitig auf demselben Rechner gemessen, höchster Wert beim Rundumblick am Start.

| Kapitel | Download (MB) | Zeichenaufrufe | Dreiecke (Tsd.) | Simulation (ms) | Szene (ms) |
| --- | --- | --- | --- | --- | --- |
| Workuta | 17,5 → 19,2 | 625 → 640 | 442 → 467 | 0,65 → 0,49 | 1,19 → 1,45 |
| Norilsk | 17,6 → 19,2 | 612 → 612 | 377 → 380 | 0,55 → 0,53 | 0,94 → 1,29 |
| Murmansk | 16,8 → 18,5 | 509 → 504 | 408 → 423 | 0,62 → 0,70 | 2,11 → 1,90 |
| Leningrad | 16,8 → 17,9 | 549 → 555 | 419 → 420 | 0,56 → 0,47 | 2,03 → 1,79 |
| Wolgograd | 16,9 → 19,0 | 382 → 408 | 282 → 288 | 0,37 → 0,12 | 0,76 → 0,59 |
| Swerdlowsk | 16,8 → 18,5 | 598 → 606 | 285 → 285 | 0,52 → 0,58 | 2,19 → 1,58 |
| Nowosibirsk | 16,8 → 18,5 | 630 → 623 | 376 → 384 | 0,64 → 0,50 | 2,53 → 2,24 |
| Magadan | 16,6 → 18,3 | 510 → 511 | 239 → 254 | 0,42 → 0,73 | 1,02 → 1,32 |
| Wladiwostok | 16,3 → 18,5 | 529 → 533 | 318 → 327 | 0,66 → 0,58 | 1,71 → 1,95 |
| Moskau | 16,7 → 18,6 | 603 → 601 | 362 → 358 | 0,77 → 0,56 | 2,67 → 0,80 |

- Zeichenaufwand praktisch gleich, der Download wächst um 1,1 bis 2,2 MB je Kapitel (neue Klänge, Mischa).
- Die Zeiten schwanken auf diesem ausgelasteten Rechner stark. Sie taugen nur als grobe Kontrolle.
- **Bildraten auf echter Hardware sind nicht gemessen.** Hier gibt es keine Grafikkarte.

## Schwierigkeit

Geschaffte Läufe des automatischen Testspielers in 0.10.0:

| Kapitel | Erkundung (von 10) | Standard (von 24) | Albtraum (von 10) |
| --- | --- | --- | --- |
| Workuta | 10 | 16 | 4 |
| Norilsk | 10 | 21 | 4 |
| Murmansk | 10 | 19 | 5 |
| Leningrad | 10 | 20 | 3 |
| Wolgograd | 10 | 21 | 6 |
| Swerdlowsk | 9 | 15 | 2 |
| Nowosibirsk | 10 | 20 | 6 |
| Magadan | 9 | 21 | 6 |
| Wladiwostok | 10 | 19 | 3 |
| Moskau | 10 | 21 | 1 |
| **Summe** | **98 von 100** | **193 von 240** | **40 von 100** |

0.9.1 lag bei 97 von 100, 76 von 120 und 10 von 80. **Die Zahlen sind nicht direkt vergleichbar:** Der Testspieler geht jetzt Umwege um einen gesehenen Beamten. Kein Lauf blieb hängen. Stellschrauben: `mods` in der jeweiligen `level.ts` und `src/gameplay/difficulty.ts`.

## Bekannte Grenzen

- Nicht auf echtem Mac, iPhone, Controller oder mit echter Grafikkarte getestet.
- **18 Sprechzeilen haben noch keine Aufnahme**, nur Untertitel. Der Export nach ElevenLabs ist vorbereitet, aber nie mit echtem Schlüssel gelaufen, siehe [STIMMEN.md](STIMMEN.md).
- Musik, Durchsagen, Funk und die neuen Geräusche hat niemand angehört. Durchsagen und Funk sind computererzeugt.
- Swerdlowsk bleibt auf „Standard“ das härteste Kapitel.
- Das Mosaik in Wolgograd und die Figur mit dem Schwert sind eigene Entwürfe.
- Sechs Zitate sind allgemein überliefert, aber nicht am Volltext geprüft, siehe [ZITATE.md](ZITATE.md).
- Alle Plakate sind eigene Entwürfe, keine historischen Originale. Straßen und Läden sind erfunden.
- Ein Wechsel der Grafikqualität wirkt bei Geometrie und Licht erst nach Neustart des Kapitels.

## Entscheidungen

- **Regel statt Drehbuch** (0.10.0): Jede Stadt wird über `night.ts` beschrieben. Neue Ereignisse gehören dorthin, nicht in `session.ts`.
- **Mischa** steht auf der Karte, sobald man ihn kennt, spätestens ab Plakat 6. Er ist nie Pflicht.
- **Keine Roboterstimme als Ersatz:** Fehlt eine Aufnahme, bleibt es beim Untertitel.
- **Neuentwicklung statt Umbau** (0.9.0): siehe [LEGACY_AUDIT.md](LEGACY_AUDIT.md).
- **Zeitraum:** Die Geschichte beginnt am 14. Dezember 1976 in Workuta und endet am 14. Dezember 1977 in Moskau.
- **Der Geist ist eine Frau im Kopftuch**, 2,24 m groß. So unterscheidet sie sich im Umriss sofort von der Miliz und passt in die Zeit.
- **Zwei russische Sprecher wurden verworfen:** „irina“ (Lizenz unbekannt) und „ruslan“ (nur nicht-kommerziell).
- **Straßenmöbel** setzt `dress()` in allen Städten automatisch neben die Wege.

## Nächste Schritte

1. Die vier Spieltest-Szenen aus der [Spielanleitung](SPIELANLEITUNG.md) ausprobieren, dann den Mac-Testplan.
2. Stimmen auswählen und die Hörprobe freigeben, siehe [STIMMEN.md](STIMMEN.md).
3. Kapitel durchspielen. Befunde unter „Rückmeldungen“ eintragen und abarbeiten.
4. Logo nach `assets/branding/` hochladen.
5. Später und nur auf Wunsch: GitHub Pages aktivieren.

## Rückmeldungen

- 0.9.0, Spielaufnahme: Lichtringe an Laternen und beim Blenden, zu passive Miliz, Taschen zeigen 1/9 statt 2/9. Alles in 0.9.1 behoben.
- 0.9.1, Auftrag mit drei Bildschirmfotos: letztes Plakat neben Tor 4, Riesenregal im Schnee, Treppenhaus, künstliche Stimmen, starrer Ablauf. Bis auf die Stimmen in 0.10.0 behoben.

## Prompt zum Fortsetzen

> Lies `docs/PRODUCTION_STATUS.md` und `docs/ARCHITECTURE.md`. Arbeite auf dem Zweig `claude/modest-wozniak-1sgyq0` weiter. Prüfe zuerst mit `npm ci`, `npm run check` und `npm run test:e2e`, ob alles grün ist. Erledige dann die nächsten Schritte aus dem Statusdokument. Lass `legacy/` und `Newgame1/` unverändert.
