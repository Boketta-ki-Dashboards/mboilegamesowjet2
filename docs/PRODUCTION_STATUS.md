# Produktionsstand

Stand: 27. Dezember 2026 · Version 0.14.1 „Performance & Pursuit“ · Zweig `claude/modest-wozniak-1sgyq0`

**Wer hier weiterarbeitet, liest zuerst diese Datei.** Was neu ist, steht in [CHANGELOG.md](../CHANGELOG.md).

## Kurzfassung

Zehn Kapitel und fünf Zusatznächte sind von Anfang bis Ende spielbar. Niklas hat 0.14.0 auf einem MacBook Pro M1 ausführlich gespielt und für gut befunden. 0.14.1 geht auf seine Messwerte und Bilder ein: weniger Zeichenlast, vier behobene Geometriefehler, hartnäckigere Miliz. 176 Sprachaufnahmen sind im Spiel. Es fehlen: seine Messung von 0.14.1 auf dem Mac und die Aufnahmen für 36 neue oder noch computererzeugte Zeilen.

## Aktuelles Ziel

Vorgabe von Niklas Boketta:

- Das Spiel ist **vorerst nur für ihn selbst**. Keine Veröffentlichung, GitHub Pages bleibt aus, keine automatische Übernahme nach `main`.
- Zuerst soll er es **einmal bis zum Ende durchspielen** können. Was dabei fehlt oder stört, wird als Nächstes erledigt.
- Es bleibt ein Einzelspieler-Spiel.
- **Stimmen:** keine kostenpflichtige Erzeugung ohne gesonderte Freigabe.

## Nachweise zum Auftrag 0.14.1

| Situation aus dem Auftrag | Nachweis |
| --- | --- |
| 1. Im Zimmer blenden und danebenstehen | `v141.test.ts`, sechs Städte; `ambush.test.ts`, alle Plakatzimmer in zehn Städten |
| 2. Blenden und durch eine Tür flüchten | `v141.test.ts`; `ambush.test.ts` prüft auch den ungünstigsten Weg an ihm vorbei |
| 3. Blenden und sich verstecken | `v141.test.ts`, drei Städte |
| 4. Über drei Fenster hintereinander | `v141.test.ts`, sechs Städte: 0,60 s, kein Halt davor oder danach |
| 5. Treppen und Stockwerke | `v141.test.ts`, acht Städte |
| 6. Finale mit beiden Treffern | `v141.test.ts`, `v14.test.ts` |
| 7. Leistung aus identischen Kameras | [messungen/BERICHT_0.14.1.md](messungen/BERICHT_0.14.1.md) |
| Nichts Sichtbares fehlt | `tools/cull-check.mjs`, alle 15 Städte; `sight.test.ts` |
| Schwebende oder falsch gebaute Teile | `tools/visual-check.ts`, alle 15 Städte |

**Angepasste Tests:** Vier Fälle verlangten den alten Abgang ins Freie. Sie prüfen jetzt, dass er bleibt, dass man an ihm vorbeikommt und dass die Jagd weitergeht. Drei weitere setzten voraus, dass er den Spieler ohne Sicht kennt oder nach dem Blitz sofort stillsteht. Gelöscht wurde keiner.

## Nachweise zum Auftrag 0.14

| Prüfung aus dem Auftrag | Nachweis |
| --- | --- |
| Fünf Zusatznächte: alle Schritte, drei Varianten, falsche Griffe, beide Wege, Zwischenstände aus 0.13 | `extra.test.ts`, `extra.spec.ts` |
| 20 Läufe je Zusatznacht auf „Standard“, dazu je 6 auf „Erkundung“ und „Albtraum“ | [messungen/BERICHT_0.14.0.md](messungen/BERICHT_0.14.0.md) |
| Alles erreichbar, keine Engstellen, nichts verstellt | `tools/extra-check.ts`, `tools/annex-check.ts`, `tools/gap-check.ts`, `daily.test.ts` |
| Lampe 15 % und 7,5 s, Zweierfolge im Finale | `flashlight.test.ts`, `v14.test.ts` |
| Überstiege: Spieler, Miliz, Mischa, Sperre nach drei Nutzungen | `v14.test.ts`; Szene „Fenster“, Bild `014-ueberstieg.jpg` |
| Schrank: Zeuge, richtige Tür, Aufgeflogen | `v14.test.ts`; Szenen „Schrank“ und „Zeuge“ |
| Gespräche mit Frist, Fehlerstufen, Griffbalken | `bureau.test.ts`, `v14.test.ts`, `state.spec.ts` (Tastatur, Controller, Touch) |
| Geist: Blick, Schock, Umdrehplan | `night.test.ts`, `v14.test.ts` |
| Mischa: Aufträge, Warnung, Rettung, Tod nur einmal und abschaltbar | `v14.test.ts`; Szene „mischatod“ |
| Jede neue Testszene erreicht ihr Ereignis | `probe.test.ts` |
| Kulisse in allen 15 Städten, auch aus der Abfahrtskamera | Bilder durchgesehen, `docs/evidence/014-*.jpg` |
| 176 Aufnahmen unverändert und abspielbar | `voice.spec.ts` und Dekodierung aller Dateien |

## Nachweise zum Auftrag 0.13

| Prüfung aus dem Auftrag | Nachweis |
| --- | --- |
| Gewöhnliches Gespräch, verdeckter Informant, widersprüchliche Antwort | `state.test.ts`, `bureau.test.ts` |
| Kontrolle bestanden und gescheitert, Schweigen, Weglaufen | `bureau.test.ts`, `state.spec.ts` |
| Befreiung gelungen, misslungen, letzte Gelegenheit | `bureau.test.ts`, `state.spec.ts` |
| Wiedererkennung, Ersatzmantel, Wachposten | `bureau.test.ts` |
| Wegschieben, ansprechen, abwarten | `bureau.test.ts`; Szene „jemand steht in der Tür“ mit jagender Miliz |
| Mischas Aussage, einmal je Kapitel | `bureau.test.ts` |
| Wagen in 15 Städten: nur Straße, nie im Haus, nie sichtbar aufgetaucht; Ermittler steigt aus | `surveil.test.ts`, `probe.test.ts` |
| Odessa: Ermittler und zwei Beamte | `probe.test.ts` (Szene „sie sprechen miteinander“) |
| Alle 15 Ereignisse treten im Spielverlauf auf | `surveil.test.ts` |
| Nie zwei erzwungene Ereignisse zugleich | `surveil.test.ts`: zehn Läufe in fünf Städten auf „Albtraum“ |
| Spielstand aus 0.12, Kapitelneustart, kaputte Angaben | `dossier.test.ts`, `save.test.ts` |
| Tastatur, Controller, Touch, Haltefunktion | `state.spec.ts` |
| Fehlende Sprachdateien | `cities.spec.ts`; eine defekte Datei stoppt weder Untertitel noch Spiel |
| PS1-Filter | `state.spec.ts` läuft mit eingeschaltetem Filter; Bilder `docs/evidence/013-*.jpg` |

## Nachweise zum Auftrag 0.11 und 0.12

| Prüfung | Nachweis |
| --- | --- |
| Ganze Kampagne, 90 Plakate, sechs Reihenfolgen der letzten Gruppe je Stadt, beide Wege | `levels.test.ts`, `campaign-*.test.ts`, `campaign.spec.ts` |
| Fünf Zusatznächte: Erfolg, Umweg, Niederlage, Wiederholen, Speichern, Neuladen | `extra.test.ts`, `extra.spec.ts` |
| Mischa bei 0, 6, 7, 8, 9 Funden und 0, 18, 75, 90, 100 % Energie, Ablehnen, Neuladen, alte Spielstände | `friend.test.ts`, `save.test.ts` |
| Geist: direkter und seitlicher Blick | `night.test.ts`, Spieltest-Szenen 1 und 2 |
| Zimmerhinterhalt, erzwungener Rückzug, sicherer und besetzter Spind | `ambush.test.ts`, `probe.test.ts` |
| Alle 50 Alltagsgegenstände gesetzt, erreichbar, nichts verstellt | `daily.test.ts`, [ALLTAG.md](ALLTAG.md) |
| Schichtbus: kommt außer Sicht, hält für Menschen, niemand läuft hinein | `shuttle.test.ts` |
| Jede Spieltest-Szene startet und zeigt ihre Regel, ohne Belohnung | `probe.test.ts` |
| Defekte Audiodateien, verweigerte Maussperre, Fokusverlust | `robust.spec.ts`, `cities.spec.ts` |

**Simuliert, nicht echt:** Controller, Touch und Maussperre werden im Test nachgebildet. Grafik läuft ohne Grafikkarte.

Bilder: `docs/evidence/012-*.jpg`, Kapitelbilder der Zusatznächte: `public/assets/ui/ch11.webp` bis `ch15.webp`.

## Tests

| Prüfung | Umfang |
| --- | --- |
| Unit-Tests | 745, alle grün |
| Browser-Tests (Chromium) | 40 von 40 bestanden, darunter die ganze Kampagne, alle fünf Zusatznächte und die Überwachung mit Tastatur, Controller und Touch |
| GitHub-Testlauf | Dieselben Tests ohne Grafikkarte. In früheren Läufen überschritten einzelne Echtzeit-Tests dort ihre Wartezeit. |
| WebKit und Firefox | Starttests in der CI. WebKit ist die Engine von Safari, aber nicht Safari selbst. |
| Asset-Prüfung | 449 Dateien mit Lizenz, 38,1 MB |
| Tonprüfung | 220 Einzelklänge und alle Schleifen; nur die Naht der Seilwinde liegt 1,1-fach über dem Nachbarwert |

## Fluchtwege

Freier Sprint vom letzten Fund bis ins Freie in Sekunden. „Vorher“ ist der günstigste Fund in 0.9.1.

| Kapitel | Vorher | Plakat 7 | Plakat 8 | Plakat 9 | Weg А / Б ab Plakat 9 (m) |
| --- | --- | --- | --- | --- | --- |
| Workuta | 2,5 | 37,9 | 35,1 | 11,2 | 54 / 91 |
| Norilsk | 1,8 | 13,2 | 15,4 | 9,6 | 49 / 79 |
| Murmansk | 2,4 | 17,4 | 16,5 | 12,0 | 59 / 97 |
| Leningrad | 3,0 | 16,7 | 32,4 | 13,3 | 71 / 99 |
| Wolgograd | 2,5 | 11,5 | 25,7 | 25,0 | 120 / 143 |
| Swerdlowsk | 2,0 | 9,3 | 11,4 | 23,7 | 135 / 166 |
| Nowosibirsk | 2,6 | 41,8 | 12,5 | 27,8 | 136 / 216 |
| Magadan | 2,3 | 39,7 | 33,9 | 12,1 | 57 / 107 |
| Wladiwostok | 2,3 | 14,3 | 18,7 | 11,0 | 50 / 74 |
| Moskau | 16,4 | 20,6 | 25,9 | 15,3 | 74 / 99 |

## Riskant oder vorsichtig

Gemessen mit 0.10.0, seitdem nicht wiederholt.

`npx tsx tools/style-runs.ts <stadt> <läufe>` schickt denselben Testspieler mit denselben Startwerten zweimal los. Riskant heißt: immer rennen, Lampe an. Vorsichtig heißt: gehen, Lampe aus, Lichtkegel abwarten.

| Kapitel | Riskant entkommen | Vorsichtig entkommen | Jagden riskant → vorsichtig |
| --- | --- | --- | --- |
| Workuta | 3 von 12 | 7 von 12 | 7,3 → 7,1 |
| Norilsk | 4 von 6 | 5 von 6 | 4,7 → 6,2 |
| Murmansk | 2 von 6 | 3 von 6 | 5,3 → 5,8 |
| Leningrad | 1 von 6 | 5 von 6 | 6,7 → 5,3 |
| Wolgograd | 2 von 6 | 6 von 6 | 6,2 → 1,8 |
| Swerdlowsk | 0 von 12 | 5 von 12 | 7,4 → 5,4 |
| Nowosibirsk | 2 von 6 | 5 von 6 | 5,8 → 5,2 |
| Magadan | 3 von 6 | 6 von 6 | 6,2 → 3,7 |
| Wladiwostok | 1 von 6 | 5 von 6 | 7,0 → 7,0 |
| Moskau | 2 von 6 | 4 von 6 | 6,2 → 3,0 |

Kleine Stichproben: Sie zeigen die Richtung, keine genauen Quoten.

- **Wolgograd, Startwert 500:** Der riskante Lauf rennt über den Platz und wird nach dem neunten Plakat siebenmal gejagt. Der vorsichtige wartet am Rand, bis der Lichtkreis vorbei ist, und wird ab dem dritten Plakat gar nicht mehr gejagt. Er braucht 373 statt 298 Sekunden.
- **Nowosibirsk, Startwert 500:** Im riskanten Lauf melden zwei Zeugen das Abreißen, der Beamte läuft zu ihnen, und der Lauf endet mit der Festnahme. Der vorsichtige Lauf wird genauso oft gejagt, bricht aber öfter den Sichtkontakt ab und entkommt.
- **Workuta:** Dieser Vergleich deckte einen Fehler im Entwurf auf. Auch langsame Schritte blieben 48 s lesbar, Vorsicht lohnte sich nicht. Jetzt verwehen sie nach 20 s.

## Messwerte 0.14.0 → 0.14.1

Vollständig in [messungen/BERICHT_0.14.1.md](messungen/BERICHT_0.14.1.md). Kurz:

- **Zeichenaufrufe:** draußen 35 % weniger, in Innenräumen 70 % weniger. **Dreiecke:** 39 % und 75 % weniger.
- **Bildzeit im Softwarebild:** 15 bis 26 % kürzer, langsamstes Hundertstel 11 bis 29 %. Mit PS1-Filter 80 % weniger Bildpunkte.
- **Ladezeit im Softwarebild:** im Mittel ein Fünftel länger.
- **Bildraten auf dem Mac:** noch nicht gemessen.
- **Testspieler auf „Standard“:** Hauptstädte 83 von 120, Zusatznächte 41 von 60.

## Messwerte 0.13.1 → 0.14.0

Vollständig in [messungen/BERICHT_0.14.0.md](messungen/BERICHT_0.14.0.md). Kurz:

- **Zeichenaufrufe:** Hauptstädte 6 bis 14 % weniger, Zusatznächte 6 bis 22 % mehr. **Dreiecke:** 9 bis 48 % mehr.
- **Ladezeit im Softwarebild:** Hauptstädte bis zu drei Sekunden länger. Auf echter Grafikkarte nicht gemessen.
- **Testspieler auf „Standard“:** Hauptstädte 95 von 120, Zusatznächte 73 von 100. Er nutzt weder Überstiege noch Mischas Aufträge.

## Messwerte 0.12.0 → 0.13.0

`node tools/perf.mjs medium`, beide Stände gleichzeitig auf demselben Rechner.

| Kapitel | Download (MB) | Zeichenaufrufe | Dreiecke (Tsd.) | Rechenzeit je Schritt im Mittel (ms) |
| --- | --- | --- | --- | --- |
| Workuta | 20,4 → 21,3 | 679 → 691 | 497 → 522 | 0,34 → 0,45 |
| Leningrad | 19,1 → 20,4 | 576 → 588 | 457 → 469 | 0,48 → 0,58 |
| Nowosibirsk | 19,8 → 20,5 | 642 → 644 | 410 → 411 | 0,38 → 0,60 |
| Moskau | 19,8 → 21,2 | 615 → 621 | 380 → 379 | 0,36 → 0,49 |
| Odessa | 18,6 → 20,6 | 733 → 765 | 358 → 406 | 0,15 → 0,25 |

- **Zeichenaufrufe:** 0 bis 4 % mehr, **Dreiecke:** 0 bis 5 %, in Odessa 13 % (dort sind jetzt mehr Leute unterwegs).
- **Download:** 0,7 bis 2 MB mehr: Ermittlermodell, neue Geräusche, Motor.
- Gemessen beim Rundumblick am Start. Ermittler und Wagen kommen erst später dazu.

## Messwerte 0.10.0 → 0.12.0

`node tools/perf.mjs medium`, beide Stände gleichzeitig auf demselben Rechner, gleicher Startwert, höchster Wert beim Rundumblick am Start.

| Kapitel | Download (MB) | Zeichenaufrufe | Dreiecke (Tsd.) |
| --- | --- | --- | --- |
| Workuta | 19,7 → 20,4 | 640 → 679 | 467 → 497 |
| Norilsk | 19,8 → 19,9 | 612 → 629 | 380 → 424 |
| Murmansk | 19,0 → 19,7 | 504 → 518 | 423 → 453 |
| Leningrad | 18,5 → 19,1 | 555 → 576 | 420 → 457 |
| Wolgograd | 19,0 → 19,6 | 408 → 415 | 288 → 303 |
| Swerdlowsk | 18,5 → 19,8 | 606 → 618 | 285 → 325 |
| Nowosibirsk | 18,5 → 19,8 | 623 → 642 | 384 → 410 |
| Magadan | 18,8 → 19,6 | 511 → 518 | 254 → 293 |
| Wladiwostok | 18,5 → 19,2 | 533 → 534 | 327 → 342 |
| Moskau | 19,2 → 19,8 | 601 → 615 | 358 → 380 |

- **Zeichenaufrufe:** 0 bis 6 % mehr.
- **Dreiecke:** 5 bis 15 % mehr. Ursache geprüft: Mischa steht seit 0.11 schon beim Start im Bild (rund 30.000 Dreiecke), dazu kommen die Alltagsgegenstände. Drei Städte liegen deshalb über 10 %. Das ist hingenommen, weil die Zeichenaufrufe kaum steigen.
- **Zusatznächte:** 17,3 bis 19,1 MB, 658 bis 872 Zeichenaufrufe, 358.000 bis 500.000 Dreiecke.
- **Rechenzeit je Schritt:** im Mittel 0,2 bis 0,5 ms, langsamstes Hundertstel 4 bis 12 ms. Die Werte schwanken auf diesem ausgelasteten Rechner stark.
- **Speicher nach fünf Kapitelwechseln:** Workuta 84,3 → 86,1 → 87,0 MB, Nowosibirsk 95,2 → 96,5 → 97,3 MB. Geometrien (369 und 770) und Texturen (105 und 113) bleiben gleich, es sammelt sich also nichts im Grafikspeicher an.
- **Bildraten auf echter Hardware sind nicht gemessen.** Hier gibt es keine Grafikkarte.

## Schwierigkeit

**0.14.1:** auf „Standard“ 83 von 120 in den Hauptstädten und 41 von 60 in den Zusatznächten, „Erkundung“ 41 von 45, „Albtraum“ 15 von 45. Die Miliz ist hartnäckiger, der Testspieler nutzt die Betäubung jetzt zum Weglaufen.

**0.14.0:** auf „Standard“ 95 von 120 in den Hauptstädten (0.13.0: 98 von 120) und 73 von 100 in den Zusatznächten, siehe [messungen/BERICHT_0.14.0.md](messungen/BERICHT_0.14.0.md). Ein Lampentreffer kostet jetzt 15 % und 7,5 Sekunden, im Finale braucht es zwei. Ausgeglichen ist das mit stärkeren Batterien, einem längeren Nachbild und schwächeren Sinnen der Miliz in Workuta und Leningrad. Am schwersten sind Swerdlowsk und Moskau. Die Tabellen darunter sind älter.

Geschaffte Läufe des automatischen Testspielers in 0.13.0:

| Kapitel | Erkundung (von 5) | Standard (von 12) | Albtraum (von 5) |
| --- | --- | --- | --- |
| Workuta | 5 | 8 | 1 |
| Norilsk | 5 | 11 | 3 |
| Murmansk | 4 | 8 | 3 |
| Leningrad | 5 | 12 | 3 |
| Wolgograd | 5 | 9 | 2 |
| Swerdlowsk | 5 | 10 | 2 |
| Nowosibirsk | 5 | 10 | 3 |
| Magadan | 5 | 12 | 4 |
| Wladiwostok | 5 | 8 | 1 |
| Moskau | 5 | 10 | 2 |
| **Summe** | **49 von 50** | **98 von 120** | **24 von 50** |

Zusatznächte: 30 von 30, 49 von 60 und 12 von 30. Kein Lauf blieb hängen.

In 22 verdächtigen Läufen (ab Stufe III, fünf Städte, „Standard“) gab es im Schnitt 1,1 Personenkontrollen, in 19 davon eine oder zwei.

Zum Vergleich 0.12.0:

| Kapitel | Erkundung (von 5) | Standard (von 12) | Albtraum (von 5) |
| --- | --- | --- | --- |
| Workuta | 5 | 9 | 0 |
| Norilsk | 5 | 10 | 3 |
| Murmansk | 4 | 11 | 0 |
| Leningrad | 5 | 10 | 1 |
| Wolgograd | 5 | 6 | 2 |
| Swerdlowsk | 5 | 10 | 0 |
| Nowosibirsk | 5 | 11 | 3 |
| Magadan | 5 | 12 | 3 |
| Wladiwostok | 5 | 7 | 0 |
| Moskau | 5 | 11 | 4 |
| **Summe** | **49 von 50** | **97 von 120** | **16 von 50** |

0.10.0 lag auf „Standard“ bei 193 von 240, also gleichauf. Zusatznächte: 27 von 30, 45 von 60 und 15 von 30, siehe [ZUSATZNAECHTE.md](ZUSATZNAECHTE.md). Stellschrauben: `mods` in der jeweiligen `level.ts` und `src/gameplay/difficulty.ts`.

## Bekannte Grenzen

- Nicht auf echtem Mac, iPhone, Controller oder mit echter Grafikkarte getestet.
- **Stimmen:** Alle 176 Zeilen sind aufgenommen (KI-erzeugt mit ElevenLabs). Die acht Hörproben sind freigegeben, die übrigen 168 hat noch niemand angehört. Durchsagen, Funk, zwei Milizrufe und das Flüstern sind weiterhin einfache Computerstimmen, siehe [STIMMEN.md](STIMMEN.md).
- Musik, Durchsagen, Funk und alle Geräusche hat niemand angehört. Durchsagen und Funk sind computererzeugt.
- Georgische und ukrainische Aufschriften hat kein Muttersprachler geprüft.
- **0.13:** Wie bedrohlich sich Informanten und Kontrollen anfühlen, hat noch kein Mensch beurteilt. Der Testspieler misst nur, ob es schaffbar ist.
- Am Wolga öffnet sich nur die Beifahrertür.
- Ermittler und Offiziere unterscheiden sich nur durch Hut und Mantelton, nicht im Verhalten.
- Die Miliz weicht dem Wagen aus, indem sie an ihm entlanggleitet; ihr Wegenetz kennt ihn nicht.
- Ein Beamter kann seitlich durch den stehenden Schichtbus laufen, weil sein Wegenetz den Bus nicht kennt.
- Auf „Standard“ schafft der Testspieler Swerdlowsk nur in 6 und Moskau in 7 von 12 Läufen.
- **Zeit je Zusatznacht:** Das Ziel von 8 bis 12 Minuten kann nur ein Mensch messen.
- **Kiew** braucht 22 % mehr Zeichenaufrufe als in 0.13.1, der Richtwert war 15 %.
- **Hauptstädte:** Neu sind Nebenorte, Verbindungen und Gegenstände. Die begehbare Außenfläche ist nicht gewachsen.
- Zehn neue Zeilen aus 0.14 erscheinen nur als Untertitel.
- Das Mosaik in Wolgograd und die Figur mit dem Schwert sind eigene Entwürfe.
- Sechs Zitate sind allgemein überliefert, aber nicht am Volltext geprüft, siehe [ZITATE.md](ZITATE.md).
- Alle Plakate sind eigene Entwürfe, keine historischen Originale. Straßen und Läden sind erfunden.
- Ein Wechsel der Grafikqualität wirkt bei Geometrie und Licht erst nach Neustart des Kapitels.

## Entscheidungen

- **Regel statt Drehbuch** (0.10.0): Jede Stadt wird über `night.ts` beschrieben. Neue Ereignisse gehören dorthin, nicht in `session.ts`.
- **Mischa** steht auf der Karte, sobald man ihn kennt. Er ist nie Pflicht.
- **Keine Roboterstimme als Ersatz:** Fehlt eine Aufnahme, bleibt es beim Untertitel.
- **Neuentwicklung statt Umbau** (0.9.0): siehe [LEGACY_AUDIT.md](LEGACY_AUDIT.md).
- **Zeitraum:** Die Geschichte beginnt am 14. Dezember 1976 in Workuta und endet am 14. Dezember 1977 in Moskau.
- **Der Geist ist eine Frau im Kopftuch**, 2,24 m groß. So unterscheidet sie sich im Umriss sofort von der Miliz und passt in die Zeit.
- **Zwei russische Sprecher wurden verworfen:** „irina“ (Lizenz unbekannt) und „ruslan“ (nur nicht-kommerziell).
- **Zusatznächte sind eigene Aufgaben** (0.12.0): `Mission` in `src/gameplay/mission.ts` ersetzt dort die Plakate. Fortschritt liegt getrennt unter `extra` im Spielstand.
- **Alltagsgegenstände** (0.12.0) setzt `daily()` ganz zuletzt, damit kein Plakat, Schrank oder Weg sich verschiebt.
- **Straßenmöbel** setzt `dress()` in allen Städten automatisch neben die Wege.

## Nächste Schritte

1. Tbilissi ganz spielen und die neuen Testszenen ausprobieren, Zeit notieren.
2. Die fünf Minuten aus der [Spielanleitung](SPIELANLEITUNG.md) ausprobieren, dann den Mac-Testplan.
3. Aufnahmen im Spiel anhören, auffällige Zeilen nennen, siehe [STIMMEN.md](STIMMEN.md).
4. Kapitel und Zusatznächte durchspielen. Befunde unter „Rückmeldungen“ eintragen und abarbeiten.
5. Logo nach `assets/branding/` hochladen.
6. Später und nur auf Wunsch: GitHub Pages aktivieren.

## Rückmeldungen

- 0.9.0, Spielaufnahme: Lichtringe an Laternen und beim Blenden, zu passive Miliz, Taschen zeigen 1/9 statt 2/9. Alles in 0.9.1 behoben.
- 0.9.1, Auftrag mit drei Bildschirmfotos: letztes Plakat neben Tor 4, Riesenregal im Schnee, Treppenhaus, künstliche Stimmen, starrer Ablauf. Bis auf die Stimmen in 0.10.0 behoben.

## Prompt zum Fortsetzen

> Lies `docs/PRODUCTION_STATUS.md` und `docs/ARCHITECTURE.md`. Arbeite auf dem Zweig `claude/modest-wozniak-1sgyq0` weiter. Prüfe zuerst mit `npm ci`, `npm run check` und `npm run test:e2e`, ob alles grün ist. Erledige dann die nächsten Schritte aus dem Statusdokument. Lass `legacy/` und `Newgame1/` unverändert.
