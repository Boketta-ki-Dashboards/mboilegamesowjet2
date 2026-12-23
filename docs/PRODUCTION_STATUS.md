# Produktionsstand

Stand: 23. Dezember 2026 · Version 0.9.0 · Zweig `claude/modest-wozniak-1sgyq0`

**Wer hier weiterarbeitet, liest zuerst diese Datei.**

## Kurzfassung

Alle zehn Kapitel sind von Anfang bis Ende spielbar, mit 90 erreichbaren Plakaten, Verfolger, Karte, Schränken, Speichern und Finale. Nicht geprüft sind echte Macs, echte Controller, echte Grafikkarten und der Klang mit menschlichen Ohren. Deshalb heißt der Stand 0.9.0 und nicht 1.0.

## Aktuelles Ziel

Vorgabe von Niklas Boketta nach Version 0.9.0:

- Das Spiel ist **vorerst nur für ihn selbst**. Keine Veröffentlichung, GitHub Pages bleibt aus.
- Zuerst soll er es **einmal bis zum Ende durchspielen** können. Was dabei fehlt oder stört, wird als Nächstes erledigt.
- Es bleibt ein Einzelspieler-Spiel. Mehrspieler ist kein Thema dieser Phase.

## Definition of Done

| Punkt (P0) | Stand | Nachweis |
| --- | --- | --- |
| Echtes 3D-Spiel startet ohne Skriptfehler | erfüllt | E2E-Tests brechen bei jedem Konsolenfehler ab |
| Vorkuta vollständig mit Innenräumen, Schnee, Plakaten an Wänden | erfüllt | `docs/evidence/l01-*`, Levelprüfung |
| Sichtbarer, animierter Spielerkörper, Intro-Kamerafahrt | erfüllt | Bilder `l01-01`, `l01-02` |
| Verfolger erkennbar, hörbar, Jagd ab Plakat 3, tödlicher Zugriff, Neustart | erfüllt, Klang nur gemessen | `militia.test.ts`, `vorkuta.spec.ts`, Bilder `l01-07` bis `l01-12` |
| 9 Plakate je Kapitel, 3-6-9 auch bei offener Karte | erfüllt | `progress.test.ts` (alle 216 Reihenfolgen), `vorkuta.spec.ts` |
| Stun kostet genau 10 Punkte, 5 s Sperre | erfüllt | `flashlight.test.ts`, `session.test.ts` |
| Schrank rechtzeitig sicher, zu spät tödlich | erfüllt | `session.test.ts` |
| Kollision, Türen, keine Sackgassen im Ablauf | erfüllt, soweit automatisch prüfbar | Testspieler in über 200 Läufen ohne Hänger |
| Kapitelabschluss, Speichern, Übergang | erfüllt | `campaign.spec.ts` |
| Zehn eigene Städte, 90 Plakate, Finale | erfüllt | `levels.test.ts`, `campaign.spec.ts` |
| Alle Assets im Build und mit Lizenz | erfüllt | `npm run validate:assets` (233 Dateien) |
| Sauberer Build und Tests | erfüllt | GitHub Actions, [Lauf 51340375148](https://github.com/Boketta-ki-Dashboards/mboilegamesowjet2/actions/runs/51340375148) zu Commit `a17d357` |

| Punkt (P1) | Stand |
| --- | --- |
| Menü und Studio-Branding | Menü fertig. Das Logo fehlt, im Spiel steht ein Schriftzug. |
| Optionen, Tastatur, Controller, DE/EN/RU, Barrierearmut | fertig. Controller nur simuliert geprüft. |
| Eigene Stimmung je Stadt | fertig |
| Ton | fertig und technisch gemessen, aber nie angehört |
| Installationsfreier Online-Test | Offen. GitHub Pages ist nicht aktiviert, der Ablauf „Pages“ liegt bereit, siehe README. Eine private Vorschau liegt im Claude-Konto des Auftraggebers. Dort sind Menü und Oberfläche geprüft, der Kapitelstart nicht. |

## Tests

| Prüfung | Umfang |
| --- | --- |
| Unit-Tests | 96 Tests: Regeln, Speichern, Verfolger, Karte, alle Level, vollständige Durchläufe |
| Browser-Tests (Chromium) | 17 Tests: Start, Tastatur, Controller-Simulation, Touch, Karte, Tod, Neustart, Speichern, ganze Kampagne, Speicherlecks, Fenstergrößen, Unterpfad |
| WebKit und Firefox | 5 Starttests je Engine in der CI: Menü, Kampagnenstart, Intro, Karte, Pause, Einstellungen. WebKit ist die Engine von Safari, aber nicht Safari selbst. |
| Asset-Prüfung | Lizenz, Verweise, Größen, Modelle |
| Tonprüfung | `python3 tools/audio-check.py`: Pegel, Übersteuerung, Schleifennähte |

## Messwerte

Gemessen mit `node tools/perf.mjs medium` in Chromium. Das Menü lädt 0,6 MB, danach jedes Kapitel rund 12 MB.

| Kapitel | Menü (MB) | Kapitel (MB) | Zeichenaufrufe | Dreiecke (Tsd.) | Simulation (ms) | Szene (ms) | Geometrien / Texturen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Workuta | 0,6 | 12,5 | 557 | 370 | 0,41 | 1,28 | 862 / 99 |
| Norilsk | 0,6 | 12,9 | 585 | 348 | 0,29 | 1,05 | 777 / 106 |
| Murmansk | 0,6 | 12,3 | 476 | 363 | 0,21 | 1,23 | 708 / 104 |
| Leningrad | 0,6 | 11,7 | 529 | 419 | 0,12 | 0,39 | 688 / 77 |
| Wolgograd | 0,6 | 12,4 | 377 | 269 | 0,15 | 0,18 | 659 / 76 |
| Swerdlowsk | 0,6 | 12,2 | 589 | 278 | 0,18 | 0,71 | 742 / 101 |
| Nowosibirsk | 0,6 | 12,1 | 607 | 352 | 0,31 | 1,24 | 879 / 94 |
| Magadan | 0,6 | 12,2 | 491 | 219 | 0,25 | 0,72 | 643 / 79 |
| Wladiwostok | 0,6 | 11,8 | 520 | 292 | 0,18 | 0,35 | 814 / 83 |
| Moskau | 0,6 | 11,8 | 578 | 322 | 0,37 | 1,65 | 779 / 75 |

Zeichenaufrufe und Dreiecke enthalten Schatten und Nachbearbeitung und gelten für den ungünstigsten Blick am Startpunkt. **Bildraten auf echter Hardware sind nicht gemessen.** Hier stand nur Software-Rendering ohne Grafikkarte zur Verfügung.

## Schwierigkeit

Geschaffte Läufe des automatischen Testspielers:

| Kapitel | Erkundung (10 Läufe) | Standard (12 Läufe) |
| --- | --- | --- |
| Workuta | 10 | 5 |
| Norilsk | 7 | 5 |
| Murmansk | 10 | 9 |
| Leningrad | 8 | 2 |
| Wolgograd | 10 | 2 |
| Swerdlowsk | 8 | 2 |
| Nowosibirsk | 10 | 5 |
| Magadan | 10 | 5 |
| Wladiwostok | 10 | 8 |
| Moskau | 9 | 9 |

Leningrad, Wolgograd und Swerdlowsk sind auf „Standard“ deutlich härter als die übrigen Kapitel. Ob das für Menschen passt, muss ein Spieltest zeigen. Stellschrauben: `mods` in der jeweiligen `level.ts` und `src/gameplay/difficulty.ts`.

## Bekannte Grenzen

- Nicht auf echtem Mac, iPhone, Controller oder mit echter Grafikkarte getestet.
- Musik, Stimmen und Geräusche hat niemand angehört. Die Durchsagen stammen aus einer Sprachsynthese und klingen entsprechend künstlich.
- Alle Plakate sind eigene Entwürfe, keine historischen Originale.
- Die historischen Angaben in den Steckbriefen beruhen auf Suchergebnissen, nicht auf Archivrecherche.
- Firefox ohne WebGL (zum Beispiel ohne Hardwarebeschleunigung) zeigt eine Fehlermeldung statt des Spiels.
- Ein Wechsel der Grafikqualität wirkt bei Geometrie und Licht erst nach Neustart des Kapitels.

## Entscheidungen

- **Neuentwicklung statt Umbau:** Das Original ist eine einzelne Datei mit doppeltem Plakat, ohne Wegsuche und mit fremden Servern. Ideen und Walzer wurden übernommen, siehe [LEGACY_AUDIT.md](LEGACY_AUDIT.md).
- **Zeitraum:** Die Geschichte beginnt am 14. Dezember 1976 in Workuta und endet am 14. Dezember 1977 in Moskau.
- **Zweiter Eingang im Endgebäude:** Das letzte Plakat hing in sechs Städten in einer Sackgasse. Das wurde behoben.

## Nächste Schritte

1. Private Vorschau auf dem Mac öffnen und prüfen, ob ein Kapitel startet.
2. Alle zehn Kapitel durchspielen, am besten auf „Erkundung“. Befunde hier unter „Rückmeldungen“ eintragen.
3. Rückmeldungen abarbeiten.
4. Logo nach `assets/branding/` hochladen.
5. Leningrad, Wolgograd und Swerdlowsk nach dem Spieltest nachjustieren.
6. Später und nur auf Wunsch: GitHub Pages aktivieren.

## Rückmeldungen

Noch keine.

## Prompt zum Fortsetzen

> Lies `docs/PRODUCTION_STATUS.md` und `docs/ARCHITECTURE.md`. Arbeite auf dem Zweig `claude/modest-wozniak-1sgyq0` weiter. Prüfe zuerst mit `npm ci`, `npm run check` und `npm run test:e2e`, ob alles grün ist. Erledige dann die nächsten Schritte aus dem Statusdokument. Lass `legacy/` und `Newgame1/` unverändert.
