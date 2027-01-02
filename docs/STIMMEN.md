# Stimmen

## Stand

**Alle 176 Zeilen sind aufgenommen**, zusammen gut fünf Minuten Sprache. Untertitel mit Sprecher und Richtung laufen weiterhin mit.

| | |
| --- | --- |
| geschrieben und im Spiel | 176 Zeilen, 4.277 Zeichen |
| Stimmen ausgewählt | 8 von 8, siehe [VOICE_CASTING.md](VOICE_CASTING.md) (gemessen, nicht angehört) |
| Zugang zum Sprachdienst | vorhanden, als Network Secret der Cloud-Umgebung; Lesen geprüft |
| Aufnahmen erzeugt | 176 von 176 am 26. Dezember 2026, 4.277 Zeichen in zwei freigegebenen Schritten (220 und 4.057) |
| Wortlaut geprüft | mit einer Spracherkennung: 173 von 176 buchstabengetreu, bei `MISCHA_05`, `BUE_02` und `FRA_06` nur gleich klingende Endungen |
| von einem Menschen angehört | acht Hörproben sind freigegeben, die übrigen 168 noch nicht angehört |

Der **Hörraum** (Kapitel auswählen, ganz unten) zeigt zuerst die acht Hörproben, danach jede Zeile nach Rolle. Sobald eine Aufnahme da ist, lässt sie sich dort trocken oder wie im Spiel abspielen.

Noch computererzeugt sind Durchsagen, Funk, zwei kurze Milizrufe und das Flüstern des Geistes. Sie stehen mit den neuen Texten aus 0.14 in `tools/voice/reststimmen.json`: Text, Untertitel, Einsatz, Regie, vorhandene Stimme und Vorrang. `node tools/voice/rest.mjs` zählt Zeilen und Zeichen, ohne etwas zu senden. Nur für die Durchsagen fehlt noch eine Stimme.

Nur Funk und Lautsprecher klingen blechern. Mauern und der Schrank dämpfen Stimmen.

## Aufnahmen erzeugen

Der Export läuft einmal in einer geschützten Umgebung. Das fertige Spiel fragt nie einen Sprachdienst an. **Jeder Versand braucht vorher eine ausdrückliche Freigabe.**

### Zugang

Genau einer von zwei Wegen:

- **Proxy-Modus** (`--proxy`), für die Claude-Code-Cloud. Der Schlüssel liegt als Network Secret für `api.elevenlabs.io` außerhalb der Arbeitsumgebung; deren Proxy setzt ihn ein. Das Programm kennt ihn nicht.
- **Schlüssel-Modus** mit `ELEVENLABS_API_KEY` als geschütztem Secret, für GitHub.

Niemals in den Chat, ins Repository oder mit dem Vorsatz `VITE_`.

### Ablauf

Für neue oder geänderte Zeilen. Was unverändert ist, wird nicht noch einmal erzeugt.

1. Trockenlauf der acht Hörproben mit kostenloser Prüfung von Modell, Stimmen und Preis:

   ```bash
   node tools/voice/export.mjs --proben --proxy --pruefen
   ```

2. Nach der ersten Freigabe die Hörproben erzeugen. Die Grenze von 250 Zeichen ist fest eingebaut:

   ```bash
   node tools/voice/export.mjs --proben --proxy --send --max-chars 250
   ```

3. Nach der zweiten Freigabe alles, was fehlt. Die Obergrenze richtet sich nach dem Trockenlauf:

   ```bash
   node tools/voice/export.mjs --alle --proxy --send --max-chars 500
   ```

4. Wortlaut prüfen, registrieren und bauen:

   ```bash
   python3 tools/voice/analyse.py --clips
   ```

   ```bash
   npm run assets:register
   ```

### Was einen Versand verhindert

- keine Auswahl (`--proben`, `--only`, `--alle`), keine Obergrenze oder mehr Zeichen als erlaubt
- kein Zugang oder zwei zugleich
- eine Stimme fehlt, ist nicht für Russisch verifiziert oder kostet einen Aufpreis
- das Modell gibt es nicht mehr, oder es rechnet nicht mit Faktor 1
- `ffmpeg` fehlt, die Aufnahme ließe sich also nicht verarbeiten

### Nichts doppelt bezahlen

Jede Aufnahme liegt sofort roh in `.voice-cache/roh` und wird danach einzeln eingetragen. Nach einer Unterbrechung setzt derselbe Aufruf fort. Neu erzeugt wird nur, was sich in Text, Stimme, Modell oder Sprechweise geändert hat. Der Ordner `.voice-cache` gehört nicht zum Repository: **Fertige Aufnahmen deshalb sofort committen**, sonst sind sie mit der Cloud-Umgebung weg.

### Über GitHub

`.github/workflows/voice.yml` macht dasselbe auf GitHub, nur von Hand und voreingestellt als Trockenlauf. Der Schlüssel gehört dann in die geschützte Umgebung `stimmen` (Settings → Environments). GitHub zeigt den Startknopf erst, wenn die Datei auch auf `main` liegt.

### Rechte

Die Aufnahmen sind mit KI erzeugt und nicht frei: Es gelten die ElevenLabs-Bedingungen des Kontos. Vor einer Veröffentlichung ist zu prüfen, ob dessen Tarif kommerzielle Nutzung erlaubt.

### Zum gezielten Anhören

- `SWE_03` (Zeuge, Swerdlowsk) ist sehr schnell gesprochen.
- Leicht schwächere Tonqualität in der Messung: `WOR_01`, `BUE_09`, `MISCHA_05`, `KGB_11`, `WOL_03`.

Eine einzelne Zeile neu aufzunehmen kostet nur ihre eigenen Zeichen: Sprechweise in `regie.json` ändern, dann `--only`.

### Noch nicht geprüft

- **Unterbrechung beim echten Dienst.** Beide Versände liefen ohne Fehler durch. Abbruch und Fortsetzung sind gegen einen nachgebauten Dienst getestet (`tests/unit/voice.test.ts`).
- **Guthaben und Tarif.** Dem Schlüssel fehlt das Recht `user_read`; das Programm kann den Kontostand nicht sehen. Reicht er nicht, bricht der Dienst ab, Fertiges bleibt.

## Im Spiel

| Verhalten | Wo |
| --- | --- |
| Stimme kommt vom Sprecher und läuft mit ihm mit | `src/audio/director.ts`, `heard` und `voices` |
| Rufe trägt es weit, Geflüstertes nur nah | `src/story/tone.ts` |
| Mauern, andere Stockwerke und der Schrank dämpfen, auch während des Satzes | `src/audio/audio.ts`, `talkAt` |
| Treppenhaus hallt kurz, Straße offen; der Hall folgt dem Regler für Sprache | `src/audio/audio.ts`, `out` |
| Nie zwei Sätze zugleich; Gefahr vor Warnung und Frage vor allem anderen; höchstens 1,5 s Warten | `src/audio/desk.ts` |
| Untertitel beginnt mit der Stimme und bleibt bis kurz nach dem letzten Wort | `src/app.ts`, `src/ui/hud.ts` |
| Wind und Musik treten leicht zurück | `src/audio/audio.ts`, `duckTo` |
| Mund bewegt sich mit der Lautstärke | Form `talk` in den Figuren, `tools/asset-pipeline/18_talk_morph.mjs` |
| Eigene Regler für „Stimmen“ und „Miliz und Geist“ | Einstellungen, Ton |

Fehlt eine Aufnahme, erscheint der Untertitel sofort wie bisher, und der Mund bleibt zu.

## Sprecherrollen seit 0.13

Seit 0.13 neu:

| Kennung | Rolle | Klang |
| --- | --- | --- |
| `kgb` | Ermittler | männlich, 45 bis 55, ruhig, kontrolliert, einschüchternd |
| `informant` | Informant und gewöhnlicher Passant | männlich, 30 bis 45, freundlich, völlig gewöhnlich |
| `informantin` | Informantin und gewöhnliche Passantin | weiblich, 40 bis 60, neugierig, scheinbar hilfsbereit |

Gewöhnliche Leute und Informanten teilen sich Stimmen und Zeilen. Sonst verriete die Stimme die Rolle.
