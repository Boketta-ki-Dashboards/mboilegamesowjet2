# Stimmen

## Stand

**Im Spiel ist noch keine neue Stimme zu hören.** Alle 18 Zeilen aus `src/story/lines.json` erscheinen als Untertitel, mit Sprecher und Richtung. Eine automatische Roboterstimme wurde bewusst nicht als Ersatz eingebaut.

| Rolle | Zeilen | Klang im Spiel | Aufnahme |
| --- | --- | --- | --- |
| Mischa | `MISCHA_01` bis `MISCHA_05` | natürlich, am Ort der Figur | fehlt |
| Passant | `PENDLER_01` bis `PENDLER_04`, `WARNUNG_02` | natürlich, außer Atem | fehlt |
| Frau | `FRAU_01`, `FRAU_02`, `WARNUNG_01` | natürlich | fehlt |
| Zeuge | `ZEUGE_01`, `ZEUGE_02` | Ruf mit Hall | fehlt |
| Miliz | `MILIZ_01` bis `MILIZ_03` | natürlich, eigener Lautstärkeregler | fehlt |
| Lautsprecher | Durchsagen aus 0.9.0 | blechern, Straßenhall | vorhanden, computererzeugt |
| Funk der Miliz | Funksprüche aus 0.9.1 | eng, rauschend | vorhanden, computererzeugt |
| Geist | Flüstern aus 0.9.0 | verhallt | vorhanden, computererzeugt |

Nur Funk und Lautsprecher klingen blechern. Mauern und der Schrank dämpfen Stimmen.

## Aufnahmen erzeugen

Der Export läuft einmal in einer geschützten Umgebung. Das fertige Spiel fragt nie einen Sprachdienst an.

1. Trockenlauf. Er sendet nichts und nennt neue Zeilen und Zeichen:

   ```bash
   node tools/voice/export.mjs
   ```

   Stand heute: 18 neue Zeilen, 466 Zeichen.

2. Stimmen auswählen, die Russisch natürlich sprechen, und ihre Kennungen in `tools/voice/voices.json` eintragen. Das sind keine Geheimnisse.
3. `ELEVENLABS_API_KEY` als geschütztes Secret der Umgebung hinterlegen. Niemals in den Chat, ins Repository oder mit dem Vorsatz `VITE_`.
4. Hörprobe mit einer Zeile je Stimme, höchstens 200 Zeichen:

   ```bash
   node tools/voice/export.mjs --sample --send --max-chars 200
   ```

5. Gefällt die Probe, den Rest erzeugen:

   ```bash
   node tools/voice/export.mjs --send --max-chars 500
   ```

6. Danach registrieren und bauen:

   ```bash
   npm run assets:register
   ```

Ohne `--send`, ohne Obergrenze, ohne Schlüssel oder ohne Stimmen-Kennung bricht das Programm ab. Es erzeugt nur Zeilen neu, deren Text, Stimme, Modell oder Einstellung sich geändert hat.

**Noch nicht geprüft:** der echte Versand. Dafür fehlen Schlüssel, Freigabe und ausgewählte Stimmen. Geprüft sind Trockenlauf, Abbruchregeln und das Verhalten des Spiels bei fehlender oder defekter Datei.
