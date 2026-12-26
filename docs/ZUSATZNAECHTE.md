# Fünf Nächte außer Plan

Zusatzkampagne ab 0.12.0. Hauptmenü → **Fünf Nächte außer Plan**. Die erste Nacht ist sofort offen, jede geschaffte Nacht öffnet die nächste.

| Nacht | Stadt | Aufgabe | Gegner | Zwei Wege hinaus | Abfahrt | Andenken |
| --- | --- | --- | --- | --- | --- | --- |
| 11 | Sotschi | Schlüsselbrett lesen, zwei Hälften eines Aufnahmebogens finden, Gästebuch aus dem richtigen Zimmer holen | Portier | Speisesaal, hell · leeres Becken, offen | Kleinbus | Zimmeranhänger |
| 12 | Tbilissi | Strom verteilen, Ersatzsicherung holen und einsetzen, Notbremse lösen | Streckenaufseher | Talfahrt, laut · Servicetreppe, schmal | Nachtwagen | kleine Glocke |
| 13 | Kiew | Fahrkarte finden, Tafel vergleichen, Dienstplan lesen, am richtigen Gleis stempeln | Kontrolleur | Kopfende, hell · Fußende, Unterführung | letzter Zug | Kastanienblatt |
| 14 | Odessa | zwei Frachtzeichen lesen, passende Kiste markieren, Kran bedienen | zwei Milizbeamte | Kaikante, offen · Hallengasse, eng | Boot | Anker |
| 15 | Taschkent | Stoffstreifen holen, Muster am Markt finden, Paket gegen Fahrschein tauschen | Marktaufseher | Zaun, hell · Säulengang, Deckung | Trolleybus | blaue Kachel |

## Regeln

- **Sotschi – Spiegel:** Der Portier sieht dich, wenn der Winkel über einen Spiegel wirklich passt. Zug am Vorhang nimmt ihm das Bild, die Ringe klirren aber. Bild und Regel benutzen dieselbe Rechnung.
- **Tbilissi – Kabine:** Kommt sie an, läutet es, und der Aufseher läuft zur Glocke. Beim zweiten Mal prüft er zuerst die Treppe.
- **Kiew – Sperren:** Wer zweimal durch dieselbe Sperre geht, fällt auf. Die Lochzange hört man vor dem Kontrolleur.
- **Odessa – Doppelstreife:** Der zweite Beamte kennt nur den Ort aus der Funkmeldung. Sie kommt zwei Sekunden verzögert an und veraltet nach zwölf. Nach einer Blendung lässt dich der andere 15 Sekunden in Ruhe. Nie greifen beide zugleich zu.
- **Taschkent – Gitter:** Zwei Stockschläge und ein Schatten warnen. Ein Gitter fällt nur, wenn niemand darunter steht und danach alles erreichbar bleibt.

Zeichen, Zimmer, Gleise und Muster hängen vom Startwert ab. Alle Lösungen sind an Formen und Ziffern lesbar, Russischkenntnisse braucht man nie.

## Mischa

Wie in der Hauptkampagne: erste Batterie am Anfang, zweite am Treffpunkt, Begleitung vor dem letzten Schritt. Er steigt in jeder Nacht mit ein.

## Testspieler

Stand 0.13.0.

| Nacht | Erkundung (von 6) | Standard (von 12) | Albtraum (von 6) |
| --- | --- | --- | --- |
| Sotschi | 6 | 12 | 5 |
| Tbilissi | 6 | 10 | 2 |
| Kiew | 6 | 10 | 1 |
| Odessa | 6 | 7 | 2 |
| Taschkent | 6 | 10 | 2 |

Ein automatischer Testspieler, kein Mensch. In keiner Nacht blieb ein Lauf hängen.

## Fiktion

Alle Gebäude, Betriebe und Personen sind erfunden. Belegt oder allgemein bekannt sind nur Typen: Sanatorien am Schwarzen Meer, eine Seilbahn in der Stadt, überdachte Basare, Fassaden mit Sonnengittern. Es sind keine Nachbildungen bestimmter Orte. Die georgischen und ukrainischen Aufschriften hat kein Muttersprachler geprüft.

## Prüfen

```
npx tsx tools/extra-check.ts                 # Erreichbarkeit, Kartenrand, beide Wege
npx tsx tools/extra-walk.ts                  # kreuz und quer laufen, Haenger finden
npx tsx tools/extra-runs.ts 14 6 normal      # Testspieler
npm run test:e2e -- extra                    # im Browser: Menue bis Ergebnis
```
