# Wohnungen (seit 0.16)

Hinter den Wohnungstüren der 32 begehbaren Treppenhäuser liegen 122 vollständig eingerichtete Wohnungen (Stand 0.17, alle 19 Karten). Sie hängen ohne Ladebildschirm am Treppenhaus: Tür öffnen, eintreten, durch die Zimmer gehen, wieder hinaus.

## Übersicht je Karte

| Stadt | Wohnhäuser | Wohngeschosse | Wohnungen | Typen | Grundrisse | Durchsuchbar | Schränke | Geheimnisse | Offene Fenster | Hoftreppen | Laubengänge | Geheimgänge | Fluchtwege zusammen |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Workuta | 2 | 4 | 8 | 8 | 7 | 122 | 16 | 5 | 4 | 2 | 2 | 1 | 9 |
| Leningrad | 1 | 2 | 2 | 2 | 2 | 25 | 4 | 3 | 1 | 0 | 0 | 0 | 1 |
| Norilsk | 2 | 4 | 8 | 8 | 7 | 125 | 16 | 5 | 4 | 2 | 2 | 1 | 9 |
| Wladiwostok | 2 | 4 | 8 | 8 | 6 | 102 | 14 | 5 | 4 | 2 | 2 | 1 | 9 |
| Wolgograd | 1 | 2 | 4 | 4 | 4 | 61 | 8 | 5 | 2 | 1 | 1 | 1 | 5 |
| Jekaterinburg | 1 | 2 | 4 | 4 | 4 | 60 | 8 | 5 | 2 | 1 | 1 | 0 | 4 |
| Murmansk | 1 | 2 | 4 | 4 | 4 | 58 | 8 | 5 | 2 | 1 | 1 | 1 | 5 |
| Omsk | 1 | 2 | 4 | 4 | 4 | 63 | 8 | 5 | 1 | 1 | 1 | 1 | 4 |
| Nowosibirsk | 2 | 4 | 8 | 8 | 7 | 123 | 16 | 5 | 4 | 2 | 2 | 1 | 9 |
| Moskau | 1 | 2 | 4 | 4 | 4 | 66 | 8 | 5 | 2 | 0 | 0 | 2 | 4 |
| Kasan | 2 | 4 | 8 | 8 | 7 | 115 | 16 | 5 | 4 | 1 | 1 | 2 | 8 |
| Sotschi | 1 | 2 | 4 | 4 | 3 | 44 | 8 | 5 | 2 | 0 | 0 | 1 | 3 |
| Tbilissi | 3 | 6 | 12 | 8 | 6 | 124 | 20 | 5 | 4 | 0 | 0 | 3 | 7 |
| Kiew | 2 | 4 | 4 | 4 | 3 | 50 | 8 | 5 | 2 | 0 | 0 | 0 | 2 |
| Odessa | 1 | 2 | 4 | 4 | 4 | 52 | 8 | 5 | 2 | 0 | 0 | 1 | 3 |
| Taschkent | 2 | 4 | 8 | 8 | 6 | 101 | 16 | 5 | 4 | 0 | 2 | 1 | 7 |
| Prag | 3 | 6 | 12 | 8 | 6 | 123 | 20 | 5 | 3 | 0 | 0 | 3 | 6 |
| Tschernobyl | 1 | 2 | 4 | 4 | 4 | 59 | 8 | 5 | 1 | 1 | 1 | 1 | 4 |
| Grosny | 3 | 6 | 12 | 8 | 8 | 141 | 22 | 5 | 3 | 0 | 0 | 3 | 6 |

Die Tabelle entsteht aus dem gebauten Spiel: `npx tsx tools/home-check.ts 1,2,3 --tabelle`. Dasselbe Werkzeug geht jede Wohnung mit Körperbreite ab und meldet jeden Raum, jedes Möbel, jeden Schrank und jeden Fluchtweg, den man nicht erreicht. Der Test `tests/unit/homes.test.ts` verlangt für alle 15 Karten null Meldungen.

**Seit 0.17:** Verschlossene Wohnungen gehen von innen ohne Schlüssel auf: Riegel aufdrehen.

„Geheimnisse“ zählt die festen Verstecke der Karte und zwei lose Dokumente, die jede Nacht woanders liegen. In Sotschi und Kiew gab es bis 0.14.1 kein begehbares Wohnhaus; dort sind drei Häuser mit gemalter Tür nun echte.

## Aufbau

- **Aussparung statt Kulisse:** `block()` in `src/world/kit-building.ts` baut den Hauskörper neben und hinter dem Treppenhaus in den beiden begehbaren Geschossen nicht mehr massiv. `src/world/homes.ts` füllt diese Räume mit Mauern, Böden, Decken und Möbeln.
- **Grundrisse:** zwölf in `src/world/home-plans.ts`, dazu Varianten nach Hausbreite und -tiefe. Links und rechts des Treppenhauses gelten eigene Pläne.
- **Einrichtung:** 89 Gegenstände in `src/world/kit-home.ts`, sechs Tapeten, vier Teppiche, Wachstuch, Steppdecke, Tüll und Parkett als kleine gezeichnete Muster in `src/render/patterns.ts`. Ein Möbel wird nur gestellt, wenn danach noch jede Tür und jedes durchsuchbare Möbel erreichbar ist.
- **Geschichten:** 23 in `src/world/home-stories.ts`, zwei bis drei je Wohnungstyp. Im selben Haus kommt kein Typ doppelt vor.
- **Sichtbarkeit:** Jede Wohnung ist ein eigener Raum. `src/render/visibility.ts` verfolgt Öffnungen jetzt über mehrere Räume (Treppenhaus, Wohnung, Balkon, Hof). Hinter einer geschlossenen Tür wird nichts gezeichnet. Bewohner gibt es erst, wenn man in der Nähe ist.
- **Bestand:** Die Wohnungen entstehen nach allem anderen. Türen, Schränke und Plakate der bisherigen Karten behalten Ort und Nummer.

## Durchsuchen

E drücken, ein bis drei Sekunden warten. Bewegen oder ein zweiter Druck bricht ab. Schubladen und Türen bleiben offen, Durchsuchtes bleibt durchsucht, auch nach dem Laden. Wer beim Wühlen gehört oder gesehen wird, bekommt Ärger. Alle Zeiten, Reichweiten und Anteile stehen zentral in `HOMES` (`src/gameplay/homes.ts`).

| Stufe | Funde |
| --- | --- |
| Gewöhnlich | Batterie +25 %, Proviant, Zettel der Bewohner |
| Selten | Militärbatterie +50 %, Reservebatterie, Hausschlüssel, gefälschter Ausweis (zwei Kontrollen), Beruhigungsmittel, Polizeifunkgerät (20 s) |
| Sehr selten | Sportschuhe +10 %, Dienstmantel (Verdacht −40 %), Spezialkondensator (eine freie Blendung), Schutzweste, Einsatzakte (60 s Karte) |

Jede Wohnung enthält mindestens einen brauchbaren Fund. Sehr Seltenes liegt je Nacht höchstens dreimal in der Stadt und nie doppelt. Ein zweites Paar Schuhe wird zur Militärbatterie.

## Bewohner

Acht Arten, je Nacht ausgelost. Sie sitzen in ihrer Stube, bemerken den Fremden und fragen. Die Plätze der Antworten wechseln. Je nach Wesen und Verdacht lassen sie ihn gehen, verstecken ihn, schenken eine Batterie, kochen Tee, zeigen den Geheimgang, verlangen, dass er verschwindet, oder rufen die Miliz. Der Informant bleibt immer höflich und telefoniert, sobald man ihn nicht mehr sieht. Fragt ein Milizionär nach, decken oder verraten sie das Versteck.

## Fluchtwege

- **Offenes Fenster** im Hochparterre über einen Kellerhals (0,6 m hoch, keine Sprünge aus größerer Höhe)
- **Laubengang** im ersten Stock zur Nachbarwohnung, meist mit **Stahltreppe** in den Hof
- **Geheimgang** hinter einem Bücherregal zwischen zwei Wohnungen. Bis ihn jemand öffnet, kennt ihn auch die Miliz nicht.
- **Verschlossene Wohnungen:** höchstens eine je Haus, immer auch über einen anderen Weg erreichbar

## Geheimnisse

Die „Akte NEUN“ hat 15 Blätter, eines je Stadt, dazu zehn lose Blätter und 23 Zettel. Gefundenes liegt dauerhaft im Archiv des Hauptmenüs; die Kapitelauswertung nennt gefunden und vorhanden. Vier Schatullen haben ein Zahlenrätsel. Keine Mission braucht einen dieser Funde.

## Spieltest-Szenen

Unter „Kapitel auswählen“: `babuschka`, `verlassen`, `milizwohnung`, `kgbwohnung`, `wohnjagd`, `laubengang`, `geheimfach`.

## Grenzen

- Durch gewöhnliche Fenster sieht man nicht hinaus; sie zeigen wie bisher ein Nachtbild. Durch offene Fenster und Balkontüren sieht man wirklich.
- Begehbar sind Hochparterre und erster Stock, weil die Treppenhäuser dort enden.
- Die Sätze der Bewohner sind Untertitel ohne Aufnahme. Text und Regie stehen für eine spätere Freigabe in `tools/voice/reststimmen.json`.
