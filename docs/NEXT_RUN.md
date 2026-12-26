# Übergabe nach Version 0.13 „Глаза государства · Die Augen des Staates“

Auftrag: [auftraege/AUFTRAG_0.13.txt](auftraege/AUFTRAG_0.13.txt). Umgesetzt, siehe [CHANGELOG.md](../CHANGELOG.md) und [UEBERWACHUNG.md](UEBERWACHUNG.md).

| | |
| --- | --- |
| Zweig | `claude/modest-wozniak-1sgyq0` (nur hierhin pushen, kein Force-Push, kein Merge nach `main`, Pages bleibt aus) |
| Stimmen | **keine Freigabe.** Nichts gesendet, kein Schlüssel vorhanden, Stimmenkennungen leer |
| Private Vorschau | zeigt 0.13.0 |

## Etappen

- [x] 1 NPC-Gedächtnis und Verdachtssystem
- [x] 2 Verdeckte Informanten
- [x] 3 Personenkontrollen und Dialoge
- [x] 4 Befreiungsmechanik
- [x] 5 Dynamische Wegversperrungen
- [x] 6 Wiedererkennung
- [x] 7 Individuelle Stadtintegration und 15 Überwachungsereignisse
- [x] 8 Schwarzer Wolga
- [x] 9 Ton, neue Zeilen, drei Rollen, Mischa, fünf Gegenstände
- [x] 10 Balancing, Ergebnisakte, Auszeichnungen, Testszenen, Vorschau

## Was als Nächstes ansteht

1. **Rückmeldung von Niklas Boketta** aus dem Testplan in [SPIELANLEITUNG.md](SPIELANLEITUNG.md): Kommen Kontrollen zu oft? Reicht die Lesezeit? Klingt der Motor echt?
2. **Stimmen:** Freigabe, Schlüssel und acht ausgewählte Stimmen, siehe [STIMMEN.md](STIMMEN.md).
3. **Echte Hardware:** Mac, Safari, Controller, Handy, Bildraten.

Stellschrauben für 1: `TUNE` in `src/gameplay/bureau.ts` (Abstände, Antwortzeit, Griff), `SHARE` in `cast.ts` (Anteil Informanten), `GAP` in `surveil.ts` (Abstand der Ereignisse), `car` in `state-cities.ts` (Auftritte des Wagens).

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
