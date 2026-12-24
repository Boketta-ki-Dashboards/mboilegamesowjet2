# Architektur

## Kurzfassung

TypeScript (strict), three.js (WebGL 2), Vite. Kein Server, keine Datenbank, keine fremden Adressen zur Laufzeit. Das Spiel besteht aus statischen Dateien und läuft unter jedem Unterpfad.

Die wichtigste Entscheidung: **Die Simulation kennt keine Grafik.** `GameSession` rechnet in festen Schritten von 1/60 s und braucht weder Browser noch WebGL. Dadurch laufen dieselben Regeln in Unit-Tests, im Testspieler und im Browser.

## Warum three.js

- Das Originalspiel nutzt bereits three.js. Bewährte Teile ließen sich fachlich übertragen.
- Das Spiel braucht keine Physik-Engine: Figuren sind Zylinder, die Welt besteht aus gedrehten Quadern, Rampen und einem Höhenraster.
- WebGL 2 läuft in aktuellem Chrome, Edge, Firefox und Safari. WebGPU wird nicht benötigt.

## Datenfluss

```
Eingabe (Tastatur, Maus, Controller, Touch)
   -> InputFrame                      src/engine/input.ts
   -> GameSession.tick(1/60)          src/gameplay/session.ts
        Player · Militia · Phantom · CityRule · Civilians · Friend · Talk · HorrorDirector · Flashlight · progress · stages
   -> typisierte Ereignisse (Bus)     src/engine/events.ts
   -> GameView (Bild) · AudioDirector (Ton) · Hud (Oberfläche)
```

Zwischen zwei Simulationsschritten berechnet `GameView.between()` Zwischenbilder. So bleibt die Bewegung auch auf 120-Hz-Anzeigen weich.

## Module

| Ordner | Aufgabe |
| --- | --- |
| `src/engine` | Eingabe, Einstellungen, Ereignisse, Mathematik |
| `src/world` | `WorldBuilder` und Baukästen für Gebäude, Innenräume, Requisiten; Kollision; Navigationsnetz |
| `src/levels` | Zehn Kapitel mit je eigener `level.ts` (Welt), `night.ts` (Regie dieser Stadt) und `LEVEL.md`, dazu die Prüfung `validate.ts` |
| `src/player`, `src/enemies` | Spielfigur, Miliz (13 Zustände), Geist |
| `src/gameplay` | 3-6-9-Regel, Taschenlampe, Stufen, Horrorregie, Bewohner, Speichern, Kartenmodell, Testspieler |
| `src/story` | Zitate, gesprochene Zeilen (`lines.json`) |
| `src/render` | Licht, Material, Wetter, Figuren, Nachbearbeitung |
| `src/audio` | Mischer, Raumklang, Regie |
| `src/posters` | 90 gezeichnete Plakate und Archivtexte |
| `src/ui`, `src/i18n` | Menüs, HUD, Texte in DE, EN, RU |
| `src/app.ts` | Zustandsmaschine, genau eine Schleife |

## Eine Datenquelle für die Welt

Jede Leveldatei beschreibt die Stadt einmal über den `WorldBuilder`. Daraus entstehen gleichzeitig sichtbare Geometrie, Kollision, Navigationsnetz und Karte. Karte und Welt können deshalb nicht auseinanderlaufen.

## Regeln, die der Code erzwingt

- **3-6-9:** Der Zustand ist eine Menge eindeutiger IDs. Aktive Gruppe, Kartenmarker und Ausgang werden daraus berechnet und nie getrennt gespeichert.
- **Stun:** kostet genau 10 Prozentpunkte, sperrt die Lampe 5 s, braucht freie Sicht, Reichweite und Winkel.
- **Schrank:** Wer im Blick des Verfolgers einsteigt, wird herausgezogen.
- **Zugriff:** nur bei freier Sichtlinie, nie durch Türen oder Wände.
- **Gesperrter Ausgang:** Dahinterliegende Netzknoten sind für den Verfolger tabu (`BuiltLevel.sealed`).

## Stadtkonfiguration

Bis 0.9.1 spielte jede Stadt nach demselben Plakat dieselbe Folge ab. Jetzt beschreibt `src/levels/<stadt>/night.ts` (Typ `NightDef`) je Stadt eine Hauptregel, mindestens zwei Varianten, zwei Fluchtwege, Mischas Platz, Rat und Schlussbild. Die Regeln selbst stehen als Klassen in `src/gameplay/rules.ts`. `compose(night, rng)` stellt daraus und aus dem Startwert des Versuchs die Ereignisfolge zusammen. Der Startwert wird mit dem Kontrollpunkt gespeichert.

| Regel | Klasse | Städte |
| --- | --- | --- |
| Spuren: rennend 48 s, gehend 20 s, geduckt 11 s lesbar | `Prints` | Workuta |
| Dampf, 15 s, 6,2 m | `Valve` | Norilsk |
| Horn, alle 38 s für 6,5 s | `Horn` | Murmansk |
| Engpässe abschneiden | `Cutoff` | Leningrad, Wladiwostok |
| Wanderndes Licht | `Sweep` | Wolgograd, Hof in Moskau |
| Falscher Alarm | `Alarm` | Swerdlowsk, Telefon in Moskau |
| Menge | `Crowd` | Nowosibirsk |
| Lampenausfall, alle 34 s für 10 s | `Gusts` | Magadan |
| Archiv und Wachplan | `Archive` | Moskau |

## Bedrohung und Regie

- **Hinweise statt Allwissen:** Die Miliz speichert genau einen `Hint` mit Ort, Alter und Quelle (Sicht, Geräusch, Licht, Spur, Zeuge, Alarm, Funk). Sie läuft dorthin und sucht. Sie springt nie an einen anderen Ort und bewacht den Ausgang nicht dauerhaft.

- **Miliz:** `urgent()` prüft in jedem Zustand Nähe, Sicht, Erreichbarkeit und Höhe. Eine Abklingzeit verlangsamt nur die Reaktion, sie macht nie blind. Nach dem Blenden bleibt die Sicht 3,5 s lang eingeschränkt.
- **Geist:** `Phantom` läuft unabhängig: warten, bemerken, anstürmen, treffen oder verblassen. Blick in die Mitte (18°) löst nach 0,35 bis 0,55 s aus, am Rand (45°) nach 0,9 bis 1,3 s. Auf den Boden sehen schwächt den Blick kaum. Abbrechen geht mit 70° Drehung oder 0,4 s Deckung. Wände halten ihn auf. `Phantom.notes` hält fest, warum ein Geist nie gesehen wurde.
- **Regie:** `HorrorDirector` wählt Ereignisse nach Stufe, Ort und Zeitabstand. Jagt die Miliz, schweigt die Regie und lässt danach 7 s Ruhe.
- **Vorrang:** Miliz vor Geist vor allem anderen. Nach einem Geistertreffer kann die Miliz 8,5 s lang nicht zugreifen.
- **Eigene Zufallsreihen:** Regie, Geist und Bewohner verändern den Ablauf der Miliz nicht.

## Regeln für Shader

- `pow()` nur mit begrenzter Basis, `normalize()` nur über `dir()`, Ausgabe über `fin()` aus `src/render/glsl.ts`.
- Kantenglättung setzt Zwischenwerte auch außerhalb des Dreiecks an. Ein Wert, der im Modell nie über 1 liegt, kann am Rand also trotzdem darüber liegen. Genau das war die Ursache der Lichtringe.
- Softwaregrafik liefert bei `pow(negativ)` harmlose Zahlen. Der Test `polar.spec.ts` bildet deshalb das Verhalten echter Grafikkarten nach.

## Abschluss

`GameSession.finish()` läuft genau einmal. Die App speichert sofort, zeigt dann den Zustand `OUTRO` (4 bis 7 s aus der Spielwelt, Kamera aus `night.ending`) und danach den Fahrschein. Bestätigungen in der ersten halben Sekunde zählen nicht, damit der letzte Tastendruck aus der Flucht nichts auslöst.

## Leistung

- Statische Geometrie wird je Material und Zone zusammengefasst, Requisiten werden instanziert.
- Ein fester Vorrat an Lichtquellen folgt dem Spieler. Innen- und Außenlicht sind getrennt.
- Hinter dem Ladebildschirm zeichnet `GameView.warm()` einmal alles, auch Verborgenes. Danach übersetzt kein Schreckmoment mehr Shader.
- Bewohner in der Ferne bewegen sich mit halber oder viertel Bildrate; außerhalb des Bildes werden sie nicht berechnet.
- Vier Grafikstufen. Die Automatik senkt nur die Auflösung, nie Sichtweite oder Spielregeln.
- Beim Kapitelwechsel werden alle Grafikdaten freigegeben. Ein Browser-Test vergleicht die Zähler exakt.

## Speichern

`localStorage`, Schlüssel `vorkuta1976.save`, Schema 3. Beschädigte Daten werden gesichert (`.broken`) und durch einen frischen Stand ersetzt. Ohne nutzbaren Speicher läuft das Spiel im Arbeitsspeicher weiter und sagt das im Menü.

## Testzugang

`?test=1` stellt `window.__game` bereit. Darüber lassen sich Kapitel starten und Eingaben schrittweise einspeisen. Der Zugang kann keinen Fortschritt setzen: Auch Tests müssen jedes Plakat wirklich erreichen und nehmen. `&seed=n` legt den Zufall des Verfolgers fest.

Beweisbilder: `node tools/evidence-100.mjs <ordner> <vorsilbe> [szene …]` stellt die Szenen aus `tools/scenes-100.mjs` nach. `GAME_URL` wählt den Build, so entstehen Vorher- und Nachher-Bild aus derselben Kamera.

**Spieltest-Szenen** (`src/gameplay/probe.ts`) sind der Testweg für Menschen: kurze Einstiege aus der Kapitelauswahl. Während einer Szene schreibt die App nichts in den Spielstand. Ein Browser-Test vergleicht ihn vorher und nachher Zeichen für Zeichen.

## Zwischenspeicher

Skripte und Stile tragen eine Prüfsumme im Namen. Modelle, Texturen und Klänge liegen im Build unter `assets/a-<Prüfsumme>/`. Ändert sich eine Datei, ändert sich der Ordner, und kein Browser mischt alte Dateien mit neuem Code.

## Assets

Alle Dateien unter `public/assets` sind optimierte Ergebnisse. Die Skripte dafür liegen nummeriert in `tools/asset-pipeline`. Zum Bauen und Spielen werden sie nicht gebraucht. Sie benötigen Blender 4.2 mit MPFB 2 und Python und wurden in der Cloud ausgeführt.
