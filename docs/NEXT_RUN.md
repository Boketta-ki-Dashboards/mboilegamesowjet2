# Übergabe: Version 0.13 „Глаза государства · Die Augen des Staates“

Auftrag: [auftraege/AUFTRAG_0.13.txt](auftraege/AUFTRAG_0.13.txt). Vorher: 0.11 und 0.12 sind abgeschlossen, siehe [CHANGELOG.md](../CHANGELOG.md).

| | |
| --- | --- |
| Zweig | `claude/modest-wozniak-1sgyq0` (nur hierhin pushen, kein Force-Push, kein Merge nach `main`, Pages bleibt aus) |
| Ausgangspunkt | 0.12.0, dieser Commit |
| Stimmen | **keine Freigabe.** Nichts gesendet, kein Schlüssel vorhanden, Stimmenkennungen leer |
| Private Vorschau | zeigt 0.12.0, wird erst mit fertigem 0.13 aktualisiert |

## Stand der Etappen (Reihenfolge aus dem Auftrag)

- [ ] 1 NPC-Gedächtnis und Verdachtssystem
- [ ] 2 Verdeckte Informanten
- [ ] 3 Personenkontrollen und Dialoge (mindestens 30 neue Situationen)
- [ ] 4 Befreiungsmechanik
- [ ] 5 Dynamische Wegversperrungen
- [ ] 6 Wiedererkennung
- [ ] 7 Individuelle Stadtintegration (15 Städte) und 15 Überwachungsereignisse
- [ ] 8 Schwarzer Wolga
- [ ] 9 Ton, 60 neue Zeilen, drei Rollen, Mischa, fünf Gegenstände
- [ ] 10 Balancing, Ergebnisakte, Auszeichnungen, Testszenen, Qualitätssicherung, Vorschau

## Regeln für diese Etappe

- Alles Bestehende bleibt: Städte, Spielstände, Mischa, Miliz, Geist, Ausrüstung, PS1-Filter.
- Die Rolle einer Person verraten weder Symbol noch Name noch HUD.
- Informanten melden nur, was sie wirklich gesehen haben. Mischa bleibt immer loyal.
- Ein zentrales Ereignissystem verhindert unfaire Überschneidungen.
- Browser-Tests auf GitHub laufen ohne Grafikkarte. Zeitüberschreitungen in Echtzeit-Tests dort sind kein Spielfehler, wenn derselbe Test hier grün ist.

## Prüfen

```
npm run check                      # Typen, Lint, Format, Unit-Tests, Assets, Build
npx tsx tools/night-check.ts       # Stadtkonfiguration
npx tsx tools/extra-check.ts       # Zusatznächte
npm run test:e2e
```
