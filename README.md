# VORKUTA 1976 – THE NINE POSTERS

Ein sowjetisches 3D-Horrorspiel für den Browser. Spielkonzept: Niklas Boketta.

*A first-person survival horror game for the browser, playable in German, English and Russian.*

![Verfolgung im Wohnhof von Workuta](docs/evidence/l01-08-verfolgung.jpg)

Zehn Städte, eine Winternacht nach der anderen. In jeder Stadt sind neun Plakate verschwunden. Die Karte zeigt immer drei davon. Nach dem ersten macht jemand seine Runde. Ab dem dritten jagt er dich. Und jede Stadt hat eine eigene Regel, die dir hilft und dich verrät.

**Stand: Version 0.17.0 – Die letzte Chance.** Zehn Kapitel, ein geheimes Bonuskapitel und acht Zusatznächte sind von Anfang bis Ende spielbar. Was noch fehlt, steht in [docs/PRODUCTION_STATUS.md](docs/PRODUCTION_STATUS.md).

## Spielen

Das Spiel braucht nur einen aktuellen Browser mit WebGL 2 (Chrome, Edge, Safari oder Firefox). Steuerung, Tipps und ein Testplan für den Mac stehen in [docs/SPIELANLEITUNG.md](docs/SPIELANLEITUNG.md).

Eine öffentliche Adresse gibt es noch nicht. So schaltest du sie frei:

1. Auf GitHub **Settings → Pages** öffnen und als Quelle **GitHub Actions** wählen.
2. Den Entwicklungszweig nach `main` übernehmen.
3. Unter **Actions → Pages** auf **Run workflow** klicken. Die Adresse erscheint im Ergebnis.

## Entwickeln

Benötigt Node.js 22.

```bash
npm ci
```

```bash
npm run dev
```

| Befehl | Zweck |
| --- | --- |
| `npm run check` | Typen, Lint, Unit-Tests, Assets und Build |
| `npm run build` und `npm run preview` | Produktions-Build erstellen und auf Port 4173 ansehen |
| `npm run test:e2e` | Browser-Tests gegen den Build |
| `npx tsx tools/level-map.ts 4 karte.png` | Level prüfen und Übersichtskarte zeichnen |
| `npx tsx tools/bot-run.ts 4 10 normal` | Testspieler zehnmal durch Kapitel 4 schicken |
| `npx tsx tools/night-check.ts` | Fluchtwege, Geräte und Mischas Platz in allen Städten prüfen |
| `npx tsx tools/state-runs.ts 4,10 12 normal` | Testspieler mit Auswertung aller Überwachungsereignisse |
| `npx tsx tools/style-runs.ts 5` | Riskante und vorsichtige Spielweise vergleichen |
| `node tools/voice/export.mjs` | Trockenlauf für Sprachaufnahmen: Zeilen und Zeichen zählen |
| `node tools/evidence-100.mjs bilder v- c-wolgograd` | Beweisbilder aufnehmen (braucht `npm run preview`) |

## Dokumentation

- [Produktionsstand und nächste Schritte](docs/PRODUCTION_STATUS.md)
- [Architektur](docs/ARCHITECTURE.md)
- [Überwachung: Verdacht, Informanten, Kontrollen](docs/UEBERWACHUNG.md)
- [Audit des Originalspiels](docs/LEGACY_AUDIT.md)
- [Asset-Register mit Lizenzen](docs/ASSET_LICENSES.md)
- [Stimmen: Stand und Export](docs/STIMMEN.md)
- [Stimmenbesetzung](docs/VOICE_CASTING.md)
- [Fehlende Originaldateien](docs/MISSING_ASSETS.md)
- Steckbrief je Stadt: `src/levels/<stadt>/LEVEL.md`
- [Bilder aus dem Spiel](docs/evidence)

Das Originalspiel liegt unverändert unter `legacy/original-game.html`.

Alle Figuren, Akten, Durchsagen und Plakate sind erfunden. Sowjetische Zeichen dienen nur dem Zeitkolorit.
