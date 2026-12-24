# Änderungen

## 0.10.0 – Zehn Städte, zehn Nächte (24. Dezember 2026)

Grundlage: 0.9.1, Commit `a8b1c81`.

### Behoben

- **Letztes Plakat am Ausgang.** In neun Städten hing Plakat 9 direkt neben dem Ausgang. In Norilsk waren es vom Plakat bis durch Tor 4 nur 1,8 Sekunden. Jetzt sind es je nach Stadt 9 bis 15 Sekunden freier Sprint, und es gibt überall zwei Wege.
- **Riesenregal im Schnee.** Das Modell `steel_frame_shelves_01` war zehnmal zu groß gespeichert (21 m hoch). In acht Städten ragte es aus Gebäuden heraus. Der Maßstab ist im Modell korrigiert, die Asset-Prüfung erkennt solche Fehler jetzt.
- **Treppenhaus.** Das Fenster wurde vom oberen Lauf halb verdeckt, der Handlauf verschwand im Boden, der Zählerkasten stand 20 cm vor.
- **Unlesbare Losungen.** Fünf Plakate hatten helle Schrift auf hellem oder dunkle auf dunklem Grund.
- **Sehen und Greifen durch Decken.** Böden blockieren jetzt die Sicht. Kein Zugriff mehr durch ein Podest.
- **Umsehen ohne Maussperre.** Verweigert der Browser die Maussperre, lenkt jetzt der freie Zeiger den Blick.
- **Vorspann überspringen.** Bei gesperrter Maus verschluckte der Browser das erste Esc, der Vorspann lief weiter. Jetzt genügt ein Tastendruck.
- **Rutschende Füße.** Schrittlänge und Schrittgeräusch folgen dem wirklich zurückgelegten Weg.

### Neu

- **Jede Stadt hat eine eigene Regel:** Spuren im Schnee (Workuta), Dampfventil (Norilsk), Schiffshorn (Murmansk), Brücken (Leningrad), wanderndes Licht (Wolgograd), falscher Alarm (Swerdlowsk), Menge (Nowosibirsk), Lampenausfall (Magadan), Höhen (Wladiwostok), Archiv mit Wachplan (Moskau). Je Stadt gibt es zwei geprüfte Varianten.
- **Die Miliz ist nicht mehr allwissend.** Sie kennt nur, was sie sieht, hört, liest oder gemeldet bekommt, jeweils mit Ort und Alter. Sie läuft jeden Weg wirklich.
- **Mischa** wartet in jeder Stadt vor dem Ausgang. Einmal je Versuch gibt er bis zu 50 % Energie und einen Rat.
- **Passanten und Zeugen:** Fragen mit zwei Antworten, Warnungen und Leute, die auf dich zeigen, wenn sie dich wirklich gesehen haben.
- **Geist:** Beim Hinsehen reagiert er nach neuem Blickmodell. Auf den Boden sehen genügt nicht mehr. Nach dem Schreck bleibt die Bildmitte klar, und du kannst sofort rennen. Das Zitat steht rund vier Sekunden im oberen Drittel.
- **Flucht:** eigenes Schlussbild je Stadt, danach ein gestempelter Fahrschein mit Zeit, Bestzeit, Blendungen und knappen Fluchten. Moskau endet mit einem Epilog.
- **Karte:** Eingang und Stockwerk bei Plakaten in Gebäuden, Mischa, ab dem sechsten Plakat beide Fluchtwege.
- **Plakate:** Rasterdruck, Passerfehler, Silhouette der jeweiligen Stadt und ein kleines Druckerzeichen aus neun Strichen unten rechts.
- **Details:** Nelken, gebrochene Platten und Schneeränder am Wolgograder Denkmal, Werktor-Embleme, verwitterte Planbanner, Etagenzahlen und Kabelkanal im Treppenhaus.
- **Spieltest-Szenen** in der Kapitelauswahl. Sie verändern den Spielstand nie.
- **Stimmen:** 18 russische Zeilen sind mit Untertitel und Richtung im Spiel. Aufnahmen gibt es noch nicht, siehe [docs/STIMMEN.md](docs/STIMMEN.md).

### Unverändert

Zehn Kapitel, 90 Plakate, Speicherschlüssel, Steuerung, Schwierigkeitsgrade, PS1-Filter, Musik, `legacy/` und `Newgame1/`.

## 0.9.1 – The Polar Night Update (24. Dezember 2026)

### Behoben

- **Lichtringe an Laternen und beim Blenden.** Der Lichtkegel-Shader rechnete am unteren Rand mit einem negativen Wert. Grafikkarten machen daraus „keine Zahl“, und das Bloom verteilte diese Pixel zu Ringen und Halbkreisen. Alle Lichtshader sind jetzt gegen ungültige Werte gesichert, und die Nachbearbeitung lässt keine mehr durch.
- **Passive Miliz.** Nach jeder Jagd ignorierte sie den Spieler 6 bis 11 Sekunden lang vollständig. Man konnte an ihr vorbei und durch sie hindurch laufen.
- **Taschen zeigten alte Zahlen.** Der Inhalt wurde nur beim Öffnen erzeugt. Taschen, HUD und Karte lesen jetzt in jedem Bild denselben Stand.
- **Feststecken an Podestkanten**, zum Beispiel rechts neben den Säulen des Kulturhauses. Der Fehler bestand seit 0.9.0.
- **Doppeltes Zeichnen der Szene**, sobald eine Wanduhr im Bild war.
- **Ruckler beim ersten Auftritt** von Geist, Miliz, Blitz und Zugriff. Alles wird hinter dem Ladebildschirm einmal vorgezeichnet.

### Neu

- **Miliz:** ständige Bedrohungsprüfung, Abfangen, Lauern an Ecken, Hinaustreten ins Blickfeld, Schrankkontrollen ab Plakat 5, sichtbarer Atem, Handschuhe, vier Zugriffsvarianten.
- **Geist:** ab Plakat 3. Tötet nie. Kommt nur, wenn man ihn ansieht. Danach ein russisches Literaturzitat.
- **Regie:** 18 Horrorereignisse in Kategorien, mit Pausen und Vorrang für die Miliz.
- **Bewohner:** sechs Typen gehen, rauchen, warten, fliehen. Je mehr Plakate, desto leerer die Straßen.
- **Ton:** sechs Sirenen mit eigenem Weg durch die Stadt, Funk, Rufe, Ausrüstung, Geisterklänge, Verdeckung hinter Mauern, eigener Hall in Gebäuden, kurze Stille vor dem Schreck.
- **Workuta:** begehbarer Milchladen mit Theke, Lager, Versteck und Hinterausgang; neues Lenin-Denkmal; Brotwagen, Wäscheleine, neue Losungen.
- **Alle Städte:** Flagge der UdSSR im Verhältnis 1:2, Staatswappen, Straßenlautsprecher, Briefkästen, Zeitungskioske, Fahrpläne, Reifen- und Fußspuren, Dampf an Heizleitungen.
- **Einstellungen:** Lautstärke für Miliz und Geist, Filmkorn-Stärke, weniger Lichtblitze, weniger Kamerabewegung.

### Unverändert

Zehn Kapitel, 90 Plakate, Spielstände, Steuerung, Karte, 3-6-9-Regel, Musik und das Original unter `legacy/`.

## 0.9.0 (23. Dezember 2026)

Erste vollständig spielbare Fassung mit zehn Städten und Finale.
