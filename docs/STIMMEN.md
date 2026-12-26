# Stimmen

## Stand

**Im Spiel ist noch keine neue Stimme zu hören.** Alle 176 Zeilen aus `src/story/lines.json` sind geschrieben, eingebaut und als Untertitel mit Sprecher und Richtung zu lesen. Eine Roboterstimme wurde bewusst nicht als Ersatz eingebaut.

| | Zeilen |
| --- | --- |
| geschrieben und im Spiel | 176 (4.277 Zeichen), davon 98 neu in 0.13 |
| exportiert | 0 |
| im Spiel zu hören | 0 |
| von einem Menschen angehört | 0 |

Im Hauptmenü zeigt der **Hörraum** jede Zeile mit Figur, Regieanweisung und Stand. Sobald eine Aufnahme da ist, lässt sie sich dort abspielen.

Schon länger vorhanden und computererzeugt: Durchsagen aus dem Lautsprecher, Funk der Miliz, Flüstern des Geistes.

Nur Funk und Lautsprecher klingen blechern. Mauern und der Schrank dämpfen Stimmen.

## Aufnahmen erzeugen

Der Export läuft einmal in einer geschützten Umgebung. Das fertige Spiel fragt nie einen Sprachdienst an. **Jeder Versand braucht vorher eine ausdrückliche Freigabe.**

1. Trockenlauf. Er sendet nichts und nennt Zeilen, Zeichen und fehlende Stimmen:

   ```bash
   node tools/voice/export.mjs
   ```

   Stand heute: 176 neue Zeilen, 4.277 Zeichen.

2. Stimmen auswählen, die Russisch natürlich sprechen, und ihre Kennungen in `tools/voice/voices.json` eintragen. Das sind keine Geheimnisse. Keine Stimme darf eine wirkliche Person nachahmen.
3. `ELEVENLABS_API_KEY` als geschütztes Secret hinterlegen. Niemals in den Chat, ins Repository oder mit dem Vorsatz `VITE_`.
4. **Hörprobe:** genau fünf Zeilen, 146 Zeichen, höchstens 200:

   ```bash
   node tools/voice/export.mjs --sample --send --max-chars 200
   ```

5. Gefällt die Probe, den Rest nach einer zweiten Freigabe erzeugen:

   ```bash
   node tools/voice/export.mjs --send --max-chars 4400
   ```

6. Danach registrieren und bauen:

   ```bash
   npm run assets:register
   ```

Ohne `--send`, ohne Obergrenze, ohne Schlüssel oder ohne Stimmenkennung bricht das Programm ab. Es erzeugt nur Zeilen neu, deren Text, Stimme, Modell oder Einstellung sich geändert hat. `--only BEG_01,BEG_02` beschränkt auf einzelne Zeilen, `--regie` zeigt die Regieanweisungen aus `tools/voice/regie.json`.

### Über GitHub

`.github/workflows/voice.yml` macht dasselbe auf GitHub, nur von Hand und voreingestellt als Trockenlauf. Der Schlüssel gehört dann in die geschützte Umgebung `stimmen` (Settings → Environments). GitHub zeigt den Startknopf erst, wenn die Datei auch auf `main` liegt.

**Noch nicht geprüft:** der echte Versand. Dafür fehlen Schlüssel, Freigabe und ausgewählte Stimmen. Geprüft sind Trockenlauf, Abbruchregeln und das Verhalten des Spiels bei fehlender oder defekter Datei.

## Sprecherrollen seit 0.13

Acht Rollen brauchen eine Stimme. Neu sind:

| Kennung | Rolle | Klang |
| --- | --- | --- |
| `kgb` | Ermittler | männlich, 45 bis 55, ruhig, kontrolliert, einschüchternd |
| `informant` | Informant und gewöhnlicher Passant | männlich, 30 bis 45, freundlich, völlig gewöhnlich |
| `informantin` | Informantin und gewöhnliche Passantin | weiblich, 40 bis 60, neugierig, scheinbar hilfsbereit |

Gewöhnliche Leute und Informanten teilen sich Stimmen und Zeilen. Sonst verriete die Stimme die Rolle.
