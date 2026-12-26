# Übergabe: Versionen 0.11 und 0.12

Auftrag: `docs/auftraege/AUFTRAG_0.11-0.12.txt`, Dialoge: `docs/auftraege/DIALOGE_78.json`.

| | |
| --- | --- |
| Zweig | `claude/modest-wozniak-1sgyq0` (nur hierhin pushen, kein Force-Push, kein Merge nach `main`, Pages bleibt aus) |
| Ausgangspunkt | 0.10.0, Commit `0be62a4` |
| Stimmen | **keine Freigabe.** Nichts gesendet, kein Schlüssel vorhanden, Stimmenkennungen leer. Erst die fünf Proben nach gesonderter Freigabe |

## Stand der Etappen

- [x] A1 Mischa: zwei Batterien (+25), Start / Treffpunkt ab 7/9 / Begleitung ab 8/9 (`src/gameplay/friend.ts`, `tools/friend-walk.ts`)
- [x] A2 Geist: direkter Blick entscheidet nach 0,13 s, Gesicht nach 0,41–0,61 s (`GAZE` in `src/enemies/phantom.ts`)
- [x] A3 Miliz: Zimmerhinterhalt, Rückzug ins Freie nach dem Blenden im Raum, Spindschreck, Hinterausgang (`src/enemies/plan.ts`, `militia.ts`)
- [x] A Spieltest-Szenen: 12 Einstiege (`src/gameplay/probe.ts`)
- [x] B Zehn Städte: Vormachen (`src/gameplay/demo.ts`), Leitsatz, Plakatstreifen, Abschnittshinweis, Risiko an den Fluchtwegen
- [x] C1 Bewohner ansprechbar, alle 78 Zeilen (`src/story/chat.ts`)
- [x] C2 Hörraum, Trockenläufe, geschützter Workflow
- [x] C3 Ausrüstungstasche (`src/gameplay/gear.ts`)
- [x] C4 Sichtbare Flucht, Linie 8 (`src/gameplay/film.ts`, `src/render/film.ts`, `vehicle.ts`) → **0.11.0, private Vorschau aktualisiert**
- [x] D Zusatzkampagne „Fünf Nächte außer Plan“ (Kapitelnummern 11 bis 15, `src/gameplay/mission.ts`), siehe [ZUSATZNAECHTE.md](ZUSATZNAECHTE.md)
- [x] E 50 Alltagsgegenstände (`src/world/daily.ts`), Schichtbus, Stadtstunden, siehe [ALLTAG.md](ALLTAG.md) → **0.12.0**

## Nächster konkreter Schritt

Der Auftrag ist umgesetzt. Es wartet auf Niklas Boketta: Rückmeldung zum Spieltest, Auswahl der Stimmen und Freigabe der fünf Proben. Danach nach [PRODUCTION_STATUS.md](PRODUCTION_STATUS.md), Abschnitt „Nächste Schritte“.

## Prüfen

```
npm run check            # Typen, Lint, Format, Unit-Tests, Assets, Build
npx tsx tools/night-check.ts      # Stadtkonfiguration
npx tsx tools/friend-walk.ts      # Mischas Wege in allen Städten
npm run test:e2e
```
