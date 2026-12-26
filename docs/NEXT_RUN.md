# Übergabe 0.14 „Die Stadt sieht dich“

Auftrag: [auftraege/AUFTRAG_0.14.txt](auftraege/AUFTRAG_0.14.txt), verbindlich und vollständig dort nachzulesen. Ausgangspunkt 0.13.1, Commit `e6c86b4`.

| | |
| --- | --- |
| Zweig | `claude/modest-wozniak-1sgyq0` (kein Force-Push, kein Merge nach `main`, Pages bleibt aus) |
| Stimmen | alle 176 Zeilen aufgenommen. **Keine neuen Kosten ohne neue Freigabe.** Reststimmen nur als Liste (`tools/voice/reststimmen.json`) |
| Vorher-Werte | `docs/messungen/0.13.1.json`, gemessen mit `npx tsx tools/messung.ts <staedte> 8 normal` |

## Pakete

- [x] **A** Auftrag gesichert, Sprachprüfung, Reststimmen, Raum aus dem Pausenbild, Vergleichslauf, Begegnungszähler
- [ ] **B** Tbilissi neu: Hang, Denkmal, acht Stationen, Varianten, beide Fluchten, Abfahrt, Auswertung
- [ ] **C1** Lampe 15 % / 7,5 s, Zweierfolge im Finale
- [ ] **C2** Überstiege mit Navigation und Sperre
- [ ] **C3** Schränke, Zeugen, Verrat
- [ ] **C4** Aktive Gespräche, Fehlerstufen, Griffbalken
- [ ] **C5** Geist: Timing, Schock, Umdrehplan
- [ ] **C6** Mischa: Befehle, Schicksal
- [ ] **D** Sotschi, Kiew, Odessa, Taschkent
- [ ] **E** Alle 15 Städte: 50–100 Objekte, Nebenort, Verbindung, Kulisse, Überstiege
- [ ] **F** Balance, Spielstände, Testszenen, Anleitung, Vorschau

## Befunde aus A

- **Begegnungen:** `Bureau.chain` zählt die Kette. Sie reißt am ersten Glied: Geeignet war je Lauf in Sotschi 0, in Tbilissi 0,25 Passanten. Bedingungen in `approachTalk`: neugierig, 13 m, direkte Sicht, Spieler im Freien und nicht rennend, keine Miliz im Umkreis von 11 m, höchstens drei Gespräche je Nacht. Die Auswertung zählt richtig.
- **Zusatznächte:** kürzester Weg 194 bis 401 m, Testspieler 84 bis 232 s.
- **Raum:** Das Pausenbild zeigt die Werkstatt in Tbilissi (`level.ts`, Halle `S`). Das Regal ist 2,14 m hoch.
- **Sprachdateien:** 176 IDs, alle laden und dekodieren mit richtiger Länge, 173 buchstabengetreu erkannt. `SWE_03` ist sehr schnell gesprochen (1,33 s).

## Werkzeuge

| Befehl | Zweck |
| --- | --- |
| `npx tsx tools/messung.ts 12 8 normal` | Weg, Zeiten, Begegnungskette, Fläche |
| `node tools/motif-sheet.mjs <ordner> [motiv]` | Motive aus `kit-life.ts` im Spielbild |
| `node tools/evidence-100.mjs <ordner> <vorsilbe> <szene>` | Bilder; `GAME_URL` wählt den Build |
| `npx tsx tools/extra-check.ts 12` | Erreichbarkeit einer Zusatznacht |

## Regeln

- Alles Bestehende bleibt: Städte, Spielstände, Mischa, Miliz, Geist, Ausrüstung, PS1-Filter, 176 Aufnahmen.
- Browser-Tests auf GitHub laufen ohne Grafikkarte. Keine Schleifen aus Statusabfragen.
