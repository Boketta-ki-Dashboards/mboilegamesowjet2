# Zusatznacht 07 · Tschernobyl — Die Zone des Schweigens

Припять · «Зона молчания» · 11. X. 1986 · 23:12 · feste Kennung 21

**Achtung, verrät die Lösung.**

## Steckbrief

| Merkmal | Inhalt |
| --- | --- |
| Silhouette | Riesenrad, zwei Hochhäuser mit sechzehn Stockwerken, Schlot am Horizont |
| Farben | Graugrün, Betongrau, das Gelb der Gondeln |
| Aufbau | Allee von der Einfahrt zum Platz, dahinter Kulturpalast und Park. Schule und Kindergarten im Westen, Fernmeldeamt und Umspannwerk im Osten, Bahnhof Janow im Südosten |
| Besonderheit | Strahlung in vier Stufen, ein Messgerät, kein Passant |
| Verstecke | 42 Schränke, 13 Überstiege |
| Ausgänge | A letzter Räumungsbus im Südwesten · B Güterzug in Janow |

## Die letzte Aufzeichnung: elf Stationen

1. Wachbuch am Kontrollpunkt
2. Messgerät aus dem Messwagen
3. Wohnungsliste in Haus 13
4. Tonband in der richtigen Wohnung
5. und 6. Tafel der neunten Klasse und Zugangskarte im Kulturpalast, **in beliebiger Reihenfolge**
7. Strom: **Umspannwerk oder Dieselaggregat**
8. Empfänger im Park, dem Rauschen nach
9. Frequenz im Fernmeldeamt
10. Quelle der Sendung, danach erscheint Mischa
11. Ausweg rufen: **Dispatcher oder Weiche**

Der Testspieler kennt jeden Ort und braucht ohne Gegner gut sechs Minuten. Ein Mensch beim ersten Mal wird deutlich länger brauchen; gemessen ist das nicht.

## Regeln

- **Strahlung** (`gameplay/dose.ts`): Stufe I erholt, II bis IV belasten. Folge sind weniger Ausdauer und ein trübes Bild, nie der Tod. Kein Ziel liegt in Stufe IV, und zu jedem führt ein Weg daran vorbei. Duschen senkt den Wert, ein Regenumhang bremst Staub. **Eine Maske schützt im Spiel ausdrücklich nicht vor Strahlung.** Das Ganze ist eine Spielregel, keine Darstellung echter Messwerte.
- **Der Unbekannte:** Schutzanzug, Gasmaske, kleine Lampe. Er erscheint erst nach der Wohnung, geht jedem eingeschalteten Gerät im Umkreis von 58 Metern nach, ist mal träge, mal kurz schnell. Die Lampe hält ihn kürzer auf als die Miliz. Er spricht nie und erscheint nie aus dem Nichts.
- **Bewohner:** höchstens drei je Nacht, meist sitzend. Wer weggeht und wiederkommt, findet manche nicht mehr. Ein alter Mann bittet um ein Foto aus der Schule und schenkt dafür den Riesenrad-Anhänger.

## Geschichte und Fiktion

- **Belegt:** Die Räumung begann am 27. April 1986 gegen 14 Uhr mit rund 1.200 Bussen. Das Riesenrad ist 26 Meter hoch, der Park sollte am 1. Mai öffnen ([Wikipedia](https://wikipedia.com/wiki/Pripyat_amusement_park), [Moscow Times](https://www.themoscowtimes.com/2011/04/21/the-day-a-soviet-paradise-stood-still-a6499), [Atlas Obscura](https://atlasobscura.com/places/pripyat-amusement-park)).
- **Umgang:** Keine Opfer als Monster, keine echten Namen, kein Unfall im Bild. Die Häuser stehen im Spiel fast unversehrt, weil die Stadt erst seit sechs Monaten leer ist.
- **Erfunden:** alle Personen, Papiere, die Sendung, der Gegner, das Verhalten der Strahlung, Lage und Abstände der Gebäude.

Prüfung: `npx tsx tools/level-map.ts 21 karte.png`, `tests/unit/supplement.test.ts`
