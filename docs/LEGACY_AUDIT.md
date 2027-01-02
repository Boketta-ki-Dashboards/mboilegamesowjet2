# Audit des Originalspiels

Datei: `legacy/original-game.html` · 146 371 Bytes · 2 736 Zeilen
SHA-256: `1db49221f5a1fce0ee74a38b8122f23dd43d01ce1171ee5088272a46b075d128`

Die Datei ist unverändert. Die CI vergleicht bei jedem Lauf diese Prüfsumme.

## Was geprüft wurde

Das Original lief hier in einem Chromium ohne Bildschirm. Menü, Start, Laufen und Karte funktionierten ohne Skriptfehler. Aufnahmen liegen in `docs/evidence/legacy/`. Alles Übrige stammt aus dem Lesen des Quelltexts.

## Befunde

| Nr. | Befund | Folge im Original | Lösung im neuen Spiel |
| --- | --- | --- | --- |
| 1 | Die Leertaste auf dem markierten Startknopf kam im Test nicht am Intro vorbei. Vermutlich löst sie den Knopf erneut aus. Mit der Maus geht es. | Start mit Tastatur unzuverlässig | Menü und Spiel trennen die Eingabe. Der E2E-Test startet per Tastatur. |
| 2 | Plakat 4 wird zweimal erzeugt (10 Objekte statt 9). Gezählt wird nach Nummer, nicht nach eindeutiger ID. | Der Fortschritt kann von der Anzeige abweichen | Einzige Quelle ist eine Menge eindeutiger IDs (`src/gameplay/progress.ts`). |
| 3 | three.js r128 und Schriften kommen von fremden Servern. | Ohne diese Server kein Spiel | Alles liegt im eigenen Build. |
| 4 | Der Gegner hat keine Wegsuche. | Er läuft gegen Wände oder hindurch | Navigationsnetz mit A*, Türen werden geöffnet. |
| 5 | Schränke vertreiben den Gegner immer. | Verstecken ist risikolos | Zu spätes Verstecken vor seinen Augen endet tödlich. |
| 6 | Die Batterie lädt sich von selbst auf. Der Stun wirkt unter 8 m für 3,6 s, kostet 10 % und hat 5 s Sperre. | Der Stun ist fast kostenlos | Keine Selbstaufladung. 10 Prozentpunkte und 5 s Sperre bleiben. |
| 7 | Der Text nennt den Ausgang im Süden, ausgelöst wird er bei `z < -87`, also im Norden. | Widersprüchlicher Hinweis | Text, Karte und Auslöser nutzen dieselbe Position. |

## Übernommene Ideen von Niklas Boketta

- Neun Plakate in drei Dreiergruppen, Karte beim Laufen offen
- „Вальс полярной ночи“ als musikalisches Leitmotiv (aus dem Originalcode übertragen)
- Schemenhafte Gestalt, die zuerst nur beobachtet
- Zitate und Erzählton
- Taschenlampe als einzige Gegenwehr, Schränke als Versteck
- Bedienung per Touch

## Was im Repository sonst vorhanden war

`Newgame1/` und die Ordner der Vorlage enthielten keine Modelle, Texturen, Klänge oder Logos. Welche im Auftrag genannten Dateien fehlen, steht in [MISSING_ASSETS.md](MISSING_ASSETS.md).
