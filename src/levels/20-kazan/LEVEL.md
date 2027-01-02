# 11 · Kasan — Die letzte Nacht (geheimes Kapitel)

Казань · «Последняя ночь» · 31. XII. 1976 · 23:12 · feste Kennung 20

Öffnet sich nach allen zehn Kapiteln. Wer die Kampagne vor 0.17 ganz geschafft hatte, bekommt es mit der Umstellung des Spielstands. Davor liegt es als versiegelte Akte ohne Namen im Archiv (`ui/sealed.ts`).

## Steckbrief

| Merkmal | Inhalt |
| --- | --- |
| Silhouette | Weißer Kreml auf dem Hügel, Spasski-Turm, Sujumbike-Turm, Zirkuskuppel |
| Farben | Nachtblau, Kalkweiß, warme Laternen, Ziegelrot |
| Aufbau | Kreml im Nordwesten, zugefrorener Bulak-Kanal mit Holzhäusern im Westen, Altstadt in der Mitte, Universität im Südosten, Schwarzer See und Zirkus im Nordosten |
| Besonderheit | Fünf Kontrollstellen, zwei davon besetzt. Jede knappe Minute zieht eine um |
| Verstecke | 36 Schränke, 13 Überstiege |
| Ausgang | Kontrollposten Ost, Abfahrt im schwarzen Wolga |

## Die Regel dieser Nacht

Der Funk nennt die nächste Stelle, bevor die Schranke fällt. Die Karte zeigt besetzte und angekündigte Stellen, Passanten reden darüber. Eine Schranke sperrt wirklich, aber alles Wichtige bleibt jederzeit erreichbar. Ein Posten meldet, wer lange in seinem Blick steht, und läuft ihm nicht nach. Nach dem neunten Plakat bleibt höchstens eine Stelle stehen.

Dazu sechs Erscheinungen nur für diese Stadt, jede höchstens einmal je Nacht (`omens` in `night.ts`).

## Belohnung

Goldener Zilant, Handschuhe aus Ledermosaik, eigener Stempel, Kennzeichen „XI“ im Hauptmenü, eigene Abfahrt.

## Geschichte und Fiktion

- **Belegt:** Der Zirkus mit der Kuppel ohne Innenstützen öffnete am 9. März 1967 ([Sputnik8](https://www.sputnik8.com/ru/kazan/sights/gosudarstvennyj-cirk/info), [tonkosti.ru](https://tonkosti.ru/Казанский_цирк)). Die Mariä-Verkündigungs-Kathedrale stammt aus den Jahren 1556 bis 1562 ([azbyka.ru](https://azbyka.ru/palomnik/Благовещенский_собор_Казанского_кремля)).
- **Mit Absicht weggelassen:** die Kul-Scharif-Moschee. Nach meinem Wissen entstand der heutige Bau erst zwischen 1996 und 2005; meine Suche hat das Datum nicht bestätigt.
- **Nicht nachgewiesen:** die Nutzung der Kathedrale als Archiv. Im Spiel ist sie ein Archiv.
- **Ungeprüft:** Die tatarischen Aufschriften hat kein Muttersprachler gelesen.
- **Erfunden:** Kontrollstellen, Druckerei, Teestube, alle Personen.

Prüfung: `npx tsx tools/level-map.ts 20 karte.png`, `tests/unit/supplement.test.ts`
