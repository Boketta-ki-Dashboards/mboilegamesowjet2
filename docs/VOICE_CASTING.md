# Stimmenbesetzung (0.13.1)

**Gelesen und gemessen, nicht angehört.** Claude kann keinen Ton hören. Die Auswahl beruht auf den veröffentlichten Beschreibungen, dem erkannten Wortlaut der Hörbeispiele und Messwerten. Ob eine Stimme gefällt und schauspielerisch trägt, entscheidet erst die Hörprobe.

## Suche

| Schritt | Stimmen |
| --- | --- |
| Eigene Bibliothek | 27, keine davon für Russisch verifiziert |
| Voice Library, Treffer für Russisch | 7059 |
| davon russische Muttersprachler | 497 |
| nach Ausschluss geeignet | 412 |
| Beschreibungen gelesen, Hörbeispiele gemessen | 412 |
| engere Wahl, Wortlaut erkannt und gelesen | 106 |

Ausgeschlossen: Aufpreis, kein verifiziertes Russisch für `eleven_multilingual_v2`, berühmte Namen und Stimmen mit laufender Inhaltsprüfung durch den Anbieter.

## Besetzung

| Rolle | Stimme | Kennung | Note | Tonhöhe | Tonqualität |
| --- | --- | --- | --- | --- | --- |
| Mischa | Dima Cernousov - Calm Mentor | `NZF355FjIDPNa1NAVbvS` | 91,1 | 132 Hz | 3,09 |
| Pendler | Max- Alive and Emotional | `Uv3rf12Omd9Asyv54Bqw` | 94 | 119 Hz | 3,4 |
| Ältere Frau | Babushka Valya - Grandma Storyteller | `ZgfahluxUmUzBjjL81NN` | 94,6 | 216 Hz | 3,35 |
| Zeuge | Evelon - Intimidating and Energetic | `mOTbMAOniC3yoEvgo4bi` | 82,7 | 162 Hz | 3,14 |
| Milizionär | Nester Surovy - Gravely yet Refined | `pM78bgjPVk0JXtaEnFoj` | 94,3 | 120 Hz | 3,31 |
| KGB-Ermittler | Alexei - Gravelly, Measured | `AcvYIdxAokX5Ipfbi2t0` | 95,8 | 93 Hz | 3,26 |
| Informant | Maxim - Conversational & Natural | `6YjFofyVXU1ASguf2hTJ` | 96,6 | 103 Hz | 3,43 |
| Informantin | Marina - Warm, Expressive | `CsT9glYAgw8L02hu9od2` | 90,9 | 202 Hz | 2,99 |

Warum:

- **Mischa:** Warm, reif und ruhig, im Gesprächston statt im Sprecherton. Mit 132 Hz nicht zu tief, dadurch klar vom KGB getrennt.
- **Pendler:** Erzählt im Beispiel stockend, wie er bei einer Lesung nur murmelnd dastand. Lebendig und unsicher, kein Werbeton.
- **Ältere Frau:** Laut Beschreibung eine echte russische Großmutter, nicht gespielt. Im Beispiel bietet sie Piroggen und Tee an.
- **Zeuge:** Energisch und hoch (162 Hz), erzählt lebhaft aus dem Alltag. Drei höher bewertete Stimmen ähnelten Mischa oder dem Pendler zu stark (0,46 bis 0,48).
- **Milizionär:** Tief und bestimmt, vom Anbieter mit der Ruhe eines erfahrenen Kommandeurs beschrieben. Kein Monsterklang.
- **KGB-Ermittler:** Gealtert, trocken, leicht rau und bedächtig, 93 Hz. Wirkt durch Zurückhaltung, nicht durch Lautstärke. Mit 0,9 bewusst langsam eingestellt.
- **Informant:** Lädt im Beispiel vertraulich zum Kaffee ein, um etwas zu erzählen. Völlig gewöhnlich, nichts verrät die Rolle.
- **Informantin:** Warm, lebhafte Betonung, unpoliert wie eine Nachbarin. Tonqualität des Beispiels nur mittel (2,99), deshalb bei der Hörprobe besonders darauf achten.

Alle acht kosten den normalen Satz (Faktor 1). Keine wurde bisher in deine Bibliothek aufgenommen, denn laut Anbieter geht es auch ohne. Lehnt der Dienst eine ab, nimmt `casting.mjs --hinzufuegen` sie auf, ohne etwas zu löschen oder zu ersetzen.

## Ersatz

Gefällt eine Stimme nicht, rückt die nächste nach.

| Rolle | Kandidaten | 1. Ersatz | 2. Ersatz | 3. Ersatz |
| --- | --- | --- | --- | --- |
| Mischa | 17 | Srilanser - Confident, Natural (88,2) | Artemiy - Warm & Expressive (83,3) | Mikhail - Confident and Emotional (82,9) |
| Pendler | 15 | Vladislav - Engaging and Clear (86,7) | Kyrylo - Clear and Natural (76,9) | Brus - A New Era (73,8) |
| Ältere Frau | 12 | Svetlana - Children's Storyteller (77,5) | Larisa - Soft and Mellow (77,3) | Lea Wander (73,6) |
| Zeuge | 16 | Igor Goff - Energetic and Clear (94,1) | Egor Gadzhiyev - Clear and Commanding (86,7) | Miron - Charismatic Storyteller (86) |
| Milizionär | 14 | Egor Gadzhiyev - Clear and Commanding (93,7) | Vladimir - Low & Deep (86,9) | Aram - Coach, Deep & Grounded (84,7) |
| KGB-Ermittler | 14 | Mikhail - Calm & Low (86,9) | Ivan Nazarov (85,2) | John - Calm gentleman (83,4) |
| Informant | 15 | Pavel - Calm & Friendly (93,3) | Egor T - Natural, Soothing & Relatable (83,6) | Arcadays - Warm, Light and Natural (79,8) |
| Informantin | 15 | Elena Gromova — Podcasts & Conversation (88,3) | Viktoriya Voloshina - Curious Educator (86,4) | Nataliya Mikhaleva - Clear, Relaxed (79,6) |

Kennungen und Werte aller Ersatzstimmen: `tools/voice/casting.json`.

## So entsteht die Note

| Anteil | Punkte | Grundlage |
| --- | --- | --- |
| Profil | 40 | Beschreibung und Wortlaut gelesen. Werbe-, Kurzvideo- und Podcaststimmen sind abgewertet |
| Klang | 35 | gemessen: Tonhöhe, Sprachmelodie, Tempo, Rauheit gegen das Ziel der Rolle |
| Tonqualität | 15 | geschätzt mit DNSMOS (Skala 1 bis 5), Nebengeräusche, Übersteuerung |
| Verständlichkeit | 10 | wie sicher eine Spracherkennung das Russische versteht |

Sehr kurze Hörbeispiele geben Abzug. Danach werden alle acht Rollen gemeinsam besetzt: verschiedene Stimmen, möglichst wenig Ähnlichkeit, besonders zwischen Miliz und KGB. Zwei beliebige Männerstimmen der Liste ähneln sich im Mittel zu 0,24, fünf von hundert Paaren über 0,43. Miliz und KGB liegen bei 0,38.

**Was die Messung nicht kann:** Alter, Schauspiel und Stimmung beurteilen. Die Hörbeispiele dauern nur 3 bis 10 Sekunden.

## Sprechweise

| Rolle | Stability | Similarity | Style | Speed |
| --- | --- | --- | --- | --- |
| Mischa | 0,5 | 0,8 | 0,2 | 0,96 |
| Pendler | 0,4 | 0,75 | 0,35 | 1,05 |
| Ältere Frau | 0,5 | 0,8 | 0,2 | 0,94 |
| Zeuge | 0,36 | 0,75 | 0,45 | 1,05 |
| Milizionär | 0,46 | 0,8 | 0,35 | 0,98 |
| KGB-Ermittler | 0,68 | 0,85 | 0,1 | 0,9 |
| Informant | 0,5 | 0,8 | 0,2 | 1,0 |
| Informantin | 0,45 | 0,8 | 0,3 | 1,0 |

Speaker Boost ist überall an. Rufe, scharfe, leise, bedrohliche Sätze und Funksprüche weichen davon leicht ab, siehe `ton` in `tools/voice/regie.json`. Kein Satz ist schneller als 1,1.

## Wiederholen

```bash
node tools/voice/casting.mjs --proxy --suchen
```

```bash
python3 tools/voice/analyse.py && python3 tools/voice/analyse.py --text
```

```bash
node tools/voice/casting.mjs --rang --schreiben
```

Suche und Messung kosten nichts.
