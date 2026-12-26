# Übergabe nach Version 0.13.1

Auftrag: [auftraege/AUFTRAG_0.13.1.txt](auftraege/AUFTRAG_0.13.1.txt) (russische Sprachproduktion). Davor: [0.13](auftraege/AUFTRAG_0.13.txt), umgesetzt.

| | |
| --- | --- |
| Zweig | `claude/modest-wozniak-1sgyq0` (nur hierhin pushen, kein Force-Push, kein Merge nach `main`, Pages bleibt aus) |
| Stimmen | **alle 176 Zeilen aufgenommen** (4.277 Zeichen, zwei Freigaben). Neue Kosten nur nach neuer Freigabe |

## Etappen

- [x] Casting-Werkzeug, Suche, Messung, Rangliste, acht Stimmen
- [x] Exporter mit Proxy-Modus, Preisprüfung, fester Grenze, Fortsetzen
- [x] Einbau: Sprecherpult, mitlaufende Stimme, Untertitel, Mundbewegung, Hörraum
- [x] Trockenlauf der acht Hörproben: 220 Zeichen, voraussichtlich 220 Credits
- [x] **Freigabe 1** von Niklas Boketta für die acht Hörproben
- [x] Hörproben erzeugt, Wortlaut geprüft, committet, in Vorschau und Hörraum
- [x] **Freigabe 2** von Niklas Boketta für die übrigen 168 Zeilen
- [x] Übrige 168 Zeilen erzeugt (4.057 Zeichen), Wortlaut und Klang geprüft, committet
- [x] Vorschau mit allen Aufnahmen

Die Befehle stehen in [STIMMEN.md](STIMMEN.md). Findet der Dienst eine Stimme nicht: `casting.mjs --proxy --hinzufuegen`, das ist freigegeben, solange nichts gelöscht, ersetzt oder gekauft wird. Bei den Hörproben war es nicht nötig.

## Danach offen

1. Einzelne Aufnahmen nach Gehör nachbessern, zuerst `SWE_03` (zu schnell), siehe [STIMMEN.md](STIMMEN.md).
2. Rückmeldung aus dem Testplan in [SPIELANLEITUNG.md](SPIELANLEITUNG.md): Kommen Kontrollen zu oft? Reicht die Lesezeit?
3. Echte Hardware: Mac, Safari, Controller, Handy, Bildraten.
4. Durchsagen, Funk und zwei kurze Milizrufe („Стоять!“, „Стой!“) sind weiterhin computererzeugt. Neben echten Stimmen fällt das auf. Neue Zeilen dafür wären ein eigener kleiner Auftrag.

Stellschrauben für 2: `TUNE` in `src/gameplay/bureau.ts`, `SHARE` in `cast.ts`, `GAP` in `surveil.ts`, `car` in `state-cities.ts`.

## Regeln

- Alles Bestehende bleibt: Städte, Spielstände, Mischa, Miliz, Geist, Ausrüstung, PS1-Filter.
- Die Rolle einer Person verraten weder Symbol noch Name noch HUD noch Stimme.
- Informanten melden nur, was sie wirklich gesehen haben. Mischa bleibt immer loyal.
- Browser-Tests auf GitHub laufen ohne Grafikkarte. Zeitüberschreitungen in Echtzeit-Tests dort sind kein Spielfehler, wenn derselbe Test hier grün ist.

## Prüfen

```
npm run check                                  # Typen, Lint, Unit-Tests, Assets, Build
npx tsx tools/state-runs.ts 4,10 12 normal     # Testspieler mit Überwachungsereignissen
npx tsx tools/night-check.ts                   # Stadtkonfiguration
npm run test:e2e
```
