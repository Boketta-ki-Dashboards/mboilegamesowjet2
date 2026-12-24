# VORKUTA 1976 – THE NINE POSTERS

Ein sowjetisches 3D-Horrorspiel für den Browser. Spielkonzept: Niklas Boketta.

*A first-person survival horror game for the browser, playable in German, English and Russian.*

![Verfolgung im Wohnhof von Workuta](docs/evidence/l01-08-verfolgung.jpg)

Zehn Städte, eine Winternacht nach der anderen. In jeder Stadt sind neun Plakate verschwunden. Die Karte zeigt immer drei davon. Nach dem ersten beobachtet dich jemand. Ab dem dritten jagt er dich.

**Stand: Version 0.9.1 – The Polar Night Update.** Alle zehn Kapitel sind von Anfang bis Ende spielbar. Was noch fehlt, steht in [docs/PRODUCTION_STATUS.md](docs/PRODUCTION_STATUS.md).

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
| `node tools/evidence.mjs vorkuta` | Beweisbilder aufnehmen (braucht `npm run preview`) |

## Dokumentation

- [Produktionsstand und nächste Schritte](docs/PRODUCTION_STATUS.md)
- [Architektur](docs/ARCHITECTURE.md)
- [Audit des Originalspiels](docs/LEGACY_AUDIT.md)
- [Asset-Register mit Lizenzen](docs/ASSET_LICENSES.md)
- [Fehlende Originaldateien](docs/MISSING_ASSETS.md)
- Steckbrief je Stadt: `src/levels/<stadt>/LEVEL.md`
- [Bilder aus dem Spiel](docs/evidence)

Das Originalspiel liegt unverändert unter `legacy/original-game.html`.

Alle Figuren, Akten, Durchsagen und Plakate sind erfunden. Sowjetische Zeichen dienen nur dem Zeitkolorit.
