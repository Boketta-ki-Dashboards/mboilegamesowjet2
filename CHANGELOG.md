# Änderungen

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
- **Bewohner:** fünf Typen gehen, rauchen, warten, fliehen. Je mehr Plakate, desto leerer die Straßen.
- **Ton:** sechs Sirenen mit eigenem Weg durch die Stadt, Funk, Rufe, Ausrüstung, Geisterklänge, Verdeckung hinter Mauern, eigener Hall in Gebäuden, kurze Stille vor dem Schreck.
- **Workuta:** begehbarer Milchladen mit Theke, Lager, Versteck und Hinterausgang; neues Lenin-Denkmal; Brotwagen, Wäscheleine, neue Losungen.
- **Alle Städte:** Flagge der UdSSR im Verhältnis 1:2, Staatswappen, Straßenlautsprecher, Briefkästen, Zeitungskioske, Fahrpläne, Reifen- und Fußspuren, Dampf an Heizleitungen.
- **Einstellungen:** Lautstärke für Miliz und Geist, Filmkorn-Stärke, weniger Lichtblitze, weniger Kamerabewegung.

### Unverändert

Zehn Kapitel, 90 Plakate, Spielstände, Steuerung, Karte, 3-6-9-Regel, Musik und das Original unter `legacy/`.

## 0.9.0 (23. Dezember 2026)

Erste vollständig spielbare Fassung mit zehn Städten und Finale.
