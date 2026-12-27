# Überprüfte Animationen (0.16.0)

Die Figuren bewegen sich weiterhin durch gerechnete Haltungen am vorhandenen Skelett, ohne neue Modelle. Neu ist die gemeinsame Schicht in `src/animations/rig.ts`: Gelenkgrenzen, höchste Drehgeschwindigkeit je Gelenk, Atem im Stand, Neigung auf Treppen, Schrittfolge aus dem zurückgelegten Weg.

**Wie geprüft wurde**

- **A** automatisch am Skelett (`tests/unit/rig.test.ts`): Grenzen von Ellbogen und Knie, keine Sprünge zwischen Haltungen, Standfuß bleibt liegen
- **B** Bild aus dem laufenden Spiel im Browser angesehen
- **S** Abnahmeszene im Kapitelmenü, Nummer in Klammern

Was hier fehlt, ist der Blick eines Menschen auf die laufende Bewegung. Standbilder und Messwerte zeigen keine Stimmung.

## Miliz

| Bewegung | Umsetzung | Geprüft |
| --- | --- | --- |
| Stehen, Atmen, Kopf drehen | `idle`, Kopf folgt dem Spieler | A, B |
| Gehen, schnelles Gehen, Sprinten | `locomotion`, Schrittfolge aus dem Weg | A, B |
| Richtungswechsel, Anhalten | Drehgeschwindigkeit begrenzt | A |
| Treppen hinauf und hinab | Bein hebt höher, Körper neigt sich | A |
| Fenster und niedrige Mauern übersteigen | 0,60 s, unverändert seit 0.14.1 | A |
| Tür öffnen | Arm zur Klinke | B |
| Lampe abwehren, taumeln, erblinden | Arm vor den Augen, nach 0,25 s | B, S (01, 03) |
| Wutlauf nach der Blendung | Hand vom Gesicht, aufrichten, vorgebeugter Lauf | B, S (02) |
| Schrank prüfen | umsehen, stehen, greifen, öffnen, hineinsehen | A, S (06, 07) |
| Entdeckung im Schrank | aufreißen, Blick, Griff, Stoß | B, S (09) |

## Bürger, Informanten, Ermittler, Mischa

| Bewegung | Geprüft |
| --- | --- |
| Gehen, Laufen, Stehen, Sitzen, Rauchen, Lesen, Warten | A, B |
| Grüßen, Rufen, Nicken, auf den Spieler zeigen, warnen | A, B, S (25) |
| Gespräch und Gestik, neben dem Spieler hergehen | A, B, S (10, 11) |
| Arme ausbreiten, Weg versperren, zu zweit | A, B, S (14, 15) |
| Bein stellen: anlaufen, ausholen, treffen | A, B, S (16, 17) |
| Taumeln, fallen, aufstehen nach dem Schubser | A, S (16) |
| Zugreifen, festhalten, losgerissen werden | A, B, S (12, 18) |
| Arbeiten: hacken, schaufeln, tragen, karren, wischen, angeln und mehr | A, B |

## Hände der Ich-Perspektive

| Bewegung | Geprüft |
| --- | --- |
| Atmen im Stand, Gehen, Armschwung im Sprint | B |
| Schalter drücken, leere Batterie schütteln | B |
| Zielen beim Blenden, Absenken beim Übersteigen | B |
| Abwehr beim Festhalten, Wegschubsen | B, S (12, 16) |
| Sturz abfangen, Aufstehen | B, S (17) |
| Zittern nach dem Geist | S (19) |
| Schrank- und Türgriff, Fund nehmen, Karte halten | B |

## Geister

| Bewegung | Geprüft |
| --- | --- |
| Stehen, Kopf heben, anstürmen | B, S (19) |
| Im Schrank stehen, vorschnellen | B, S (22) |
| Wie ein Bürger gehen und unnatürlich stehen bleiben | S (24) |
| Zehn Arten, je einzeln gezeigt | automatisch (`spirits.test.ts`) |

## Bekannte Grenzen

- Finger der Bürger sind eine Form, sie greifen nicht einzeln.
- Zwei Figuren, die sich festhalten, berühren sich an festgelegten Punkten. Bei sehr unterschiedlicher Größe bleibt ein kleiner Spalt.
- Weit entfernte Figuren bewegen sich mit weniger Bildern je Sekunde.
