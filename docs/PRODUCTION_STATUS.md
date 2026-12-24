# Produktionsstand

Stand: 24. Dezember 2026 · Version 0.9.1 „The Polar Night Update“ · Zweig `claude/modest-wozniak-1sgyq0`

**Wer hier weiterarbeitet, liest zuerst diese Datei.** Was neu ist, steht in [CHANGELOG.md](../CHANGELOG.md).

## Kurzfassung

Alle zehn Kapitel sind von Anfang bis Ende spielbar. 0.9.1 behebt die Lichtringe und die passive Miliz und bringt Geist, Regie, Bewohner, neue Klänge und den begehbaren Milchladen. Nicht geprüft sind echte Grafikkarten, echte Controller und der Klang mit menschlichen Ohren.

## Aktuelles Ziel

Vorgabe von Niklas Boketta nach Version 0.9.0:

- Das Spiel ist **vorerst nur für ihn selbst**. Keine Veröffentlichung, GitHub Pages bleibt aus.
- Zuerst soll er es **einmal bis zum Ende durchspielen** können. Was dabei fehlt oder stört, wird als Nächstes erledigt.
- Es bleibt ein Einzelspieler-Spiel. Mehrspieler ist kein Thema dieser Phase.

## Prüffälle aus dem Auftrag 0.9.1

| Nr. | Prüfung | Nachweis |
| --- | --- | --- |
| 01, 02 | Start ohne Fehler, alle Kapitel laden | `start.spec.ts`, `campaign.spec.ts` |
| 03, 29 | Plakate erreichbar, Kapitel abschließbar | `levels.test.ts`, `campaign-*.test.ts`, `campaign.spec.ts` |
| 04, 15 | Miliz nach Plakat 1 und Geist nach Plakat 3 stehen in freier Sicht, in allen zehn Städten | `polar.test.ts` |
| 05 bis 10 | Aktivität, Jagd bei Sicht, kein Durchlaufen, kein Zugriff durch Wände, Nähe in der Abklingzeit, Blendung | `polar.test.ts` |
| 11, 12 | Blenden kostet genau 10, sperrt genau 5 s | `polar.test.ts`, `flashlight.test.ts` |
| 13, 14 | Schrank rechtzeitig sicher, zu spät tödlich | `session.test.ts` |
| 16 bis 19 | Geist: Blick, Zitat, nie tödlich, nie zugleich mit der Miliz | `polar.test.ts`, `polar.spec.ts` |
| 20, 21 | Milchladen begehbar, Miliz kommt hinein und wieder heraus | `polar.test.ts` |
| 22 | Bewohner blockieren nichts | `polar.test.ts`, alle Städte |
| 23, 24 | Taschen, HUD und Karte aktuell, Wechsel bei 3 und 6 | `polar.spec.ts`, `vorkuta.spec.ts` |
| 25, 26 | Keine Lichtringe an Laternen und beim Blenden | `polar.spec.ts` bildet das Rechenverhalten echter Grafikkarten nach |
| 27, 28 | Pause, Neustart, alte Spielstände | `polar.spec.ts`, `save.test.ts` |
| 30 | Controller, Touch, Tastatur | `input.spec.ts`, `vorkuta.spec.ts` (Controller simuliert) |

Bilder: `docs/evidence/091-*.jpg`, Lichtfehler vorher und nachher: `docs/evidence/licht-*.jpg`.

## Tests

| Prüfung | Umfang |
| --- | --- |
| Unit-Tests | 149 Tests |
| Browser-Tests (Chromium) | 21 Tests, darunter die ganze Kampagne |
| WebKit und Firefox | Starttests in der CI. WebKit ist die Engine von Safari, aber nicht Safari selbst. |
| Asset-Prüfung | 247 Dateien mit Lizenz, 29,6 MB |
| Tonprüfung | `python3 tools/audio-check.py`: 148 Einzelklänge und alle Schleifen ohne Auffälligkeit |

## Messwerte 0.9.0 → 0.9.1

`node tools/perf.mjs medium`, höchster Wert beim Rundumblick am Start.

| Kapitel | Download (MB) | Zeichenaufrufe | Dreiecke (Tsd.) | Simulation (ms) | Szene (ms) |
| --- | --- | --- | --- | --- | --- |
| Workuta | 12,5 → 18,0 | 557 → 625 | 370 → 442 | 0,20 | 0,22 |
| Norilsk | 12,9 → 18,1 | 585 → 612 | 348 → 377 | 0,18 | 0,64 |
| Murmansk | 12,3 → 17,3 | 476 → 509 | 363 → 408 | 0,15 | 0,53 |
| Leningrad | 11,7 → 16,8 | 529 → 549 | 419 → 419 | 0,29 | 0,60 |
| Wolgograd | 12,4 → 17,5 | 377 → 382 | 269 → 282 | 0,21 | 0,59 |
| Swerdlowsk | 12,2 → 17,4 | 589 → 598 | 278 → 285 | 0,08 | 0,37 |
| Nowosibirsk | 12,1 → 17,3 | 607 → 630 | 352 → 376 | 0,22 | 0,45 |
| Magadan | 12,2 → 17,2 | 491 → 510 | 219 → 239 | 0,13 | 0,45 |
| Wladiwostok | 11,8 → 16,8 | 520 → 529 | 292 → 318 | 0,10 | 0,31 |
| Moskau | 11,8 → 17,2 | 578 → 603 | 322 → 362 | 0,13 | 0,49 |

- Vor 0.9.1 wurden in der Szene bis zu 42 Shader erst beim ersten Bild und in Schreckmomenten übersetzt, jetzt keiner mehr.
- **Bildraten auf echter Hardware sind nicht gemessen.** Hier gibt es keine Grafikkarte.

## Schwierigkeit

Geschaffte Läufe des automatischen Testspielers, 0.9.0 → 0.9.1:

| Kapitel | Erkundung (von 10) | Standard (von 12) | Hart (von 8) |
| --- | --- | --- | --- |
| Workuta | 10 → 10 | 5 → 8 | 1 |
| Norilsk | 7 → 10 | 5 → 10 | 2 |
| Murmansk | 10 → 10 | 9 → 10 | 1 |
| Leningrad | 8 → 9 | 2 → 6 | 1 |
| Wolgograd | 10 → 10 | 2 → 5 | 0 |
| Swerdlowsk | 8 → 10 | 2 → 3 | 1 |
| Nowosibirsk | 10 → 9 | 5 → 9 | 1 |
| Magadan | 10 → 10 | 5 → 9 | 1 |
| Wladiwostok | 10 → 10 | 8 → 8 | 1 |
| Moskau | 9 → 9 | 9 → 8 | 1 |
| **Summe** | **92 → 97 von 100** | **52 → 76 von 120** | **5 → 10 von 80** |

Swerdlowsk bleibt auf „Standard“ das härteste Kapitel. Der Testspieler sieht sich nie um und erschrickt nicht. Menschen werden andere Werte haben. Stellschrauben: `mods` in der jeweiligen `level.ts` und `src/gameplay/difficulty.ts`.

## Bekannte Grenzen

- Nicht auf echtem Mac, iPhone, Controller oder mit echter Grafikkarte getestet.
- Musik, Stimmen und Geräusche hat niemand angehört. Die Milizstimmen stammen aus einer Sprachsynthese mit russischen Sprechern, die Durchsagen weiterhin aus dem älteren, künstlicheren Verfahren.
- Der Geist erscheint bei manchen Läufen erst nach ein bis zwei Minuten im Bild, wenn man sich nie umsieht.
- Sechs Zitate sind allgemein überliefert, aber nicht am Volltext geprüft, siehe [ZITATE.md](ZITATE.md).
- Alle Plakate sind eigene Entwürfe, keine historischen Originale. Straßen und Läden sind erfunden.
- Ein Wechsel der Grafikqualität wirkt bei Geometrie und Licht erst nach Neustart des Kapitels.

## Entscheidungen

- **Neuentwicklung statt Umbau** (0.9.0): siehe [LEGACY_AUDIT.md](LEGACY_AUDIT.md).
- **Zeitraum:** Die Geschichte beginnt am 14. Dezember 1976 in Workuta und endet am 14. Dezember 1977 in Moskau.
- **Der Geist ist eine Frau im Kopftuch**, 2,24 m groß. So unterscheidet sie sich im Umriss sofort von der Miliz und passt in die Zeit.
- **Zwei russische Sprecher wurden verworfen:** „irina“ (Lizenz unbekannt) und „ruslan“ (nur nicht-kommerziell).
- **Straßenmöbel** setzt `dress()` in allen Städten automatisch neben die Wege.

## Nächste Schritte

1. Mac-Testplan aus der [Spielanleitung](SPIELANLEITUNG.md) durchgehen, zuerst den Abschnitt „neu in 0.9.1“.
2. Kapitel durchspielen. Befunde unter „Rückmeldungen“ eintragen und abarbeiten.
3. Logo nach `assets/branding/` hochladen.
4. Swerdlowsk auf „Standard“ nach dem Spieltest nachjustieren.
5. Später und nur auf Wunsch: GitHub Pages aktivieren.

## Rückmeldungen

- 0.9.0, Spielaufnahme: Lichtringe an Laternen und beim Blenden, zu passive Miliz, Taschen zeigen 1/9 statt 2/9. Alles in 0.9.1 behoben.

## Prompt zum Fortsetzen

> Lies `docs/PRODUCTION_STATUS.md` und `docs/ARCHITECTURE.md`. Arbeite auf dem Zweig `claude/modest-wozniak-1sgyq0` weiter. Prüfe zuerst mit `npm ci`, `npm run check` und `npm run test:e2e`, ob alles grün ist. Erledige dann die nächsten Schritte aus dem Statusdokument. Lass `legacy/` und `Newgame1/` unverändert.
