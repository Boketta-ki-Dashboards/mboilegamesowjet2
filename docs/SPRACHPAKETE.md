# Sprachpakete vor der Freigabe

Erzeugt mit `npx tsx tools/voice/pakete.mts`. **Nichts davon ist gesendet, nichts davon hat etwas gekostet.** Jedes Paket braucht eine eigene Freigabe.

Das eingestellte Modell `eleven_multilingual_v2` rechnet einen Credit je Zeichen. Aufschläge einzelner Stimmen prüft der Exporter unmittelbar vor dem Versand und bricht dann ab.

| Paket | Inhalt | Zeilen | schon vorhanden | zu sprechen | Zeichen = geschätzte Credits |
| --- | --- | --- | --- | --- | --- |
| `rest` | Reststimmen bis 0.16 | 146 | 0 | 146 | 4.672 |
| `ru17` | Neue russische Zeilen seit 0.17 | 206 | 0 | 206 | 5.873 |
| `karten17` | Jekaterinburg, Omsk, Kasan und Prypjat | 24 | 0 | 24 | 1.268 |
| `cs17` | Tschechische Zeilen fuer Prag | 291 | 0 | 291 | 7.150 |
| **zusammen** | | | | **667** | **18.963** |

## `rest`: Reststimmen bis 0.16

| Rolle | Stimme | Zeilen | Zeichen |
| --- | --- | --- | --- |
| frau | vorhanden | 41 | 1.249 |
| pendler | vorhanden | 30 | 874 |
| informant | vorhanden | 24 | 684 |
| miliz | vorhanden | 21 | 299 |
| ansager | offen, braucht erst ein Casting | 12 | 1.219 |
| mischa | vorhanden | 6 | 96 |
| informantin | vorhanden | 6 | 142 |
| zeuge | vorhanden | 5 | 78 |
| kgb | vorhanden | 1 | 31 |

Trockenlauf: `node tools/voice/export.mjs --paket rest`

## `ru17`: Neue russische Zeilen seit 0.17

| Rolle | Stimme | Zeilen | Zeichen |
| --- | --- | --- | --- |
| frau | vorhanden | 86 | 2.302 |
| pendler | vorhanden | 84 | 2.206 |
| informant | vorhanden | 15 | 499 |
| informantin | vorhanden | 15 | 609 |
| zeuge | vorhanden | 6 | 257 |

Trockenlauf: `node tools/voice/export.mjs --paket ru17`

## `karten17`: Jekaterinburg, Omsk, Kasan und Prypjat

| Rolle | Stimme | Zeilen | Zeichen |
| --- | --- | --- | --- |
| pendler | vorhanden | 8 | 423 |
| frau | vorhanden | 6 | 272 |
| miliz | vorhanden | 5 | 233 |
| mischa | vorhanden | 5 | 340 |

Trockenlauf: `node tools/voice/export.mjs --paket karten17`

## `cs17`: Tschechische Zeilen fuer Prag

| Rolle | Stimme | Zeilen | Zeichen |
| --- | --- | --- | --- |
| cs_pendler | offen, braucht erst ein Casting | 92 | 2.324 |
| cs_frau | offen, braucht erst ein Casting | 90 | 2.235 |
| cs_kgb | offen, braucht erst ein Casting | 36 | 835 |
| cs_informant | offen, braucht erst ein Casting | 28 | 791 |
| cs_miliz | offen, braucht erst ein Casting | 25 | 395 |
| cs_zeuge | offen, braucht erst ein Casting | 10 | 270 |
| cs_informantin | offen, braucht erst ein Casting | 10 | 300 |

Trockenlauf: `node tools/voice/export.mjs --paket cs17`

## So geht es nach einer Freigabe weiter

1. Paket nennen, zum Beispiel „ru17 freigeben“, mit Obergrenze in Zeichen.
2. Der Exporter prüft Modell, Stimmen und Preis und sendet nur dieses Paket.
3. Die Dateien landen neben den 176 vorhandenen Aufnahmen. Keine davon wird überschrieben.
4. Das Spiel benutzt jede Aufnahme von selbst, sobald sie in `voice.json` steht. Bis dahin laufen die Untertitel allein.

Für `cs17` fehlen noch Stimmen: Die acht ausgewählten sprechen Russisch als Muttersprache. Ein tschechisches Casting kostet keine Credits, solange nur die Hörbeispiele des Dienstes angehört werden.
