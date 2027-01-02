# Die Augen des Staates (seit 0.13, erweitert in 0.14)

Wie Verdacht, Informanten, Kontrollen, Griff, Sperren und der schwarze Wolga funktionieren. **Achtung, verrät das Spiel.**

## Wer ist wer

- Jede Nacht hat 24 mögliche Bewohner mit festem Aussehen, fester Stimme und eigenem Gedächtnis (`cast.ts`). Der Startwert verteilt die Rollen neu.
- Rollen: gewöhnlich, hilfsbereit, ängstlich, Informant, verdeckter Mitarbeiter. Dazu Ermittler und Offiziere im Mantel. Mischa ist immer loyal.
- Aussehen, Stimme, Tasche und Neugier sind in allen Gruppen gleich verteilt. Weder Name noch Symbol noch Untertitel verraten eine Rolle. Ein Test vergleicht das über 300 Nächte.

| | Erkundung | Standard | Albtraum |
| --- | --- | --- | --- |
| Anteil Informanten | 6–10 % | 15–25 % | 28–36 % |
| Antwortzeit in der Kontrolle | 17 s | 11 s | 7 s |
| Fragen | 2 | 2–4 | 3–4 |
| Griff: Zeit für den Kraftbalken | 4,2 s | 3,2 s | 2,9 s |
| Ermittler zugleich | 1 | 1, ab Stufe 5 zwei | 2, ab Stufe 5 drei |

In Moskau darf ein Ermittler mehr unterwegs sein, höchstens drei.

## Verdacht

Unsichtbarer Wert von 0 bis 100, gilt für einen Kapitelversuch und wird mit dem Zwischenstand gespeichert.

| Was | Wert |
| --- | --- |
| auffällige Antwort | +10 |
| Widerspruch | +20 |
| Gespräch abgebrochen | +5 |
| vor einer Kontrolle weggelaufen | +25 |
| jemanden weggeschoben | +15 |
| beim Abreißen gesehen | +30 |
| beim Blenden gesehen | +25 |
| aus dem Griff befreit | +35 |
| im gesperrten Bereich gesehen | +15 |
| lange mit Lampe an einem bewachten Ort | +8 |
| glaubwürdige Antwort | −10 |
| Kontrolle bestanden | −20 |
| einer Jagd entkommen, 14 s ungesehen | −12 |

Dazu sinkt er von allein: am schnellsten hinter einer Zeitung, dann in einer Gruppe, sonst langsam nach 18 Sekunden ohne Beobachter. „Erkundung“ zählt Erhöhungen mit 0,7, „Albtraum“ mit 1,15. Mehr Plakate heben den Boden auf höchstens 36, das ist Stufe 2.

| Stufe | Ab | Was geschieht |
| --- | --- | --- |
| I | 0 | gewöhnliche Nacht, einzelne neugierige Leute |
| II | 20 | Blicke dauern länger, erste Fragen, Kontrollstellen fragen jeden |
| III | 40 | Informanten melden, Ermittler gehen gezielt auf dich zu |
| IV | 60 | bewachte Durchgänge, schwerere Fragen |
| V | 80 | mehrere Meldungen zugleich, die Miliz erfährt jede davon |

## Meldung

Ein Informant meldet nur, was er selbst gesehen hat, und nur den Ort dieses Augenblicks. Er geht sichtbar zur Telefonzelle, zur Miliz, zu einem Ermittler oder zu einem Nachbarn. Wird er unterwegs angesprochen oder weggeschoben, unterbleibt die Meldung.

## Gespräche und Kontrollen

- 36 Situationen auf der Straße (vier davon, wenn jemand im Weg steht), 15 Fragen der Ermittler, je drei Antworten in zufälliger Reihenfolge und das Weggehen.
- Das Spiel merkt sich Arbeit, Wohnort, Grund, Ziel und Person, dazu wer es gehört hat. Ermittler kennen nur, was gemeldet oder ihnen selbst gesagt wurde.
- Zu jeder gestellten Frage gibt es eine stimmige Antwort. Ein Test spielt dafür 300 Nächte durch.
- Zwei Fehler: Er greift zu. Mischa steht einmal je Kapitel für dich ein, wenn er danebensteht.

## Griff

Befreist du dich, fällt der Beamte, liegt 4,6 Sekunden, steht auf und bleibt in seinem Bereich. Er erkennt dich wieder, ruft und zeigt; nur Miliz in Hörweite reagiert. Misslingt es, hält er 1,5 Sekunden länger fest und ruft. Danach kommt eine letzte, etwas schwerere Gelegenheit, dann die Festnahme.

Seit 0.14 zeigt ein stufenloser Balken die Kräfte: Regelmäßiges Drücken füllt ihn, ab 0,3 Sekunden Pause sinkt er. Ein verborgenes Zählziel gibt es nicht.

**Barrierearmut → Losreißen: Halten statt Drücken** ersetzt das Drücken durch Halten.

## Gespräche mit Folgen (0.14)

- Bewohner sprechen dich von sich aus und früher an. Auf Fremde läuft eine Frist, die sich nach der Länge von Frage und Antworten richtet.
- Jede eindeutig falsche Antwort, jeder Widerspruch und jede verpatzte Kontrolle zählt genau eine Fehlerstufe, höchstens fünf je Versuch. Je Stufe jagt die Miliz 1 % schneller, sucht 4 % länger und kehrt nach einer Blendung 1 % früher zurück (`ERR` in `militia.ts`).

## Zeugen am Schrank (0.14)

- Wer dich hineingehen **sieht**, kann einem Beamten in Hörweite genau diese Tür zeigen. Wer nichts gesehen hat, weiß nichts.
- Der Beamte öffnet dann die gezeigte Tür statt irgendeiner. Rechtzeitig aussteigen hilft.

## Im Weg

Jemand tritt in Türen, Gassen und Durchgänge. Ansprechen, wegschieben (0,8 Sekunden) oder außen herum. Er tritt mindestens sechs Meter vor dir hin. Während einer Jagd geschieht das nur mit mindestens neun Metern Vorsprung. Wer wartet: Nach spätestens 20 Sekunden geht er.

## Fünfzehn Ereignisse

| Ereignis | Folgen möglich |
| --- | --- |
| Mann am Fenster | nein |
| Gardine schließt sich beim Hinsehen | nein, in Workuta ab Stufe II ja |
| Dienstwagen hält | ja |
| zwei Männer verstummen | nein |
| jemand betritt eine Telefonzelle | ja |
| Blick über den Zeitungsrand | nein |
| jemand wechselt die Straßenseite | nein |
| Ermittler unter der Laterne | ja |
| Wohnungstür einen Spalt offen | nein |
| Telefon im leeren Treppenhaus | nein |
| Beschreibung deiner Kleidung über Funk | nein |
| Dienstwagen fährt parallel | ja |
| zwei Beamte kontrollieren jemand anderen | ja |
| Passant zieht einen Ausweis | ja |
| bekannter Informant erkennt dich wieder | ja |

## Städte

| Stadt | Ausprägung |
| --- | --- |
| Workuta | Beobachter hinter Fenstern, Informanten lesen Fußspuren |
| Norilsk | Kontrollen an Werkstoren, Frage nach dem Werksausweis |
| Murmansk | Hafenkontrolle, Frage nach Fahrkarte und Ziel |
| Leningrad | Posten an Brücken und Höfen |
| Wolgograd | bewachte Denkmäler und Plätze, Beobachter mit Fernsicht |
| Swerdlowsk | Werksausweise, Informanten an der Haltestelle |
| Nowosibirsk | ein verdeckter Mitarbeiter geht in der Pendlergruppe mit |
| Magadan | selten, dafür eine Frage mehr |
| Wladiwostok | Beobachter auf den Treppen melden per Funk, Hafenkontrolle |
| Moskau | höchste Dichte; ein zweiter Ermittler stellt sich hinter dich |
| Sotschi | freundliches Personal, das keines ist |
| Tbilissi | Beobachter auf Balkonen, Kontrolle an der Seilbahn |
| Kiew | Dokumentenkontrolle am Bahnhof |
| Odessa | Ermittler und beide Milizbeamte melden sich Sichtungen |
| Taschkent | vermeintliche Händler fragen auf dem Markt |

## Papiere

Zwei der fünf liegen jede Nacht woanders, meist in Gebäuden. Einmal gefunden, lassen sie sich vor dem Start einstecken. Nötig ist keines.

| Papier | Wirkung |
| --- | --- |
| Betriebsausweis | Antwort auf Fragen nach der Arbeit, eine Frage weniger |
| Straßenbahnfahrkarte | Antwort auf Fragen nach dem Ziel |
| Gefaltete Zeitung | unauffällig warten, wo auch andere stehen |
| Ersatzmantel | verhindert einmal ein Wiedererkennen |
| Empfehlungsschreiben | beendet einmal eine Kontrolle |

## Auszeichnungen

| Name | Bedingung |
| --- | --- |
| Unsichtbar | Kapitel ohne gemeldeten Vorfall |
| Guter Lügner | drei anspruchsvolle Kontrollen, über alle Kapitel gezählt |
| Staatsfeind | Kapitel auf Stufe V beendet |
| Entkommen | aus einem Griff befreit |
| Niemandem vertrauen | Kapitel ohne freiwilliges Gespräch |

Zu sehen unter **Archiv**. Sie bleiben auch nach „Neue Kampagne“ erhalten.

## Schwarzer Wolga

- Eigenes Modell nach dem Erscheinungsbild der GAZ-24: Chromgrill, runde Scheinwerfer, Innenraum, Fahrer und Beifahrer, drehende Räder, Auspufffahne, Motor mit Ort im Raum.
- Beweglich ist die Beifahrertür. Die anderen drei Türen bleiben zu.
- Er fährt rechts und nur, wo auf ganzer Länge Platz ist. Er hält für jeden im Weg. Anfang und Ende jeder Fahrt liegen außer Sicht. Ein Test prüft das in allen 15 Städten.

## Was nie zugleich geschieht

`arbiter.ts` liest den Zustand direkt aus dem Spiel: Geist, Griff, Verhör, Spindhinterhalt, Festnahme und Kapitelende schließen sich gegenseitig aus. Dazwischen liegen drei bis sieben Sekunden. Im Verhör und im Griff kann die Miliz nicht zugreifen; kommt sie als Verfolger näher als 20 Meter, bricht der Ermittler das Verhör ab.

## Ausprobieren

**Kapitel auswählen → Spieltest-Szenen**, die letzten elf.
