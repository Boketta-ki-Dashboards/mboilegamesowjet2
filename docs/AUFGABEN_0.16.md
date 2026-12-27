# Aufgabenliste 0.16.0 „Du bist nicht allein“

Gemeinsame Liste für alle drei Aufträge vom 27. Dezember 2026, wortgetreu gesichert:

- **G** [AUFTRAG_0.16.0.txt](auftraege/AUFTRAG_0.16.0.txt) – Gameplay
- **W** [AUFTRAG_0.16.0_WOHNUNGEN.txt](auftraege/AUFTRAG_0.16.0_WOHNUNGEN.txt) – Wohnungen (höchste Priorität)
- **N** [AUFTRAG_0.16.0_NACHTRAG_0.15.txt](auftraege/AUFTRAG_0.16.0_NACHTRAG_0.15.txt) – fehlende Inhalte aus 0.15.0

**Zu 0.15.0:** Ein eigener Auftrag für 0.15.0 ist in diesem Repository und in dieser Arbeitssitzung nie angekommen. Umgesetzt war davon nichts. Maßgeblich ist, was W und N daraus nennen.

Status: **Offen**, **In Arbeit**, **Implementiert** (im Spiel, noch ohne eigenen Test), **Getestet**, **Eingeschränkt** (mit Grund).

## W – Wohnungen

| Nr. | Anforderung | Status |
| --- | --- | --- |
| W1.1 | Je Wohngeschoss mindestens eine betretbare Wohnung, bei Platz zwei, in allen Städten mit Treppenhaus | Getestet |
| W1.2 | Echte Aussparungen im Hauskörper, Wände, Decken, Fenster, Türen, Gegnernavigation, keine Überschneidung | Getestet |
| W2.1 | Mindestens acht Grundrisse, mehrere Einrichtungen | Getestet |
| W2.2 | Mindestens 60 verschiedene Einrichtungsgegenstände | Getestet |
| W3 | Zehn Wohnungstypen, jede mit eigener kleiner Geschichte, keine Kopien im Haus | Getestet |
| W4 | Durchsuchen: 13 Möbelarten, 1–3 s, abbrechbar, bleibt offen, wird gespeichert, kann auffallen | Getestet |
| W5 | Belohnungen in drei Seltenheiten, mindestens ein sinnvoller Fund je Wohnung | Getestet |
| W6 | Bewohner: acht Arten, Reaktion auf Betreten und Durchsuchen, neun Folgen | Getestet |
| W7.1 | Ein großes Geheimnis je Stadt mit Wohnhaus, dazu kleine | Getestet |
| W7.2 | Dokumente im Archiv, Anzahl in der Auswertung, Hauptmission ohne sie lösbar | Getestet |
| W8.1 | Miliz betritt, durchsucht, verfolgt und wartet in Wohnungen | Getestet |
| W8.2 | Spieler: Türen, Schränke, Erdgeschossfenster, zweiter Ausgang, Hilfe eines Bewohners | Getestet |
| W8.3 | Mischa betritt und verlässt Wohnungen | Getestet |
| W9 | Horrorereignisse in Wohnungen | Implementiert |
| W10 | Innenräume nur bei Sicht, Zustand bleibt, keine Ladepausen | Getestet |
| W11.1 | Abnahmesituationen spielbar | Getestet |
| W11.2 | Sieben Spieltest-Szenen | Getestet |
| W11.3 | Übersicht je Karte, Bildschirmfotos, eigener Commit | Getestet |

Einzelheiten und Übersicht je Karte: [WOHNUNGEN.md](WOHNUNGEN.md)

## N – Nachtrag 0.15

| Nr. | Anforderung | Status |
| --- | --- | --- |
| N1.1 | Kiew: Reisende, Familien, Personal, Schlangen, Gepäck, Kioske, Kantine, Fächer, Dienstzimmer, Uhren, Fahrgäste, Schilder | Offen |
| N1.2 | Kiew: sieben Betriebszustände mit Wirkung auf Mission und Flucht | Offen |
| N2.1 | Je Stadt drei eigene Alltagssituationen | Offen |
| N2.2 | Je Stadt zwei neue Nebenorte, wo Platz ist | Offen |
| N2.3 | Regionale Geräusche, kleine Geschichten | Offen |
| N3 | Je Karte 4–8 Überstiege, 3–6 Verstecke, 2–3 Fluchtrouten zusätzlich; Miliz nutzt sie; Schleifenschutz bleibt | Offen |
| N4 | Mindestens 25 weitere Horrorereignisse, klein alle 30–60 s in Ruhe, groß selten | Offen |
| N5.1 | Klangkulisse: Wohnungstüren, Geschirr, Schritte oben, Koffer, Bremsen, Klopfen, Suchgeräusche | Offen |
| N5.2 | Computerstimmen erfassen, Ersatz mit ElevenLabs vorbereiten, nichts erzeugen | Offen |
| N6 | Diese Liste mit Endprüfung je Anforderung am Code | In Arbeit |

## G – Gameplay

| Nr. | Anforderung | Status |
| --- | --- | --- |
| G1 | Miliz: Verfolgung bleibt über die Blendung gespeichert, Geräusche wirken, kein Wissen durch Wände | Offen |
| G2 | Wutmodus 2,0 s, +10 %, Haltung, Schritte, Ausruf, nicht stapelbar | Offen |
| G3 | Missionsüberwachung mit Gewichten 35/20/15/10/20 | Offen |
| G4 | Schrankkontrollen: Routine 8–12 %, verdächtig 30–45 %, gemeldet 75–90 %, gesehen fast sicher | Offen |
| G5 | Kontroll- und Entdeckungsablauf räumlich, Schlitze, Griff, Schreck | Offen |
| G6 | Passanten: erste Begegnung 10–25 s (Zusatz 8–20 s), danach alle 25–40 s, Ursache behoben | Offen |
| G7.1 | Aktives Zugehen, Anrufen, Mitlaufen, Schulter, Rückfragen | Offen |
| G7.2 | Mindestens 60 Situationen, 15 Persönlichkeiten, ein bis drei Fragen, Lage der Antwort wechselt, keine gehaltene Taste | Offen |
| G8 | Bevölkerung in der Verfolgung: sieben Rollen, Zeit bis zum Eintreffen zählt | Offen |
| G9 | Tür- und Wegblockaden, ein oder zwei Bürger, wegschubsen in 0,25–0,45 s | Offen |
| G10 | Beinstellen mit Konter 0,7–1,0 s, Sturz 1–2 s, Ausweichen, Abklingzeit | Offen |
| G11 | Festhalten und Losreißen sichtbar, Balken bleibt, Haltefunktion | Offen |
| G12 | Geister: Hauptkarten 25–50 s, dann 35–60 s; Zusatz 30–50 s; nur Wahrgenommenes zählt | Offen |
| G13 | Schockzustand: Lampe 2 s, Sprint 2 s, Sicht 2,5–3 s, nicht umgehbar | Offen |
| G14 | Geisterschränke 8–12 %, höchstens zwei je Lauf | Offen |
| G15 | Zehn Geistervarianten A–J | Offen |
| G16 | Animationen überarbeitet, Übergänge, Schritte, Gelenkgrenzen | Offen |
| G17 | Hand und Taschenlampe neu, First-Person-Bewegungen | Offen |
| G18 | Psychologische Wirkung der Bevölkerung | Offen |
| G19 | Gemeinsame Steuerung aller Gefahren, keine gestapelten Kontrollverluste | Offen |
| G20.1 | Neue Geräusche | Offen |
| G20.2 | Liste neuer Sprachzeilen mit Verbrauch, nichts erzeugen | Offen |
| G21 | Leistung vorher/nachher aus denselben Kameras | Offen |
| G22 | 30 Testszenen im Kapitelmenü | Offen |
| G23 | 20 Läufe je Karte mit Begegnungsstatistik, Bericht je Stadt | Offen |
| G25 | Version, Vorschau, Änderungsliste, Werte vorher/nachher, Restfehler, 15-Minuten-Anleitung | Offen |
