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
- [ ] B Zehn Städte: Vormachen, Entscheidung, Finale; Plakatstreifen, Abschnittshinweis, Risiko an den Fluchtwegen
- [ ] C1 Bewohner ansprechbar, alle 78 Zeilen
- [ ] C2 Hörraum, Trockenläufe, geschützter Workflow
- [ ] C3 Ausrüstungstasche
- [ ] C4 Sichtbare Flucht, Linie 8 → **0.11**
- [ ] D Zusatzkampagne „Fünf Nächte außer Plan“
- [ ] E 50 Alltagsgegenstände → **0.12**

## Nächster konkreter Schritt

Etappe B: kurze Vorführung je Stadt (`src/gameplay/demo.ts`, noch anzulegen), danach Plakatstreifen und Hinweise.

## Prüfen

```
npm run check            # Typen, Lint, Format, Unit-Tests, Assets, Build
npx tsx tools/night-check.ts      # Stadtkonfiguration
npx tsx tools/friend-walk.ts      # Mischas Wege in allen Städten
npm run test:e2e
```
