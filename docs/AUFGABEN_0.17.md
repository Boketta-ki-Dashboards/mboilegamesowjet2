# Anforderungsmatrix 0.17.0 „Die letzte Chance“

Auftrag vom 1. Januar 2027, wortgetreu in [auftraege/AUFTRAG_0.17.0.txt](auftraege/AUFTRAG_0.17.0.txt). Ausgangspunkt: 0.16.0, Commit `8a38045`.

Status: **Offen**, **In Arbeit**, **Fertig** oder **Getestet** (beides heißt: im Spiel erreichbar und geprüft), **Eingeschränkt** (mit Grund). Fertig heißt nie nur vorbereitet oder nur dokumentiert.

## B – Miliz (Auftrag §2)

| Kennung | Anforderung | Status | Wo | Geprüft | Selbst ausprobieren | Einschränkung |
| --- | --- | --- | --- | --- | --- | --- |
| B1 | Ursache des Odessa-Falls am Kran im Code finden und beheben | Fertig | `session.ts` (Überstieg), `militia.ts` `guess`, `beat.ts` | Messung Odessa mit `tools/camp-check.ts`, `trail.test.ts` | Szene „Odessa – Kran“ | Drei Ursachen: jeder schnelle Überstieg verriet den Ort an alle; Schritte lieferten durch Wände den genauen Ort; nur die halbe Streife mied das Ziel |
| B2 | Anti-Camping: 6–12 s am Ziel, dann 15–30 m weg, variable Rückkehr, andere Zugänge prüfen; Ausnahme bei Sicht oder glaubwürdigem Hinweis | Fertig | `pursuit.ts` `CAMP`, `militia.ts` `encamped`, `beat.ts` | `trail.test.ts`; Zeit am Ziel Odessa 18 → 12 %, längstens 21 → 16 s | Am Kran warten und zusehen | Frischer Hinweis (unter 7 s) rechtfertigt das Bleiben |
| B3 | Zustände Patrouille, Verdacht, Nachsehen, Jagd, Betäubung, letzte bekannte Position, Suche, Rückkehr | Fertig | `militia.ts` `mood` | `trail.test.ts` |  |  |
| B4 | Sichtverlust: 4–7 s Nachverfolgung, 7–14 s örtliche Suche, dann Rückkehr; je Schwierigkeit anders, Finale länger, Entkommen möglich | Fertig | `pursuit.ts` `TRAIL`, `FINALE` | `trail.test.ts`, drei Stufen | Sicht brechen und stillhalten | Eine Schrankkontrolle verlängert die Suche um bis zu 7 s |
| B5 | Suche: Ecke, Fluchtwege, Schrank, Nachbarraum, Schritte, Abkürzung; nie Wissen über den wirklichen Ort | Fertig | `militia.ts` `hear`, `guess`, `beginSearch` | `trail.test.ts`, `v141.test.ts` |  | In Workuta bleiben Fußspuren im Neuschnee ein echter Hinweis |
| B6 | Blendung: Reaktion, Hand vor dem Gesicht, letzte Position prüfen, kurzer Schub; hinter mehreren Hindernissen verliert er die Spur | Fertig | `militia.ts` `stun`, `recover` | `trail.test.ts`, `pursuit.test.ts` | Szene 01 und 04 | Batteriekosten und Zweierfolge unverändert |
| B7 | Erlernbar: Haltung, Kopf, Schritte, Funk, Musik unterscheiden sieht / verloren / sucht / andere Richtung / aufgegeben | Fertig | `characters.ts`, `director.ts`, `session.ts` | `trail.test.ts` (Zustände); Klang und Haltung am Mac beurteilen | Nach der Flucht auf Funkklicken und Musik achten |  |

## C – Inventar und Gegenstände (§3, §4, §5)

| Kennung | Anforderung | Status | Wo | Geprüft | Selbst ausprobieren | Einschränkung |
| --- | --- | --- | --- | --- | --- | --- |
| C1 | E öffnet die Tasche, wenn nichts Wichtigeres da ist; eigene Taste (Tab oder I) frei belegbar | Fertig | `session.ts` `interact`, `settings.ts` | `gear.test.ts`, Browser | E ins Leere, oder I | Taste unter Einstellungen → Steuerung belegbar |
| C2 | Öffnen: Maus frei, eigener Zeiger, Kamera aus, Maus, Tastatur, Controller, Touch | Fertig | `ui/satchel.ts`, `engine/input.ts` `openBag` | Bildprobe; Browser-Test in Phase J | I drücken, Maus bewegen |  |
| C3 | Schließen: nichts hängt, keine Lampe, keine Interaktion, keine Pause durch Mauswechsel; Spielwelt läuft weiter | Fertig | `input.ts` `closeBag` | Browser-Test in Phase J | Tasche auf und zu beim Laufen | Nach Esc fragt der Browser die Maussperre bis zu 1,5 s später an |
| C4 | Aussehen: abgenutzte sowjetische Umhängetasche 1976, eigener Zeiger mit rotem Akzent | Fertig | `style.css` `.sack`, `ui/paint3d.ts` | Bildprobe | I |  |
| C5 | Acht Plätze, Stapelgrenzen, aufnehmen, untersuchen, benutzen, verschieben, ablegen, tauschen | Fertig | `gameplay/satchel.ts` | `satchel.test.ts` | Ziehen, Entf, Leertaste |  |
| C6 | Anzahl, Wirkungsdauer, Beschreibung, Rückmeldung bei voller Tasche; Aufgabenfach getrennt | Fertig | `ui/satchel.ts` | `satchel.test.ts` |  | Plakate, Papiere, Schlüssel und Getragenes belegen nie einen Platz |
| C7 | Drei Schnellzugriffe ohne Konflikt mit Antworten; Gespräch und Griff haben Vorrang | Fertig | `input.ts`, `ui/satchel.ts` `QuickBar` | `satchel.test.ts` | 1, 2, 3; Steuerkreuz | Kompass wechselt jetzt mit R statt 1/2 |
| C8 | Ersatzbatterie: eine zu Beginn, 35–40 Punkte, Stapel 3, Wechselbewegung, nicht bei voller Lampe | Fertig | `items.ts` `FX.battery`, `hands.ts` `using` | `satchel.test.ts`, `gear.test.ts` | 1 | Erkundung 40, Standard 38, Albtraum 35 Punkte |
| C9 | Feldration: Ausdauer sofort, 25 s besser | Fertig | `items.ts` | `satchel.test.ts` | 2 |  |
| C10 | Tonisches Getränk: +12 % Sprint, 12–15 s | Fertig | `items.ts` | `satchel.test.ts` |  |  |
| C11 | Sportnahrung: +10 % Tempo und Ausdauer, 8–10 s, selten | Fertig | `items.ts` | `satchel.test.ts` |  |  |
| C12 | Knallkörper: Wurf, Verzögerung, räumlicher Knall, Licht, Rauch; Miliz und Leute reagieren abgestuft, Wiederholung wirkt schwächer | Fertig | `satchel.ts` `throw`, `bang`; `militia.ts` `decoy`; `folk.ts` `startle` | `satchel.test.ts` | 3 |  |
| C13 | Drei weitere: Taschenradio, Filzsohlen, Thermoskanne, dazu Sicherung | Fertig | `items.ts`, `world/fuses.ts`, `homes.ts` `powered` | `satchel.test.ts` |  | Drei Sicherungskästen je Stadt |
| C14 | Balance: Grenzen, Erneuern statt Addieren, kein Farmen, keine Duplikate, Verbrauch gilt je Durchlauf | Fertig | `items.ts` `FX.cap`, `more.ts` `sack` | `satchel.test.ts` |  | Zusammen nie mehr als +18 % Tempo |
| C15 | Wohnungen: Kühlschrank, Koffer, Medizinschrank, Werkzeugkasten, Taschen, Metallkiste, Wandregal, Geheimfach | Fertig | `kit-home.ts` (neu: Tasche am Haken, Blechkassette) | `homes.test.ts`, `home-check.ts` | Wohnung betreten | 15 Arten, 1.233 Möbel |
| C16 | Funde passen zum Ort; Bewohner reagieren; Öffnungszustand bleibt; kleine Geschichten | Fertig | `homes.ts` `SUITS` | `satchel.test.ts` |  |  |

## D – Sammlung (§6)

| Kennung | Anforderung | Status | Wo | Geprüft | Selbst ausprobieren | Einschränkung |
| --- | --- | --- | --- | --- | --- | --- |
| D1 | Hauptmenüpunkt Sammlung mit Anhängern und Handschuhen | Fertig | `ui/collection.ts`, `screens.ts` | `collection.test.ts`, Bildprobe | Hauptmenü → Sammlung |  |
| D2 | Fünf freie Anhänger und „Kein Anhänger“, fünf freie Handschuhe | Fertig | `story/collection.ts` | `collection.test.ts` | Sammlung | Dazu „Bloße Hände“ für das bisherige Aussehen |
| D3 | Mindestens zwölf weitere Anhänger und zwölf weitere Handschuhe, im Spiel zu finden | Fertig | `story/collection.ts`, `render/charmkit.ts`, `render/gloves.ts` | `collection.test.ts` | Wohnungen durchsuchen | 23 Anhänger und 14 Handschuhe zu finden, 8 Andenken für Zusatznächte |
| D4 | Jede der 18 Städte hat ein eigenes Sammlerstück | Fertig | `homes.ts` `collectibles` | `collection.test.ts` | In jeder Stadt Schubladen, Dosen, Taschen durchsuchen | Fehlt das Stück der Stadt noch, liegt es in jeder Nacht aus |
| D5 | Handschuhe am Handmodell, Anhänger pendelt gedämpft an der Lampe | Fertig | `hands.ts` `glove`, `dangle` | `collection.test.ts`, Bildprobe | Ausrüsten und rennen | Spielerkörper im Vorspann trägt den Anhänger, aber keine Handschuhe |
| D6 | Vorschau drehbar, Fundhinweis, Seltenheit, Beschreibung, Fortschritt, Ausrüsten, „neu“ | Fertig | `ui/collection.ts` | Bildprobe | Vorschau mit der Maus drehen |  |
| D7 | Bleibt dauerhaft, rein kosmetisch, keine Käufe | Fertig | `save.ts` `CollectionSave` | `collection.test.ts` | Browser schließen und neu öffnen |  |

## E – Passanten, Bewohner, Telefone, Wolga (§7–§10)

| Kennung | Anforderung | Status | Wo | Geprüft | Selbst ausprobieren | Einschränkung |
| --- | --- | --- | --- | --- | --- | --- |
| E1 | 60 Einstiege, 120 Antworten, 50 Folgefragen, 40 Reaktionen, dazu stadteigene; passend zu Ort, Zeit, Handlung | Getestet | `src/story/street17.ts`, `ask.ts` | `talks17.test.ts` (Umfang, Fairness, Texte in drei Sprachen) | Passanten in jeder Stadt ansprechen | Neue Zeilen sind stumm untertitelt, bis Sprachaufnahmen freigegeben sind |
| E2 | Wiederholungsschutz: letzte zwölf, Busfrage höchstens einmal je Lauf, Antwortplätze wechseln | Getestet | `ask.ts` TALKS, `bureau.ts` past, Spielstand `talked` | `talks17.test.ts` (40 Nächte mit je bis zu 26 Gesprächen) | Mehrere Gespräche hintereinander führen |  |
| E3 | Spätere Rückbezüge mit glaubwürdigem Grund; keine unfairen Gesprächsketten | Getestet | `bureau.ts` sceneOf, overheard | `talks17.test.ts` (Mithören nur mit Sichtlinie, Rückfragen nur mit Wissen) | Neben einer zweiten Person antworten |  |
| E4 | Bewohner: acht Persönlichkeiten, zwei bis vier Stufen | Getestet | `src/story/tenants17.ts`, `homes.ts` | `talks17.test.ts` (zehn Wesen, 140 Gespräche) | Testszene 03 |  |
| E5 | Folgen: verstecken, Essen, Batterie, Ausgang, Tür, Warnung, rauswerfen, beobachten, rufen, anrufen, falscher Hinweis, Wiedersehen | Getestet | `homes.ts` outcome, lookout, Spielstand `trust` | `talks17.test.ts`, `homes.test.ts` | Wohnungen mit Licht besuchen, später wiederkommen |  |
| E6 | Telefon: sechs Schritte bis zur Meldung, vorher eingreifen; zerstören mit Halten, sichtbar kaputt, laut, Folgen nur bei Zeugen | Getestet | `src/gameplay/calls.ts`, `homes.ts` smash, `sackview.ts`, `itemkit.ts` phoneGeo | `talks17.test.ts` (Zerstören in jeder Phase, alle Sitzplätze), Bilder im Browser | Testszene 04 |  |
| E7 | Wolga: Überwachung, Kontrolle mit Ermittler, Ankunft nach Anruf, harmlose Variante; nie zweiter Verfolger | Getestet | `volga.ts` watch/visit/spies, `surveil.ts` summon/spying, `bureau.ts` inspect | `talks17.test.ts`, `scenes17.test.ts`, `surveil.test.ts` | Testszene 02 | In Sotschi und Kiew hält der Wagen rund 100 m vom Haus; der Ermittler kommt von dort zu Fuß |

## F – Schrankausbruch und Hindernisse (§11, §12)

| Kennung | Anforderung | Status | Wo | Geprüft | Selbst ausprobieren | Einschränkung |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | Umschalt+E: Tür trifft nur im Schwenkbereich, Sturz, 2,5–3,5 s; schlechtes Timing ist laut und ohne Betäubung | Getestet | `src/gameplay/burst.ts`, `militia.ts` topple/tumble, `characters.ts` | `burst.test.ts`, Bilder im Browser | Testszene 07 |  |
| F2 | Je Schrank einmal, Tür sichtbar ausgehängt, Controller und Touch, keine Überschneidung | Getestet | `burst.ts` used, `levelview.ts`, `hud.ts` (Umschalt+E, LB, Touch-Taste) | `burst.test.ts` (einmal je Schrank, kein Geist, keine Fangszene, Speichern) | Testszene 07 | Tür hängt schief, der Schrank bleibt als Versteck benutzbar |
| F3 | Hindernisse: Hauptkarten 5–9, Zusatz 4–8, [E] umwerfen, Fall, Geräusch, Kollision, Navigation | Getestet | `src/world/topple.ts`, `topple-spots.ts`, `tools/topple-find.ts`, `src/gameplay/topple.ts`, `navgrid.ts` weigh | `burst.test.ts` (15 Städte), Bilder aus Workuta und Moskau | Testszene 08 | Hauptkarten 5 bis 8, Zusatzkarten 6 Stück; die drei neuen Karten folgen mit Phase G |
| F4 | Miliz zerstört, schiebt, umgeht oder taumelt (1,5–4 s); nichts wird unlösbar, Mischa und Leute kommen durch | Getestet | `militia.ts` litter/heave/reroute | `burst.test.ts` (Zeitverlust gemessen, alles bleibt erreichbar) | Testszene 08 | Ist der Umweg kurz, verliert die Miliz weniger als 1,5 s |

## G – Neue Städte (§13)

| Kennung | Anforderung | Status | Wo | Geprüft | Selbst ausprobieren | Einschränkung |
| --- | --- | --- | --- | --- | --- | --- |
| G1 | Prag: Karte, Mission mit mindestens acht Stationen, fahrende Straßenbahn, zwei Fluchten, tschechische Beschriftung, Sicherheitskräfte | Getestet | `src/levels/16-prague`, `gameplay/tramline.ts`, `gameplay/stations.ts`, `world/kit-prague.ts`, `story/czech.ts` | `cities17` (Prag), `film` (beide Ausgänge), `places`, `homes`, Bildreihe | Sonderakte 06/08 · Testszene 0.17 · 09 | Keine tschechischen Aufnahmen: In Prag erscheint Tschechisch als Untertitel, dazu Trillerpfeife und Funkrauschen. Nur Mischa ist zu hören |
| G2 | Ordschonikidse: Karte, Funkmission, Frequenzen, Ermittler, zwei Fluchten | Getestet | `src/levels/17-ordzhonikidze`, `world/kit-terek.ts` | `cities17` (Ordschonikidse), `film`, `places`, `homes`, Bildreihe | Sonderakte 07/08 · Testszene 0.17 · 10 | — |
| G3 | Grosny: Karte, Industriemission, Maschinenlärm, Dampf, Betriebszustände, Werkschutz, zwei Fluchten | Getestet | `src/levels/18-grozny`, `world/kit-oil.ts`, `enemies/militia.ts` (`detour`) | `cities17` (Grosny), `film`, `places`, `homes`, Bildreihe | Sonderakte 08/08 · Testszene 0.17 · 11 | — |
| G4 | Je Stadt: Wetter, Licht, Ton, Wahrzeichen, Innenräume, Wohnungen, Leute, Sammlerstücke, Abschluss | Getestet | Karten 16–18, `story/cities17.ts`, `story/everyday.ts`, `world/topple-spots.ts`, `world/place-spots.ts`, `levels/*/life.ts` | `everyday`, `burst`, `places`, `homes`, `extra` (Zwischenstände je Station) | Je Stadt: 9/11/10 Stationen, 12/16/12 Wohnungen, 2 Nebenorte, 3 Sammlerstücke, 2 Abfahrten | Eigene Ortsklänge folgen in Phase J |
| G5 | Historische Namen und Beschriftungen für 1976 geprüft | Getestet | `docs/ZUSATZNAECHTE.md`, Abschnitt „Historische Prüfung“ | Websuche am 1. Januar 2027 und vorhandenes Wissen | — | Straßennamen der Nebenstraßen sind erfunden; zwei Angaben ohne unabhängige Bestätigung, siehe Abschnitt |

## H – Atlas und Ladesequenz (§14, §15)

| Kennung | Anforderung | Status | Wo | Geprüft | Selbst ausprobieren | Einschränkung |
| --- | --- | --- | --- | --- | --- | --- |
| H1 | Umschalter Kapitel / Karte, Wahl bleibt gespeichert, alte Ansicht unverändert | Getestet | `src/ui/screens.ts` `views()`, `settings.missions` | `atlas.test.ts`, Bildprobe | Kapitel wählen → oben [Kapitel] [Karte] | Vorgabe bleibt die Kapitelansicht |
| H2 | Karte: 18 Städte am richtigen Ort, verschieben, zoomen, Touch, Controller, Zustände, weiche Fahrt | Getestet | `src/ui/atlas.ts`, `atlasmap.ts`, `geo.ts`, `atlas-geo.json`, `tools/atlas-geo.py` | `atlas.test.ts` (Lage, Entfernungen, Zoom, Treffer), Bildprobe Mac, Handy hoch und quer | Ziehen, Rad, zwei Finger, Pfeile, Steuerkreuz | Umrisse aus Natural Earth, Grenzen auf 1976 nachgezogen; Höhenlinien sind stilisiert |
| H3 | Missionsakte mit allen neun Angaben | Getestet | `src/ui/atlas.ts` `file()`, `src/levels/brief.json`, `tools/brief.mts`, `tools/ui-pictures.mjs` | `atlas.test.ts`, Bildprobe | Stadt antippen: Akte rechts, Lageplan angeheftet |  |
| H4 | Zielerfassung in drei Stufen bis zum Stadtgrundriss aus echten Kartendaten | Getestet | `src/ui/arrival.ts` | `atlas.test.ts` (Reihenfolge der Stufen), Bildfolge Moskau und Prag | Karte → Mission starten | Stadtgrundriss kommt aus denselben Daten wie die Karte im Spiel |
| H5 | Beobachtungsfenster mit echtem Spielbild, öffnet sich auf die volle Fläche | Getestet | `src/ui/arrival.ts` `hunt()`, `GameView.arrive()` | `atlas.test.ts`, Bildfolge | Karte → Mission starten | Dasselbe 3D-Bild wie im Spiel, keine zweite Welt |
| H6 | Eigene Kamerafahrt je Stadt, nicht durch Wände; ruhige Schleife bis zur Bestätigung | Getestet | `src/gameplay/flights.ts` | `flights.test.ts` (18 Wege, Abstand zu Wänden und Boden, ruhiger Lauf, nahtlose Schleife), Bildfolge aller Städte | Karte → Mission starten, nicht drücken | Kleine Dinge ohne Kollision (Lampenköpfe, Baumkronen) prüft der Test nicht, nur die Bildprobe |
| H7 | Übergang in die Ich-Perspektive; vorher läuft nichts | Getestet | `App.arrive()`, `GameView.arrive()`, `landed()` | Browserlauf Testszene 12: Zeit 0, Ladung 100 % bis zur Bestätigung | Leertaste, Klick oder Tippen | Gegner, Uhr und Verbrauch stehen, weil die Sitzung erst danach tickt |
| H8 | Überspringbar, Schnellstart bei erneutem Versuch, reduzierte Bewegung, keine künstliche Wartezeit | Getestet | `src/ui/arrival.ts` `skip()`, `still`, `quick` | `atlas.test.ts`, Browserlauf | Dreimal drücken; Einstellungen → Gameplay und Barrierearmut | Wird das Gerät in der Fahrt langsamer als etwa 13 Bilder je Sekunde, steht das Bild |

## I – Hauptmenü und Missionsende (§16, §17)

| Kennung | Anforderung | Status | Wo | Geprüft | Selbst ausprobieren | Einschränkung |
| --- | --- | --- | --- | --- | --- | --- |
| I1 | Hauptmenüszene: Wolga, zwei Männer, Treppenhauslicht, Wohnung; 60 s, sauberer Übergang | Getestet | `src/gameplay/menustory.ts`, `src/render/menufilm.ts`, `gaz24.ts` (zweite Tür), `levelview.ts` `stage` | `menustory.test.ts` (Zeiten, Wege, Fenster, Kamera), Bildfolge | Hauptmenü eine Minute stehen lassen | Auf der Grafikstufe Low und bei reduzierter Bewegung bleibt das Standbild |
| I2 | Mehrere Varianten; Menü jederzeit bedienbar, keine Last im Spiel | Getestet | `menustory.ts` `tale()` | `menustory.test.ts`: 200 Startwerte, jede Variante kommt vor | Hauptmenü mehrere Minuten offen lassen | Unter der Landkarte steht die Szene still, damit sie nichts kostet |
| I3 | Abschlussszenen aufgewertet, passend zu Stadt und Fluchtweg, Mischa dabei, Miliz zu spät | Getestet | `src/gameplay/film.ts` `SHOT`, `kerbside()`, `session.ts` `epilogue()`, `straggle()`, `src/render/film.ts` | `film.test.ts` für alle 21 Abfahrten, Bildfolge aller Städte | Testszene 13 | Die Miliz rennt nur bis an die Haltestelle, wenn sie den Spieler in den letzten 14 Sekunden gesehen hat |
| I4 | Rückkehr zur Karte, Stempel, Missionsakte | Getestet | `src/ui/homecoming.ts`, `sheets.ts` | `atlas.test.ts`, Echtzeitlauf Testszene 13 | Testszene 13 oder jeder Abschluss | Abschaltbar mit „Filmischer Missionsbeginn“ |
| I5 | Ergebnisbildschirm mit allen Werten und vier Knöpfen; Fundanimation | Getestet | `src/ui/screens.ts` `slip()`, `finds()`, `session.tally.items`, `homes.combed` | Browserlauf Workuta und Prag, Bildprobe | Nach jedem Abschluss | Ausrüstung und Sonderakten sind jetzt kleine Verweise unter den vier Knöpfen |
| I6 | Gespeichert vor dem Überspringen, keine doppelte Belohnung | Getestet | `App.complete()` speichert vor der Sequenz | Browserlauf: dreimal überspringen und neu laden, Stand unverändert; `save.test.ts` | Während der Abfahrt neu laden |  |

## J – Ton, Leistung, Spielstand, Tests (§18–§22)

| Kennung | Anforderung | Status | Wo | Geprüft | Selbst ausprobieren | Einschränkung |
| --- | --- | --- | --- | --- | --- | --- |
| J1 | Neue Zeilen mit IDs, Rollen, Untertiteln; tschechische Zeilen; Manifest, Zeichen, Credits, Trockenlauf; nichts erzeugt | Getestet | `tools/voice/pakete.mts`, `tools/voice/pakete/*.json`, `export.mjs --paket`, `docs/SPRACHPAKETE.md` | `packages.test.ts`: jede Zeile aufgenommen oder in genau einem Paket, Trockenlauf je Paket | `docs/SPRACHPAKETE.md` lesen | Nichts erzeugt. Für Tschechisch und die Durchsagen fehlt noch ein Casting |
| J2 | Neue Geräusche nach Liste | Getestet | `tools/asset-pipeline/20_audio_last.py`, `sfx8.flac`, `director.ts` `LAND` | `sounds.test.ts`: jeder Name im Code hat einen Klang; Pegel gemessen | Tasche öffnen, Gegenstände benutzen, Hindernis umwerfen | Gehört habe ich sie nicht, nur gemessen: Klangfarbe bitte selbst beurteilen |
| J3 | Leistung gegen 0.16.0 gemessen, kein Rückschritt, kein Speicherleck | Getestet | `docs/messungen/BERICHT_0.17.0.md` | `tools/bild-messung.mjs`, `frame-times.mjs`, `tick-times.ts`, Browsertest Kartenwechsel | FPS-Anzeige einschalten | Keine FPS vom Mac: Das kann nur Niklas messen |
| J4 | Spielstand: sichere Migration, dauerhaft und je Lauf getrennt | Getestet | `gameplay/save.ts`, `levels/order.ts` | `save.test.ts`, Browsertest Migration mit altem, halbem und neuem Profil | Einstellungen → Fortschritt: Sicherung von vor 0.17 |  |
| J5 | 23 automatische Tests aus §22 | Getestet | `tests/unit`, `tests/e2e` | 1.217 Unit-Tests, Liste unten |  |  |
| J6 | 13 Spieltest-Szenen aus §22 | Getestet | `gameplay/probe-017.ts` | `scenes17.test.ts` | Kapitel, ganz unten, 0.17 · 01 bis 18 | Nummer 10 (Ordschonikidse) ist mit der Karte archiviert |
| J7 | Prüfwerkzeuge für alle 18 Karten | Getestet | `tools/room-check`, `annex-check`, `home-check`, `gap-check`, `visual-check`, `cull-check` | alle 19 Karten mit dem fertigen Code, `gap-check` und `visual-check` auf den umgebauten Karten |  |  |

### Die 23 Pflichttests aus §22

| Nr. | Gegenstand | Wo geprüft |
| --- | --- | --- |
| 1 | Sichtverlust nach Blendung | `trail.test.ts`, `pursuit.test.ts` |
| 2 | Anti-Camping am letzten Odessa-Ziel | `trail.test.ts`, `scenes17.test.ts` 01 |
| 3 | Verfolgung nach mehreren Überstiegen | `trail.test.ts`, `v14.test.ts` |
| 4 | Inventar und Gegenstandsverbrauch | `satchel.test.ts` |
| 5 | Volles Inventar | `satchel.test.ts` |
| 6 | Stapelgrenzen | `satchel.test.ts` |
| 7 | Ablauf temporärer Effekte | `satchel.test.ts` |
| 8 | Schnellzugriff während Dialogen | `satchel.test.ts` |
| 9 | Pointer-Lock-Wechsel | Browser: `last.spec.ts` Tasche, `cities.spec.ts` Maussperre |
| 10 | Permanente Sammlerstücke | `collection.test.ts` |
| 11 | Spielstandmigration | `save.test.ts`, `migration.test.ts`, Browser: `last.spec.ts` |
| 12 | Bewohner und Folgefragen | `talks17.test.ts` |
| 13 | Zerstörte Telefone | `talks17.test.ts` |
| 14 | Meldungen durch den Wolga | `talks17.test.ts`, `surveil.test.ts` |
| 15 | Schrankausbruch | `burst.test.ts` |
| 16 | Umgeworfene Hindernisse und Navigation | `burst.test.ts` |
| 17 | Erreichbarkeit aller neuen Missionsziele | `levels.test.ts`, `extra.test.ts`, `supplement.test.ts` (flutet vom Start) |
| 18 | Beide Fluchtrouten jeder neuen Mission | `film.test.ts`, `night.test.ts`, `supplement.test.ts` |
| 19 | Kartenansicht und geografischer Zoom | `atlas.test.ts`, Browser: `last.spec.ts` |
| 20 | Überspringen von Kamerasequenzen | `atlas.test.ts`, Browser: `last.spec.ts` |
| 21 | Speicherung nach Missionsende | Browser: `last.spec.ts` Missionsende |
| 22 | Ressourcenfreigabe bei Kartenwechseln | Browser: `robust.spec.ts`, `last.spec.ts` |
| 23 | Keine verlorenen Funktionen | alle älteren Tests laufen weiter, keiner gelöscht |

## K – Auslieferung (§23, §24)

| Kennung | Anforderung | Status | Wo | Geprüft | Selbst ausprobieren | Einschränkung |
| --- | --- | --- | --- | --- | --- | --- |
| K1 | Private Vorschau mit 0.17.0 | Getestet | private Vorschau, Fassung 0.17.0 | 504 Dateien per Prüfsumme gleich dem getesteten Build, alle Ansichten und 19 Karten daraus geladen | Hauptmenü zeigt V0.17.0 | Nur für Niklas sichtbar |
| K2 | Dokumentation, Änderungsprotokoll, 15-Minuten-Spieltest | Getestet | `CHANGELOG.md`, `docs/PRODUCTION_STATUS.md`, `SPIELANLEITUNG.md`, `SPIELTEST_0.17.md`, `ZUSATZNAECHTE.md`, `WOHNUNGEN.md` | Namen, Wege und Zahlen gegen das Spiel geprüft | [SPIELTEST_0.17.md](SPIELTEST_0.17.md) |  |
| K3 | Vergleichsbilder der zwölf Neuerungen | Getestet | `docs/evidence/017-*.jpg` | Aufnahmen aus dem fertigen Build |  | Ordschonikidse ist durch Tschernobyl ersetzt |
| K4 | Abschlussbericht, 13 Punkte | Getestet | Abschlussnachricht vom 2. Januar 2027 | — |  |  |

# Nachtrag zu 0.17.0 (2. Januar 2027)

Wortlaut: [auftraege/AUFTRAG_0.17.0_NACHTRAG.txt](auftraege/AUFTRAG_0.17.0_NACHTRAG.txt). Verbindlicher Teil desselben Updates. Abschließende Gesamttests erst, wenn beide Aufträge umgesetzt sind. Abschnitt 13B (Ordschonikidse) ist durch Tschernobyl ersetzt, Magadan durch Omsk.

## L – Kartenänderungen

| Kennung | Anforderung | Status | Wo | Geprüft | Selbst ausprobieren | Einschränkung |
| --- | --- | --- | --- | --- | --- | --- |
| L1 | Neue Reihenfolge: Workuta, Leningrad, Norilsk, Wladiwostok, Wolgograd, Jekaterinburg, Murmansk, Omsk, Nowosibirsk, Moskau; nachvollziehbare Steigerung | Getestet | `levels/order.ts` `CAMPAIGN`, `climbOf`, `riskOf` | `migration.test.ts`, `content.test.ts` | Kapitelauswahl ansehen | Blick und Gehör der Miliz steigen von 0,90 auf 1,12 |
| L2 | Stabile Missions-IDs; Fortschritt, Bestzeiten, Sammlerstücke hängen nicht an der Reihenfolge; keine festen Grenzen 15/18 | Getestet | `levels/order.ts` `ID`, `MAP_IDS`, `save.ts` Schema 4 | `migration.test.ts`, `save.test.ts`, `extra.test.ts` |  |  |
| L3 | Spielstand: Sicherung vor der Migration, alte Abschlüsse nach Stadt, Magadan archiviert, Omsk neu ohne falsche Bestzeit, nichts verloren | Getestet | `save.ts` `BACKUP_KEY`, `retired`, `veteran` | `migration.test.ts`: voller, halber und neuer Stand | Einstellungen → Daten → Sicherung zurückholen | Magadan-Zeiten stehen nur noch im Archiv des Spielstands |
| L4 | Jekaterinburg: Titel mit Свердловск · 1976, historische Texte bleiben beim alten Namen | Getestet | `levels/index.ts` `headline`, `native`; `arrival.ts`, `atlas.ts` | `content.test.ts`, Bildprobe | Kapitel 6 ansehen und starten |  |
| L5 | Jekaterinburg sichtbar und baulich aufgewertet: Industrie, Schienen, Ural, Teich, Konstruktivismus, Arbeiterviertel | Getestet | `world/kit-ural.ts`, `06-sverdlovsk/works.ts` | `supplement.test.ts`, `levels.test.ts`, neun Bildproben | Kapitel 6: zum Weißen Turm und zum Teich gehen | Ural nur als Silhouette |
| L6 | Jekaterinburg: mehrere Werkseingänge, Wartungswege, Schichtwechsel, Arbeitergruppen, Abkürzungen, eigene Sammlerstücke | Getestet | `rules.ts` `Works`, `06-sverdlovsk/night.ts` `gates` | `supplement.test.ts`, `scenes17.test.ts` 14 | Testszene 0.17 · 14 | Sammlerstücke: Malachit-Ei, Weißer Turm, Hitzehandschuhe |
| L7 | Omsk: eigene Karte mit Irtysch, Brücke, Holzhäusern, Straßenbahn, Heizrohren, Dampf; historisch geprüft | Getestet | `world/kit-omsk.ts`, `19-omsk/` | `supplement.test.ts`, `levels.test.ts`, zwölf Bildproben | Kapitel 8 |  |
| L8 | Omsk: drei Wetterphasen mit Sichtweite der Miliz, Schrittgeräusch, Laternen | Getestet | `rules.ts` `Buran`, `render/weather.ts`, `effects.ts` | `supplement.test.ts`, `scenes17.test.ts` 15 | Testszene 0.17 · 15 |  |
| L9 | Omsk: Fußspuren nur aus der Nähe lesbar, verwehen, keine Ortung | Getestet | `rules.ts` `Buran` (erbt von `Prints`) | `supplement.test.ts` | Im Schnee laufen, dann im Sturm |  |
| L10 | Omsk: neun Plakate in sechs Bereichen, zwei Wege zum Ausgang, Flucht, Fahrt, Dialoge, Sammlerstück | Getestet | `19-omsk/night.ts`, Flucht mit dem Aerosani | `film.test.ts`, `flights.test.ts`, `collection.test.ts` | Kapitel 8 zu Ende spielen |  |
| L11 | Kasan: verschlossene Akte, Freischaltung nach zehn Kapiteln mit Animation, auch für bisherige Spieler | Getestet | `ui/sealed.ts`, `save.ts` `secretOpen`, `unsealed` | `migration.test.ts`, Browserprobe mit altem Spielstand | Kapitel öffnen: Die Akte bricht einmal auf |  |
| L12 | Kasan: eigene Karte, Kreml, Mauern, Holzhäuser, tatarische Beschriftung, historisch geprüft, Bodennebel | Getestet | `world/kit-kazan.ts`, `20-kazan/` | `supplement.test.ts`, `levels.test.ts`, Bildproben | Kapitel 11 | Die Kul-Scharif-Moschee fehlt mit Absicht: gebaut erst 1996 bis 2005 |
| L13 | Kasan: wandernde Kontrollstellen, vorhersagbar durch Beobachtung, Funk und Gespräche; Wolga, Informanten, Geister, zwei Fluchten | Getestet | `rules.ts` `Closed`, `gameplay/omens.ts` | `supplement.test.ts`, `scenes17.test.ts` 16 und Erscheinungen | Testszene 0.17 · 16, dabei die Karte öffnen |  |
| L14 | Kasan: Anhänger, Handschuhe, Stempel, Kennzeichen im Profil, eigenes Ende, Sammlungseintrag, sichtbar hochwertiger | Getestet | `story/collection.ts` `prizes`, `screens.ts` `elfmark`, Film „Schwarzer Wolga“ | `collection.test.ts`, `film.test.ts` | Kapitel 11 abschließen, dann Sammlung und Hauptmenü |  |
| L15 | Ordschonikidse archiviert, Bausteine weiter benutzt, nicht als neunte Zusatzmission sichtbar | Getestet | `levels/order.ts` `ARCHIVED` | `extra.test.ts`, `content.test.ts` |  | Karte bleibt gebaut und geprüft; Fundstücke liegen jetzt in Tbilissi und Grosny |
| L16 | Tschernobyl: Herbst 1986, „Zehn Jahre später“, eigene Einordnung, respektvoll, Stadt erst seit Monaten leer | Getestet | `21-pripyat/level.ts` `card`, `hud.ts` `card` | Bildprobe | Zusatznacht 7 starten |  |
| L17 | Tschernobyl: Karte mit Riesenrad, Autoscooter, Wohnblocks, Kindergarten, Schule, Kulturpalast, Bussen, Kontrollpunkt, Kraftwerk in der Ferne | Getestet | `world/kit-pripyat.ts`, `21-pripyat/level.ts` | `levels.test.ts`, `supplement.test.ts`, Bildproben | Zusatznacht 7 |  |
| L18 | Tschernobyl: keine Passanten, eigene Stille, seltene Bewohner, manche nicht wirklich | Getestet | `night.ts` `deserted`, `souls`, `LAND` | `supplement.test.ts` |  |  |
| L19 | Strahlung: vier Zonen, erkennbar, fair, Wegentscheidungen, Geigerzähler ohne Taschenplatz, missionseigene Gegenstände | Getestet | `gameplay/dose.ts`, `ui/counter.ts` | `supplement.test.ts`, `scenes17.test.ts` 17 | Testszene 0.17 · 17 | Spielregel, keine Darstellung echter Dosiswerte |
| L20 | Der Unbekannte: Schutzanzug, Gasmaske, eigenes Verhalten, Lampe wirkt schwächer, kein Teleport | Getestet | `21-pripyat/mission.ts` `stranger`, `militia.ts` `visor`, `surge` | `supplement.test.ts` | Zusatznacht 7 ab Station 2 |  |
| L21 | Tschernobyl: eigene Erscheinungen, sparsam | Getestet | `gameplay/omens.ts`, `21-pripyat/night.ts` `omens` | `supplement.test.ts`, `scenes17.test.ts` |  | Höchstens alle anderthalb Minuten eine |
| L22 | „Die letzte Aufzeichnung“: elf Stationen, zwei Reihenfolgen, zwei Fluchten, 15–25 Minuten | Getestet | `21-pripyat/mission.ts` | `supplement.test.ts`, Testspieler auf beiden Lösungswegen | Zusatznacht 7, oder Testszene 0.17 · 18 | Dauer geschätzt: Der Testspieler kennt jeden Ort und braucht gut sechs Minuten |
| L23 | Tschernobyl: eigenes Ende mit Licht im Wohnblock, Funkspruch, Stempel „Akte geschlossen“; vier Sammlerstücke | Getestet | `film.ts` `stay`, `homecoming.ts`, `story/collection.ts` | `film.test.ts`, `collection.test.ts`, Bildproben beider Enden | Testszene 0.17 · 18 | Testszenen speichern nichts, also auch kein Sammlerstück |
| L24 | Beide Auswahlansichten: Namen, Nummern, Koordinaten, Texte, Bilder, Fahrten, Ladeanimation, Ergebnis, Sammlung, Statistik, Sprachpakete, Testszenen | Getestet | `geo.ts`, `brief.json`, `flights.ts`, `sheets.ts`, `SPRACHPAKETE.md` | `atlas.test.ts`, `flights.test.ts`, `scenes17.test.ts` | Kapitel → Karte |  |
| L25 | Echte, unverwechselbare Vorschaubilder; Tschernobyl als versiegelte Akte 1986 | Getestet | `tools/ui-pictures.mjs`, `public/assets/ui/ch06, ch19, ch20, ch21` | Bildprobe | Kapitel und Zusatznächte ansehen |  |
| L26 | Gemeinsame Abschlusstests nach §13 des Nachtrags | Getestet | `docs/PRODUCTION_STATUS.md`, Abschnitt Tests | 1.217 Unit-Tests, 49 Browser-Tests, 1.143 Sichtproben, 380 Simulationsläufe, Raum-, Nebenort- und Wohnungsprüfung auf allen 19 Karten |  | Ohne Grafikkarte; FPS nur auf dem Mac messbar |
| L27 | Abschluss nach §14: Vorschau, Übersichten, Nachweise, Bilder, Kurzanleitung | Getestet | Abschlussnachricht, `docs/evidence/017-*`, `SPIELTEST_0.17.md` | — | [SPIELTEST_0.17.md](SPIELTEST_0.17.md) |  |
