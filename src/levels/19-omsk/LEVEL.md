# 08 · Omsk — Der Atem Sibiriens

Омск · «Дыхание Сибири» · 8. XII. 1976 · 23:12 · feste Kennung 19

## Steckbrief

| Merkmal | Inhalt |
| --- | --- |
| Silhouette | Feuerturm über der Straßenbahnallee, große Brücke, Schlote am anderen Ufer |
| Farben | Eisblau, Laternenbernstein, rote Ziegel |
| Aufbau | Eine breite Nord-Süd-Straße. Westen: Uferpark und Irtysch-Eis. Osten: Theater, Werkstätten, Holzhäuser. |
| Besonderheit | Drei Wetterphasen |
| Innenräume | Theater, Flussbahnhof, Werkstätten, Feuerwache, Holzhaus, vier Wohnungen, Walkerei, Wetterposten |
| Verstecke | 26 Schränke, 10 Überstiege |
| Ausgang | Poststation im Nordwesten, Abfahrt im Propellerschlitten |

## Die Regel dieser Nacht

| Phase | Dauer | Miliz | Du |
| --- | --- | --- | --- |
| Ruhig | am längsten | sieht weit, liest Spuren aus der Nähe | gute Sicht |
| Wind | kürzer | hört Schritte schlechter | Schnee treibt über die Straße |
| Sturm | am kürzesten | sieht und hört fast nichts, außer du stehst unter einer Laterne | Sicht rund ein Drittel, Laternen zeigen den Weg |

Spuren liest sie nur, wenn sie wirklich daneben steht. Im Sturm sind sie nach Sekunden fort. Zahlen: `gameplay/rules.ts`, `BURAN`.

## Geschichte und Fiktion

- **Belegt:** Der Feuerturm entstand 1914 bis 1915 und ist rund 32 Meter hoch ([gw2ru](https://www.gw2ru.com/travel/3361-russia-beautiful-fire-station-watchtowers), [101hotels](https://101hotels.com/recreation/russia/omsk/points/architectural_monument/pojarnaya-kalancha)). Das Dramentheater wurde 1905 fertig ([Tripster](https://experience.tripster.ru/attractions/Omsk/)).
- **Nicht nachgewiesen:** Baujahre von Flussbahnhof und Irtysch-Brücke (im Spiel nach Erinnerung: sechziger und fünfziger Jahre).
- **Erfunden:** Straßenführung, Werkstätten, alle Personen, die Poststation mit Aerosani.

Prüfung: `npx tsx tools/level-map.ts 19 karte.png`, `tests/unit/supplement.test.ts`
