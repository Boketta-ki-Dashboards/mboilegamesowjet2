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
| `src/levels` | 19 spielbare und zwei archivierte Karten mit je eigener `level.ts` (Welt), `night.ts` (Regie dieser Stadt) und meist `LEVEL.md`, Zusatznächte zusätzlich mit `mission.ts`. Die Nummer ist eine feste Kennung, die Spielreihenfolge steht getrennt in `order.ts`, dazu die Prüfung `validate.ts` |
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
- **Stun:** kostet genau 15 Prozentpunkte, sperrt die Lampe 7,5 s (`STUN_COST`, `STUN_LOCK` in `src/gameplay/flashlight.ts`, alle Texte lesen dort). Braucht freie Sicht, Reichweite und Winkel. Im Finale gilt je Beamtem eine Zweierfolge: `Militia.shield()` bremst nur, erst der zweite Treffer ruft `stun()`.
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
- **Hinterhalt:** `src/enemies/plan.ts` kennt Räume, Durchgänge und Spinde jeder Stadt. Der Beamte wählt einen Platz nur, wenn er weiß, dass jemand im Gebäude ist, und läuft wirklich hin. Zwischen Erschrecken und Zugriff liegen mindestens 1,15 s.
- **Geist:** `Phantom` läuft unabhängig. Die Werte stehen in `GAZE`: direkter Blick (12°) entscheidet nach 0,13 s, am Rand (45°) nach 0,65 bis 1,1 s. Eine offene Karte und Wände halten den Blick auf.
- **Begleiter:** `Friend` in `src/gameplay/friend.ts` mit den Phasen `start`, `moving`, `meet`, `join`, `follow`. Er nutzt dasselbe Wegenetz wie die Miliz.
- **Gespräche:** `src/story/chat.ts`. Jede Aussage über die Welt hat eine Bedingung in `FACTS`; ist sie nicht erfüllt, fällt der Satz nicht.
- **Vorführung:** `src/gameplay/demo.ts` spielt je Stadt die Regel einmal vor. Die Schritte stehen als `demo` in `night.ts`.
- **Ausrüstung:** `src/gameplay/gear.ts`. `mods()` rechnet immer vom Grundwert, nichts stapelt sich.
- **Regie:** `HorrorDirector` wählt Ereignisse nach Stufe, Ort und Zeitabstand. Jagt die Miliz, schweigt die Regie und lässt danach 7 s Ruhe.
- **Vorrang:** Miliz vor Geist vor allem anderen. Nach einem Geistertreffer kann die Miliz 8,5 s lang nicht zugreifen.
- **Eigene Zufallsreihen:** Regie, Geist und Bewohner verändern den Ablauf der Miliz nicht.

## Regeln für Shader

- `pow()` nur mit begrenzter Basis, `normalize()` nur über `dir()`, Ausgabe über `fin()` aus `src/render/glsl.ts`.
- Kantenglättung setzt Zwischenwerte auch außerhalb des Dreiecks an. Ein Wert, der im Modell nie über 1 liegt, kann am Rand also trotzdem darüber liegen. Genau das war die Ursache der Lichtringe.
- Softwaregrafik liefert bei `pow(negativ)` harmlose Zahlen. Der Test `polar.spec.ts` bildet deshalb das Verhalten echter Grafikkarten nach.

## Abschluss

`GameSession.finish()` läuft genau einmal. Die App speichert sofort, zeigt dann den Zustand `OUTRO` und danach den Fahrschein. Bestätigungen in der ersten halben Sekunde zählen nicht, damit der letzte Tastendruck aus der Flucht nichts auslöst.

Die Abfahrt dauert 13 s und ist reine Ausgabe, sie ändert am Ergebnis nichts:

| Zeit | Bild |
| --- | --- |
| 0–2 s | Gang zur offenen Tür, Mischa winkt und steigt ein |
| 2–5 s | Blick von der Rückbank, ein Beamter tritt ins Licht, letzter Satz, Tür zu |
| 5–11 s | Fahrzeug fährt eine Kurve, Kamera steigt über die Dächer, dünnerer Nebel |
| 11–13 s | Innenlicht aus, Schwarzblende |

`src/gameplay/film.ts` rechnet Weg, Tür und Räder aus der Filmzeit, `src/render/vehicle.ts` baut die sechs Fahrzeuge, `src/render/film.ts` führt die Kamera. Die Daten je Stadt stehen in `night.film`. `film.test.ts` prüft in jeder Stadt, dass der Weg durch kein Haus und kein Wasser führt.

## Leistung

- **Sichtbarkeit** (`src/render/visibility.ts`): Räume hängen nur über eingetragene Öffnungen (`WorldBuilder.portals`) mit draußen zusammen. Sind alle zu oder außerhalb des Bildes, wird die Stadt gar nicht gezeichnet; durch eine offene Tür nur der Ausschnitt der Öffnung. Räume ohne Öffnung gelten immer als offen. `tools/cull-check.mjs` vergleicht Bilder mit und ohne Ausblenden.
- **Statische Geometrie** wird je Material und Kachel zusammengefasst, Requisiten werden je Kachel instanziert, Türen und Schränke je Material verschmolzen.
- **Schatten:** Mond und Lampe zeichnen eigene, zusammengefasste Körper ohne Farben und Texturen (Ebenen `LAYER.moon`, `LAYER.lamp`). Der Mondschatten wird alle vier Meter erneuert und nur, wenn man draußen etwas sieht.
- **Figuren** haben drei Fassungen (`src/render/lod.ts`): voll bis 3 m, fein bis etwa 11 m, danach fern. Finger bewegen sich nur in der Nähe. Beim Zugriff gilt immer das volle Modell.
- **PS1-Filter:** Das Bild wird in 540 Zeilen gerechnet, zwei je Rasterkästchen, statt in voller Auflösung.
- **Anpassbare Auflösung** (`src/render/adapt.ts`): feste Stufen bis 60 %, im Raster zwei. Hinauf geht es nur auf Probe, gescheiterte Proben werden seltener.
- **Wegsuche** (`src/world/navgrid.ts`): zielstrebiger (im Mittel 1 % längere Wege, halb so viele Knoten), getrennte Bereiche erkennt sie sofort. Lange Suchen rechnet `slow()` in Häppchen. `tools/tick-times.ts` misst die Simulation je Schritt.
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

## Zusatznächte

- **`Mission`** (`src/gameplay/mission.ts`) ist zugleich Stadtregel und Ziel (`Goal`). Sie liefert Phase, Zähler, Kartenmarken, Beschriftungen, Zwischenstand und bewegliche Teile (`parts`). `GameSession` fragt nur diese Schnittstelle ab, keine Städtenamen.
- **`Mission.stage` 0 bis 9** bildet die Phase auf den Fortschritt der Hauptkampagne ab. Dadurch gelten Miliz, Mischa, Ausgang und Fluchtwege unverändert: 7 heißt letzte Phase, 8 letzter Handgriff, 9 Ausgang offen.
- **Mehrere Gegner:** `session.foes` enthält alle, `session.enemy` zeigt auf den gerade gefährlicheren. Bild und Ton folgen diesem.
- **Speichern:** eigener Zweig `extra` im selben Spielstand (geschaffte Nächte, Bestwerte, Zwischenstand, Andenken).
- **Spiegel** (`src/render/mirror.ts`) zeichnen nur Innenräume in kleine Texturen. Ob der Portier dich sieht, rechnet `mission.ts` ohne Grafik mit derselben Fläche.

## Alltag und Verkehr

- **`src/world/kit-daily.ts`** enthält die 50 Modelle, **`daily.ts`** Katalog, Orte je Stadt und Platzierung. `daily()` läuft als letzter Baustein und lässt Plakate, Schränke, Türen, Wege, Treppen und Mischas Plätze frei.
- **`things.ts`:** kleine Handgriffe (Automat, Pfeil, Radio, Klappe, Kiste). Sie geben nie Fortschritt.
- **`hours.ts`:** Fenster und Kioske nach Fortschritt, fest je Startwert.
- **`shuttle.ts`:** Schichtbus als Teil der Simulation. Er startet nur außer Sicht, bremst für jeden und schiebt Personen seitlich hinaus.
- **Schnee unter Dächern:** `roofMask(b, 512, 4.2)` liefert dem Weltmaterial die Höhe niedriger Dächer; darunter liegt kein Schnee.
- **Wegsuche:** `NavGrid.search` nutzt eine geschlossene Menge und kompakte Felder. Wer sucht, braucht eine Mindestpause (`Friend.due`), sonst kostet ein versperrter Weg jedes Bild eine Suche über die ganze Karte.

**Spieltest-Szenen** (`src/gameplay/probe.ts`) sind der Testweg für Menschen: kurze Einstiege aus der Kapitelauswahl. Während einer Szene schreibt die App nichts in den Spielstand. Ein Browser-Test vergleicht ihn vorher und nachher Zeichen für Zeichen.

## Überwachung

Regeln und Zahlen: [UEBERWACHUNG.md](UEBERWACHUNG.md).

| Datei | Aufgabe |
| --- | --- |
| `suspicion.ts` | Verdacht, Stufen, Abklingen |
| `cast.ts` | 24 Personen je Nacht mit Rolle und Gedächtnis |
| `story/ask.ts` | Fragen, Antworten, Aussagengedächtnis, Widerspruchsprüfung |
| `bureau.ts` | Informanten, Ermittler, Kontrolle, Griff, Sperren, Wiedererkennung |
| `surveil.ts` | Regie der 15 Ereignisse, Papiere, Einsatz des Wagens |
| `volga.ts` | Fahrspuren und Fahrverhalten |
| `state-cities.ts` | Posten, gesperrte Räume und Eigenheiten je Stadt |
| `arbiter.ts` | verhindert, dass erzwungene Ereignisse zusammenfallen |
| `render/stateview.ts`, `gaz24.ts`, `watchview.ts` | Haltungen und Requisiten, Wagen, Gardinen und Papiere |

- **Eine Person, zwei Führungen:** `Civilians` bewegt Bewohner. Trägt einer `ctl`, führt ihn `Bureau` oder `Surveil`, und das gewöhnliche Verhalten ruht. Wer `ctl` setzt, muss es wieder lösen.
- **Eingabe:** `Bureau.filter()` läuft vor der Bewegung und entscheidet, was im Griff, im Verhör oder beim Schieben von der Eingabe übrig bleibt.
- **Neue Stadt:** Eintrag in `state-cities.ts`. `bureau.test.ts` prüft, ob alle Posten auf begehbarem Boden stehen.

## Zwischenspeicher

Skripte und Stile tragen eine Prüfsumme im Namen. Modelle, Texturen und Klänge liegen im Build unter `assets/a-<Prüfsumme>/`. Ändert sich eine Datei, ändert sich der Ordner, und kein Browser mischt alte Dateien mit neuem Code.

## Assets

Alle Dateien unter `public/assets` sind optimierte Ergebnisse. Die Skripte dafür liegen nummeriert in `tools/asset-pipeline`. Zum Bauen und Spielen werden sie nicht gebraucht. Sie benötigen Blender 4.2 mit MPFB 2 und Python und wurden in der Cloud ausgeführt.

## Seit 0.14

| System | Dateien | Kern |
| --- | --- | --- |
| Überstiege | `src/gameplay/vault.ts`, `WorldBuilder.vault()`, `NavGrid.bridge()` | Fenster und niedrige Mauern sind Kanten im Wegenetz. Nur wer beim Suchen Kosten dafür nennt, benutzt sie. Nach drei Nutzungen klemmt die Stelle. |
| Schränke | `src/gameplay/hide.ts`, `Militia.onLocker/toLocker` | Zeugen merken sich nur den Einstieg, den sie sahen, und rufen, wenn ein Beamter in Hörweite ist. |
| Griff | `src/gameplay/grip.ts` | Kraft gegen Kraft, Balken im HUD, Halten als Bedienhilfe. |
| Fehlerstufen | `Bureau.fault()`, `ERR` in `militia.ts` | Falsche Antworten machen die Miliz schneller, aufmerksamer, hartnäckiger; immer vom Grundwert aus. |
| Umdrehplan | `src/gameplay/turnplan.ts` | Legt je Lauf fest, nach welchen Plakaten beim Umdrehen etwas geschieht. |
| Mischa | `src/gameplay/friend.ts`, `orders.ts`, `fate.ts` | Vier Aufträge, eigene Deckungssuche, seltenes Schicksal mit Vorwarnung und Rettung. |
| Zwischenstand | `src/gameplay/more.ts` | Feld `more` im Kontrollpunkt; fehlt es, gelten geprüfte Standardwerte. |
| Zusatznächte | `src/levels/1[1-5]-*/mission.ts` | Schritte als `const enum P`, `setup(seed)` rein und testbar, `upgrade()` bildet Stände aus 0.13 ab. |
| Nebenorte | `src/world/kit-annex.ts`, `src/levels/<stadt>/quarter.ts` | Kleine Häuser mit zwei Ausgängen und Fenster, Hofmauern mit Übersteigstelle. |
| Fernkulisse | `src/world/kit-far.ts` | Material `far`, Farbe = Dunst, Licht, Wärme; wenige Zeichenaufrufe je Stadt. |
| Alltagsszenen | `src/world/kit-life.ts`, `tools/life-spec.ts`, `tools/life-place.ts` | Szenen beschreiben, Werkzeug sucht freie Plätze an Wänden und Wegrändern. |

## Verfolgung seit 0.14.1

Alles in `src/enemies/militia.ts`:

- **Wissen:** Er kennt nur, was er sah oder hörte. `ahead()` verlängert die letzte Laufrichtung so weit, wie man vom letzten gesehenen Ort aus sehen und gehen kann. Der wirkliche Ort des Spielers geht nach dem Sichtverlust nicht mehr ein.
- **Blendung:** `reel()` lässt ihn 0,85 s zurücktaumeln, `ROOM_STUN` verlängert sie in Gebäuden um eine Sekunde, `recover()` entscheidet danach zwischen Jagd und Suche. Den Zustand `WITHDRAW` gibt es nicht mehr.
- **Nachbild:** `KNOWN` = 5,5 m. Bis dorthin sieht er trotz `dazzle` normal.
- **Heiße Spur:** `hot` läuft 24 s nach Jagd oder Blendung. So lange reagiert er auf erneuten Sichtkontakt ohne Bedenkzeit.
- **Fluchtwege:** `routes` merkt sich, wo er den Spieler verlor und wo er ihn wiedersah. Beim nächsten Mal läuft er ans andere Ende (`intercept()`). In der Erkundung nicht.

Prüfwerkzeuge: `annex-check.ts` (Erreichbarkeit), `gap-check.ts` (geht jede Netzkante in 10-cm-Schritten ab), `map-data.ts` mit `map-sheet.py` (Lageplan), `messung.ts` (Probeläufe).

## Seit 0.16

| System | Dateien | Kern |
| --- | --- | --- |
| Strahl, Wut, Streife, Schrank | `src/gameplay/pursuit.ts` (alle Werte), `beat.ts`, `src/enemies/militia.ts` | `memory` bewahrt die Jagd über die Blendung. `keen` lässt ihn auf heißer Spur ohne Halt laufen. `PRESSURE` regelt den Druck je Schwierigkeit. |
| Bevölkerung | `src/gameplay/folk.ts` (`FOLK`, `CLASH`), `src/story/street.ts`, `ask.ts` | Eine Begegnung zählt erst, wenn sie den Spieler erreicht. Scheitert sie, folgt nach 1,5 s der nächste Versuch mit einer anderen Person. |
| Gefahren zusammen | `src/gameplay/arbiter.ts` | Höchstens ein Kontrollverlust zugleich. `Folk.eta()` schätzt den Weg der Miliz, damit ein Sturz nie den sicheren Tod bedeutet. |
| Geister | `src/gameplay/spirits.ts` (`GHOST`, `SHOCK`, `CLOSET_GHOST`), `dread.ts` | Nur gesehene Erscheinungen setzen die Uhr zurück. Schock läuft in Spielzeit. |
| Wohnungen | `src/world/homes.ts`, `src/gameplay/homes.ts` | eigene Seite: [WOHNUNGEN.md](WOHNUNGEN.md) |
| Nebenorte | `src/world/places.ts`, `place-spots.ts` | 30 Häuser aus Bausteinen, zwei je Stadt, mit Hofmauer und Überstieg. Neue Plätze sucht `tools/place-find.ts`. |
| Alltag | `src/story/everyday.ts`, `src/gameplay/everyday.ts`, `shuttle.ts` | Szenen als Daten. Fahrzeuge kommen und verschwinden ungesehen und geben die Straße frei. |
| Kiewer Bahnhof | `src/levels/13-kyiv/station.ts`, `decor.ts` | Sieben Zustände als Tabelle `OPS`. |
| Bewegung | `src/animations/rig.ts` | Gelenkgrenzen und höchste Drehgeschwindigkeit für alle Figuren. |
| Hände | `src/render/hands.ts` | `weld()` fasst alle Glieder zu einem Netz je Stoff zusammen, bewegt über starre Knochen. |
| Ruhende Türen, Schränke, Schubladen | `src/render/rest.ts` | Geschlossen stecken sie in gemeinsamen Netzen. `wake()` nimmt eines heraus, sobald es sich bewegt. |
| Testszenen | `src/gameplay/probe-016.ts` | `no` ist die Nummer aus dem Auftrag, Abschnitt 22. |

Prüfwerkzeuge: `statistik.ts` (Läufe je Karte mit Begegnungen, Geistern, Streifen, unfairen Folgen), `home-check.ts`, `life-check.ts`, `annex-check.ts`.
