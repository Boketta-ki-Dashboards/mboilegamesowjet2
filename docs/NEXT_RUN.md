# Nächster Lauf

## Stand 0.17.0 „Die letzte Chance“

Zwei verbindliche Aufträge, ein Update: [AUFTRAG_0.17.0.txt](auftraege/AUFTRAG_0.17.0.txt) und [Nachtrag mit Kartenänderungen](auftraege/AUFTRAG_0.17.0_NACHTRAG.txt). Nachweis je Anforderung: [AUFGABEN_0.17.md](AUFGABEN_0.17.md).

| | |
| --- | --- |
| Zweig | `claude/modest-wozniak-1sgyq0` (kein Force-Push, kein Merge nach `main`, Pages bleibt aus) |
| Abgeschlossen | beide Aufträge, gemeinsame Abschlusstests, Berichte |
| Vorschau | Fassung 0.17.0 vom 2. Januar 2027, alle 504 Dateien mit dem getesteten Build abgeglichen |
| Stimmen | 667 Zeilen, 18.963 Zeichen vorbereitet, **nichts gesendet**, siehe [SPRACHPAKETE.md](SPRACHPAKETE.md) |
| Messwerte | [messungen/BERICHT_0.17.0.md](messungen/BERICHT_0.17.0.md) |

- **Feste Kennungen:** 1 Workuta, 2 Norilsk, 3 Murmansk, 4 Leningrad, 5 Wolgograd, 6 Jekaterinburg (Swerdlowsk), 7 Nowosibirsk, 8 Magadan (Archiv), 9 Wladiwostok, 10 Moskau, 11 Sotschi, 12 Tbilissi, 13 Kiew, 14 Odessa, 15 Taschkent, 16 Prag, 17 Ordschonikidse (Archiv), 18 Grosny, 19 Omsk, 20 Kasan, 21 Tschernobyl. Die Reihenfolge steht getrennt davon in `src/levels/order.ts`. Neue Karten bekommen neue Nummern, alte werden nie neu vergeben.
- **Nichts senden:** keine ElevenLabs-Aufnahmen ohne eigene Freigabe.
- **Tests:** Bestandenes nicht ohne Grund wiederholen (Wunsch von Niklas, 28. Dezember 2026).

- **Grenze der Vorschau:** höchstens 512 Dateien je Fassung, belegt sind 504. Darum stehen dort die 21 Lagepläne (`ui/planNN.webp`) und 13 kleine Schriftschnitte als `data:`-Adressen im Stilblatt. Kommen Dateien dazu, zuerst dort oder bei den Klangpaketen bündeln.

### Nächste Schritte

1. Rückmeldung und Messwerte von Niklas aus [SPIELTEST_0.17.md](SPIELTEST_0.17.md) einarbeiten.
2. Härte je Karte: `mods` in `level.ts`. Häufigkeiten: `FOLK`, `CLASH` (`folk.ts`), `GHOST` (`spirits.ts`). Prypjat: `gameplay/dose.ts` und `21-pripyat/mission.ts`.
3. Sprachpakete erst nach eigener Freigabe.
4. Nach jeder Kartenänderung: `tools/room-check.ts`, `tools/annex-check.ts <städte>`, `tools/home-check.ts <städte>`, `tools/cull-check.mjs`.

---

## Stand 0.16.0 „Du bist nicht allein“

Aufträge wortgetreu in `docs/auftraege/`, jede Anforderung mit Nachweis in [AUFGABEN_0.16.md](AUFGABEN_0.16.md).

| | |
| --- | --- |
| Zweig | `claude/modest-wozniak-1sgyq0` (kein Force-Push, kein Merge nach `main`, Pages bleibt aus) |
| Abgeschlossen | alle drei Aufträge, Berichte, private Vorschau |
| Geprüft | 954 Unit-Tests, 40 Browser-Tests, 834 Sichtproben, 540 Simulationsläufe |
| Vorschau | Fassung 0.16.0 vom 28. Dezember 2026, 488 Dateien mit dem getesteten Build abgeglichen |
| Stimmen | 147 Zeilen vorbereitet, 4.759 Zeichen, **nichts gesendet**, siehe [RESTSTIMMEN.md](RESTSTIMMEN.md) |
| Messwerte | [messungen/BERICHT_0.16.0.md](messungen/BERICHT_0.16.0.md) |

### Offen

- Messung und Urteil von Niklas auf dem Mac: [SPIELTEST_0.16.md](SPIELTEST_0.16.md)
- Bekannte Grenzen stehen in [PRODUCTION_STATUS.md](PRODUCTION_STATUS.md)

### Nächste Schritte

1. Rückmeldung einarbeiten. Härte: `PRESSURE` und `BEAM.breath` (`src/gameplay/pursuit.ts`), `DIFF` (`difficulty.ts`). Häufigkeit: `FOLK`, `CLASH` (`folk.ts`), `GHOST` (`spirits.ts`), `LIFE16` (`everyday.ts`).
2. Reststimmen erst nach eigener Freigabe.
3. Nach jeder Kartenänderung laufen lassen: `tools/room-check.ts`, `tools/annex-check.ts`, `tools/home-check.ts`, `tools/cull-check.mjs`.

---

## Stand 0.14.1

Auftrag: [auftraege/AUFTRAG_0.14.1.txt](auftraege/AUFTRAG_0.14.1.txt), verbindlich und vollständig dort nachzulesen. Ausgangspunkt 0.14.0, Commit `bcb5ec2`.

| | |
| --- | --- |
| Zweig | `claude/modest-wozniak-1sgyq0` (kein Force-Push, kein Merge nach `main`, Pages bleibt aus) |
| Stimmen | alle 176 Zeilen aufgenommen. **Keine neuen Kosten ohne neue Freigabe.** Reststimmen nur als Liste (`tools/voice/reststimmen.json`) |
| Messwerte | [messungen/BERICHT_0.14.1.md](messungen/BERICHT_0.14.1.md) |

## Pakete

- [x] Auftrag gesichert, Engpässe gemessen
- [x] Geometriefehler der vier Bilder, systematisch auf allen 15 Karten
- [x] Zeichenlast, Schatten, Figuren, Raster, Spiegel, Wegsuche, anpassbare Auflösung
- [x] Miliz: Blendung, Wiedererkennen, Spur, Abfangen, Türen, Treppen
- [x] Überstiege: Miliz 0,60 s, Mischa getrennt
- [x] Tests der sieben Situationen, Balance, Bericht

## Stand

- Bestanden: 745 Unit-Tests, 40 Browser-Tests, Lint, Typen, Asset-Prüfung, 270 Simulationsläufe ohne Hänger.
- Private Vorschau: Version 0.14.1, 487 Dateien mit dem getesteten Build abgeglichen (27. Dezember 2026).
- Offen: Messung auf dem Mac, Reststimmen.

## Nächster Schritt

1. **Niklas misst auf dem Mac:** dieselben vier Stellen wie in seinen Bildern, FPS-Anzeige an, PS1-Filter an. Die Anzeige nennt jetzt auch die gerechneten Zeilen (`540p`).
2. Danach entscheiden, ob weiter an der Zeichenlast gearbeitet wird. Größte verbliebene Posten: Stadt außen (rund 100 Aufrufe je Bild) und Sotschi.
3. Nach seinem Urteil die Härte nachstellen: Leningrad, Wladiwostok und Tbilissi schafft der Testspieler auf „Standard“ am seltensten. Stellschrauben: `DIFF` in `difficulty.ts` (`search`, `cut`), `KNOWN`, `HOT`, `ROOM_STUN` in `militia.ts`.
4. Reststimmen erst nach neuer Freigabe: 36 Zeilen, 1.637 Zeichen.

## Wo was liegt (0.14.1)

| Thema | Dateien |
| --- | --- |
| Ausblenden hinter Wänden | `src/render/visibility.ts`, Öffnungen `WorldBuilder.portal()`; Prüfung `node tools/cull-check.mjs <url> <städte>` |
| Schattenkörper, Kacheln, Verschmelzen | `LevelView.buildCasters()`, `fuse()`, `instances()`, `LAYER` in `src/render/levelview.ts` |
| Detailstufen der Figuren | `src/render/lod.ts`, `Character.detail()` |
| Raster und Auflösung | `Pipeline.fit()`, `src/render/adapt.ts`, Einstellung `adaptive` |
| Wegsuche in Häppchen | `NavGrid.slow()`, `Friend.seek()` |
| Miliz | Abschnitt „Verfolgung seit 0.14.1“ in [ARCHITECTURE.md](ARCHITECTURE.md) |
| Tests | `tests/unit/v141.test.ts`, `sight.test.ts`, `ambush.test.ts` |

**Hängt der Browser beim Laden mit voll ausgelastetem „Compositor“?** Das liegt an der abgespeckten Testversion von Chromium in dieser Cloud, nicht am Spiel. Mit dem vollständigen Chromium (`/opt/pw-browsers/chromium`, Schalter `--headless=new`) läuft alles; die Werkzeuge nehmen dafür `CHROME=/opt/pw-browsers/chromium`.

## Wo was liegt (0.14)

| Thema | Dateien |
| --- | --- |
| Tbilissi | `src/levels/12-tbilisi/` (Schritte `P`, `setup(seed)`, `upgrade()` fuer Staende aus 0.13) |
| Alltagsmotive | `src/world/kit-life.ts`, gesetzt mit `tools/life-spec.ts` + `npx tsx tools/life-place.ts <stadt>` nach `src/levels/<stadt>/life.ts` |
| Neue Viertel der Hauptstädte | `src/levels/<stadt>/quarter.ts`, Bausteine `src/world/kit-annex.ts` |
| Bündelung kleiner Bauteile | `WorldBuilder.pack()` in `src/world/builder.ts` |
| Fernkulisse | `src/world/kit-far.ts` (Material `far`, je Viertel ein Zeichenaufruf) |
| Lampe | `src/gameplay/flashlight.ts` (15 / 7,5), Zweierfolge `Militia.blind`, `shield()` |
| Überstiege | `src/gameplay/vault.ts`, `WorldBuilder.vault()`, `NavGrid.bridge()`, offene Fenster über `Gap.sill` |
| Schränke, Zeugen | `src/gameplay/hide.ts`, `Militia.onLocker/toLocker/loseTrail` |
| Griff | `src/gameplay/grip.ts`; Fehlerstufen `Bureau.fault()`, Wirkung `ERR` in `militia.ts` |
| Geist | `GAZE` in `phantom.ts`, Umdrehplan `src/gameplay/turnplan.ts` |
| Mischa | Aufträge `friend.ts`/`orders.ts`, Schicksal `src/gameplay/fate.ts` |
| Zwischenstand | `src/gameplay/more.ts` (`Checkpoint.more`) |
| Tests | `tests/unit/v14.test.ts`, Tbilissi in `tests/unit/extra.test.ts` |

## Befunde aus A

- **Begegnungen:** `Bureau.chain` zählt die Kette. Sie reißt am ersten Glied: Geeignet war je Lauf in Sotschi 0, in Tbilissi 0,25 Passanten. Bedingungen in `approachTalk`: neugierig, 13 m, direkte Sicht, Spieler im Freien und nicht rennend, keine Miliz im Umkreis von 11 m, höchstens drei Gespräche je Nacht. Die Auswertung zählt richtig.
- **Zusatznächte:** kürzester Weg 194 bis 401 m, Testspieler 84 bis 232 s.
- **Raum:** Das Pausenbild zeigt die Werkstatt in Tbilissi (`level.ts`, Halle `S`). Das Regal ist 2,14 m hoch.
- **Sprachdateien:** 176 IDs, alle laden und dekodieren mit richtiger Länge, 173 buchstabengetreu erkannt. `SWE_03` ist sehr schnell gesprochen (1,33 s).

## Werkzeuge

| Befehl | Zweck |
| --- | --- |
| `npx tsx tools/messung.ts 12 8 normal` | Weg, Zeiten, Begegnungskette, Fläche; mit `STIL=schleichen` oder `STIL=rennen` andere Gangart |
| `node tools/motif-sheet.mjs <ordner> [motiv]` | Motive aus `kit-life.ts` im Spielbild |
| `node tools/evidence-100.mjs <ordner> <vorsilbe> <szene>` | Bilder; `GAME_URL` wählt den Build |
| `npx tsx tools/extra-check.ts 12` | Erreichbarkeit einer Zusatznacht |
| `npx tsx tools/annex-check.ts 3` | neue Nebenorte und Überstiege erreichbar |
| `npx tsx tools/gap-check.ts 3` | Spalten und Kanten, an denen Figuren hängen könnten |
| `node tools/bild-messung.mjs aus.json http://localhost:4173/ 3 12` | Zeichenaufrufe, Dreiecke, Ladezeit, Gegenstände |

## Regeln

- Alles Bestehende bleibt: Städte, Spielstände, Mischa, Miliz, Geist, Ausrüstung, PS1-Filter, 176 Aufnahmen.
- Browser-Tests auf GitHub laufen ohne Grafikkarte. Keine Schleifen aus Statusabfragen.
