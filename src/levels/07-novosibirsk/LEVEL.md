# 07 · Nowosibirsk — Die stille Magistrale

Новосибирск · „Тихая магистраль“ · 1. V. 1977 · 23:12

## Steckbrief

| Merkmal | Inhalt |
| --- | --- |
| Silhouette | Kuppelbau mit Säulen, drei Denkmäler, breite Magistrale |
| Farben | Tiefes Nachtblau, weißer Schnee, Neonrot |
| Wetter | klare Frostnacht |
| Aufbau | Eine 24 m breite Magistrale teilt die Karte. Man quert sie offen oder durch die enge Unterführung. |
| Besonderheit | Die Menge. Geh mit den Pendlern, Lampe aus, nicht rennen: Dann übersieht er dich. Aber einer könnte dich verraten. |
| Innenräume | Театр оперы и балета, Подземный переход, Библиотека, Дом 7, подъезд 2, Fernbuspassage, Дом 9, подъезд 1 |
| Verstecke | 12 Schränke |
| Ausgang | Zur Fernbuspassage im Südosten! |
| Kürzester Weg über alle Plakate | 694 m |

## Plakate

| Nr. | Ort | Lage |
| --- | --- | --- |
| 1 | Foyer-Infotafel | innen |
| 2 | Platz nahe dem Denkmal | außen |
| 3 | Fassade am Wohnhof | außen |
| 4 | Wandtafel in der Unterführung | innen |
| 5 | Bibliotheksvorraum | innen |
| 6 | Bushaltestelle an der Magistrale | außen |
| 7 | Zweiter Wohnblock, erster Stock | innen |
| 8 | Mauer des kleinen Parks | außen |
| 9 | Nordhaltestelle am Theaterplatz | außen |

## Die Regel dieser Nacht

**Die Menge.** Geh mit den Pendlern, Lampe aus, nicht rennen: Dann übersieht er dich. Aber einer könnte dich verraten.

- **Mischas Rat:** „Wenn die Busse wechseln, geh mit. Allein nimmst du besser die Unterführung.“
- **Zwei Wege hinaus:** А „Mit den Pendlern über den Platz“ (136 m ab Plakat 9), Б „Durch die Unterführung“ (216 m ab Plakat 9).
- **Freier Sprint vom letzten Fund bis ins Freie:** Plakat 7: 41,8 s, Plakat 8: 12,5 s, Plakat 9: 27,8 s.
- **Varianten je Startwert:** 2, mit eigener Runde der Miliz und eigenen Zeugen.
- **Schlussbild (5,8 s):** Er zeigt auf den offenen Einstieg. Lichter ziehen am Fenster vorbei.

Einstellungen: `night.ts`. Prüfung: `npx tsx tools/night-check.ts 7`.

## Geschichte und Fiktion

**Belegt:**

- Das Opern- und Balletttheater wurde am 12. Mai 1945 eröffnet.
- Die Metro öffnete erst im Januar 1986. Im Spiel kommt deshalb keine vor.

**Nur stilistisch angelehnt:** Kuppeltheater am zentralen Platz, breite Hauptstraße.

**Erfunden:** Theaterinnenräume, Unterführung und Denkmalgruppe sind frei entworfen. Die geschlossene Schneedecke am 1. Mai ist künstlerische Freiheit.

Quellen (abgerufen am 23.12.2026, Suchergebnisse, keine Archivrecherche):

- <https://en.wikipedia.org/wiki/Novosibirsk_Opera_and_Ballet_Theatre>
- <https://en.wikipedia.org/wiki/Krasny_Prospekt_(Novosibirsk_Metro)>

## Messwerte des Testspielers

Der automatische Testspieler schaffte das Kapitel auf „Erkundung“ in 10 von 10, auf „Standard“ in 20 von 24 und auf „Albtraum“ in 6 von 10 Läufen (Version 0.10.0). Er ersetzt keinen menschlichen Testspieler. Die Werte dienen nur zum Vergleich der Kapitel.

Bild: `docs/evidence/l07-*.jpg` · Karte und Prüfung: `npx tsx tools/level-map.ts 7 karte.png`
