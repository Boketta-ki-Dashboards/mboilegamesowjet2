# MASTER-PRODUKTIONSAUFTRAG & GAME DESIGN BIBLE
# VORKUTA 1976 — THE NINE POSTERS
## Version 1.0 | BOKETTA INTERNATIONAL | Cloud-first 3D Survival Horror

**Adressat:** Claude Code Cloud bzw. ein autonom arbeitender Softwareentwicklungsagent mit Zugriff auf das GitHub-Repository.
**Auftraggeber / Game Concept:** Niklas Boketta
**Studio-Branding:** BOKETTA INTERNATIONAL
**Ziel:** ein eigenständiges, hochwertiges, vollständig spielbares 3D-Horrorspiel im Browser mit einer Kampagne aus maximal zehn echten Levels. Kein bloßer Mockup, kein technischer Test mit Platzhalterwürfeln, keine Konzeptpräsentation.

---

## 1. Dein Produktionsauftrag

Du übernimmst gleichzeitig die Aufgaben eines Game Directors, Lead Game Engineers, Technical Artists, Level Designers, Environment Artists, Character/Animation Artists, UI/UX Designers, Sound Designers und QA Engineers. Arbeite in eigenständigen, überprüfbaren Entwicklungsschritten. Entwickle nicht nur ein Konzept, sondern schreibe, integriere, baue, spiele und teste die tatsächliche Software.

Das Projekt ist ein privates kreatives Experiment mit historisch inspirierter sowjetischer Kulisse und fiktiver Horrorgeschichte. Der Kern des Spiels ist eine ungewöhnlich dichte Atmosphäre: eine nächtliche sowjetische Stadt im Jahr 1976, ein gewöhnlicher Bürger mit Taschenlampe, neun gesuchte historische Propagandaplakate pro Kapitel und eine unheimliche Milizfigur, die mit jedem Plakat bedrohlicher wird. Der Spieler muss sich orientieren, entscheiden, fliehen, verstecken und mit knapper Energie umgehen. Eine glaubwürdige Umgebung und eine funktionierende Gegner-KI sind wichtiger als tausende dekorative Objekte.

Die vorherige funktionierende HTML-Version hat die Grundlagen bereits gezeigt. Sie ist das Ausgangsmaterial und die funktionale Referenz, nicht zwingend die endgültige technische Architektur. Der neue Auftrag soll das gesamte Erlebnis auf ein wesentlich höheres Niveau heben, ohne die vom Spieler geschätzten Mechaniken wieder zu verlieren.

**Nicht verhandelbar:**
- Echtes 3D mit begehbaren, individuell gestalteten Stadtteilen, kollidierenden Gebäuden und sichtbaren Innenräumen, keine 2D-Pseudo-3D-Kulisse.
- Weiterhin zeittypischer sowjetischer Charakter: Architektur, Stadtplanung, historische Plakate, Mosaike, Reliefs, Monumente, Schriftzüge, Alltagsgegenstände, kulturelle Einrichtungen, kaltes Licht, sozialistischer Realismus.
- Originale, eigenständige Gestaltung. Allgemeine Genre-Referenzen wie das frühe Slender-Genre (Sammeln unter zunehmendem Verfolgungsdruck) und Hide-and-Seek-Survival-Horror (Schränke und Ausweichmöglichkeiten) dienen nur zur Beschreibung der Mechaniken. Kopiere keine Karte, Textur, Modelle, Musik, UI, Figur oder sonstige geschützte Assets eines anderen Spiels.
- 9 Plakate pro Level; 3-6-9-Kartenmechanik muss zuverlässig funktionieren. Bei zehn Levels ergeben sich 90 Sammelziele.
- Gegner kann den Spieler tatsächlich verfolgen, stellen, aus einem schlecht gewählten Versteck herausholen und die Runde durch einen inszenierten Jumpscare beenden. Kein harmloser Gegner-Dummy.
- Steuerung funktioniert mit Maus/Tastatur und Gamepad; Touch-Steuerung ist ein zusätzliches Ziel, sofern auf einem Mobilbrowser sinnvoll möglich.
- Umfangreiches, wunderschön inszeniertes, tatsächlich bedienbares Hauptmenü mit Optionen, Kampagne, Kapitelwahl, Fortsetzen und Credits.
- Cloud-first. Kein verpflichtender Download von Unity, Godot, Blender, Xcode oder einem Desktop-Spiel beim Auftraggeber.
- Eine lauffähige Browserfassung, die per URL auf einem MacBook Pro M1 spielbar ist. Kein reines Quellcode-Versprechen.
- Vorhandene Dateien, alte Builds und funktionierende Features nicht unbemerkt löschen oder überschreiben.
- Zehn klar unterschiedliche Kapitel statt zehn Kopien der Vorkuta-Karte. Das erste Kapitel wird zuerst in finaler Qualität als vertical slice fertiggestellt.

## 2. Bestehendes Projekt, Zugriff und Baseline

Repository: https://github.com/Boketta-ki-Dashboards/mboilegamesowjet2

Standardbranch laut bisheriger Projektstruktur: main. Prüfe den tatsächlichen Branch, den letzten Commit, die vorhandenen Projektanweisungen (AGENTS.md/CLAUDE.md, sofern vorhanden), Build-Skripte, Abhängigkeiten, Berechtigungen und Hosting-Situation vor Arbeitsbeginn. Das Repository war bei Vorbereitung öffentlich. Überprüfe das nochmals; behandle jede Veröffentlichung und alle Assets entsprechend. Private Nutzung des Spiels bedeutet nicht, dass die Inhalte eines öffentlichen Repositories privat sind.

Die vorbereitete Ordnerstruktur darf sinnvoll ergänzt werden:
- legacy/original-game.html — erwarteter Ablageort der alten funktionierenden HTML-Datei; mögliche zusätzliche Begleitdateien in legacy/.
- Newgame1/ — vorhandene Altdateien unangetastet lassen.
- src/engine/, src/player/, src/enemies/, src/animations/, src/gameplay/, src/audio/, src/lighting/, src/story/, src/ui/.
- src/levels/01-vorkuta/ bis src/levels/10-moscow/ gemäß untenstehender Kampagnenreihenfolge.
- assets/models/, assets/textures/, assets/posters/, assets/characters/, assets/sounds/; ergänze assets/branding/, assets/fonts/, assets/animations/, assets/manifests/ und ggf. tools/asset-pipeline/.
- docs/, tests/, .github/workflows/, README.md, index.html.
- Diese Datei: docs/MASTER_PRODUCTION_PROMPT.md — vollständiges verbindliches Briefing. Halte weitere Arbeitsnotizen getrennt davon.

### 2.1 Altes HTML sichern und auswerten
1. Prüfe zuerst, ob legacy/original-game.html und seine Begleitdateien tatsächlich existieren. Erstelle eine Prüfsumme, dokumentiere Dateiname und Stand. Bearbeite die Originaldatei nicht. Falls sie extern referenzierte Assets benötigt, inventarisiere diese und unterstelle nicht, dass sie bereits lokal vorhanden sind.
2. Wenn die Datei vorhanden ist, versuche sie in einer sicheren Testumgebung zu starten, prüfe die ursprüngliche Bedienung, Kartenlogik, Poster-Positionen, Verfolgung, Licht/Schränke und UI. Mache, wenn möglich, Screenshots. Dokumentiere funktionierende und fehlerhafte Komponenten in docs/LEGACY_AUDIT.md.
3. Übernimm nach Prüfung gute, robuste Elemente oder portiere die Funktion. Verwende keinen blind kopierten, möglicherweise kaputten monolithischen Code. Eine modulare Neuentwicklung ist erlaubt, wenn sie fachlich begründet und durch Regressionstests abgesichert ist.
4. Falls das HTML noch fehlt: kennzeichne es ausdrücklich als ausstehend und setze die Entwicklung der neuen Basis fort. Behaupte nicht, eine Datei gelesen oder portiert zu haben, die nicht verfügbar war. Wenn sie später hochgeladen wird, ergänze den Audit und gleiche Features ab.

### 2.2 Vorhandene frühere Assets
Aus früheren Projektphasen sind diese vom Auftraggeber genannten Dateinamen bekannt, sie müssen aber nicht bereits im GitHub-Repository liegen:
- Apt_Frame2.FBX (Wohnblock-Asset).
- MaterialsAndTextures.zip (zugehörige Materialien und Texturen).
- ordinaryMan__.zip (männlicher Alltagscharakter, möglicherweise FBX und mehrere Texturauflösungen).
- Footsteps_in_snow.zip (Schneeschritte).
- boketta-international-logo.* (das Original-Logo, vom Auftraggeber hochzuladen; frühere Originaldateien heißen u. a. logo-boketta-intl. (1).jpeg).
- Weitere historische Poster, Referenzbilder, frühere Godot-/Unity-Projekte und der neue HTML-Prototyp, falls der Auftraggeber sie liefert.

Inventarisiere tatsächlich gelieferte Dateien inklusive Dateiformat, Größe, Lizenz/Erlaubnis und Verarbeitung. Entferne beim Extrahieren von ZIPs AppleDouble-Dateien (._*) und __MACOSX-Metadaten aus dem **verarbeiteten** Assetbestand, ohne die Originale zu verändern. Sichere Extraktion ohne Pfad-Traversal. Aktive FBX-Dateien nicht mit gleichnamigen Metadateien verwechseln. Keine Annahme, dass ein FBX automatisch geriggt oder animiert ist. Prüfe Modelleinheiten, Pivot, UVs, Texturpfade, Bone-Hierarchie und Clips. Absolute Windows-Pfade in Materialien sauber durch portable relative Pfade ersetzen.

### 2.3 Arbeitsweise
- Lege einen nicht-destruktiven Entwicklungsbranch an, z. B. game/v1-production, sofern die Umgebung das unterstützt. Keine Force-Pushes, kein unautorisierter Wechsel der Repository-Sichtbarkeit, keine Löschung bestehender Benutzerdateien.
- Schreibe eine kurze Architekturentscheidung, einen überprüfbaren Meilensteinplan und docs/PRODUCTION_STATUS.md. Beginne dann wirklich mit der Entwicklung; warte nicht nach jeder kleinen Entscheidung auf Rückmeldung.
- Eigenständig entscheiden, wo frei wählbare Details das Ziel sinnvoll unterstützen. Kritische Entscheidungen mit Kosten, privaten Daten, unbekannten Lizenzen oder irreversiblen Aktionen nicht ohne Freigabe umsetzen.
- Verwende vorhandene Cloud-Werkzeuge, CI und deren reale Laufzeitlimits. Es gibt keinen garantierten unbegrenzten Hintergrundlauf. Wenn ein Lauf an sein Ende kommt, committe einen stabilen Zwischenstand, dokumentiere den exakten nächsten Schritt, offene Fehler und verbleibende Tests. Keine erfundenen Erfolge.
- Kein API-Key, keine kostenpflichtige Cloud, keine Paid-Assets oder neue Accounts voraussetzen. Keine Erweiterung kostenpflichtiger Dienste ohne Freigabe. Keine privaten Daten oder Secrets in Git.

## 3. Künstlerische Leitidee

### 3.1 Identität
Titel: **VORKUTA 1976 — THE NINE POSTERS**
Optionaler russischer Titel in der Gestaltung: **ВОРКУТА 1976 — ДЕВЯТЬ ПЛАКАТОВ**
Genre: First-Person Psychological Survival Horror / Exploration / Stealth.
Zeit: 1976, fiktive Handlung in historisch inspirierten Stadtteilen der UdSSR.
Zielgruppe: Spieler, die Spannung, Einsamkeit, Erkundung und glaubwürdige Retro-3D-Welten schätzen. Kein Shooter. Keine Multiplayer-Pflicht, kein Online-Konto.
Spielgefühl: kalt, unbehaglich, nostalgisch, beklemmend, zunehmend stressig. Der Spieler soll aus dem Schutzkreis einer Straßenlaterne in den dunklen Innenhof hineinblicken und zögern, obwohl dort ein Plakat sein könnte.

### 3.2 Visuelle Referenz und Qualitätsziel
Erreiche eine hochwertige, atmosphärisch modern aufbereitete PS2-/frühe PS3-inspirierte Optik: sorgfältige geometrische Silhouetten, detaillierte, glaubwürdige Materialien und ausgewählte Retro-Effekte. Das Spiel darf bewusst wie ein ambitioniertes Horrorspiel der frühen 2000er wirken. Es darf aber nicht wie eine schnell gebaute Szene aus Grundkörpern aussehen. Keine aufdringliche Pixelierung, die die Orientierung zerstört.

Drei Bild-Effekte, die gemeinsam wirken: kalter, entsättigter Umgebungston; warmes, schwaches Fensterlicht; begrenzter Taschenlampenkegel auf glaubwürdigen Beton-, Putz-, Metall- und Schneematerialien. Entwirf Facetten, Türen, Fensterrahmen, Balkone, Dachkanten, Regenrohre und Sockel statt Glattwürfeln. Im Menü, in Intro-Sequenzen und an Schlüsselorten eine sichtbar reichere Detailstufe als in der Ferne.

Gestalte pro Stadt ein individuelles Moodboard, einen Farbplan, eine Silhouettenstudie, eine Karte und eine Asset-Liste. Prüfe historische Fotos oder andere belastbare Quellen soweit Internetzugriff vorhanden. Dokumentiere, was historisch belegt, was nur stilistisch inspiriert und was für das Spiel erfunden ist. Keine modernen Logos, LED-Werbeflächen, SUVs, Glas-Skyscraper oder Gebäude, die nach 1976 entstanden sind, als damalige reale Wahrzeichen darstellen.

### 3.3 Historischer Rahmen und sowjetische Ästhetik
Die Sowjetästhetik soll NICHT zu einer generischen grauen Stadt reduziert werden. Sie ist die unverwechselbare Identität des Spiels. Nutze in jedem Level eine reichhaltige, periodengerechte Kombination aus offiziellen und alltäglichen Motiven:
- Fünfstöckige Chruschtschowkas mit Modulbauweise, Fensterreihen, Balkonen, Treppenhausverglasung, abgenutzten Hauseingängen und rauem Betonsockel; verschiedene plausible Bauvarianten.
- Größere, jüngere Breschnewkas in vielen Städten, nicht einfach durch Höhenstreckung desselben Modells; einzelne repräsentative stalinistische/neoklassizistische Bauten dort, wo sie zum Ort passen.
- Kulturhäuser mit Säulen, Gesimsen, Dreiecksgiebel oder charakteristischer zeittypischer Moderne; Bibliotheken, Kioske, Lebensmittelgeschäfte, Post, Haltestellen, Schulen, Werksbauten.
- Echte oder glaubwürdig modellierte Monumente, Sockel, Reliefs, Lenin-Figuren, Arbeiter- und Bergarbeiterdenkmäler, Gedenkstätten, Obelisken, Sterne, Hammer-und-Sichel-Ornamente, sowjetische Emblemkunst, Mosaike (Fliesen und Reliefbeton) und kyrillische Beschilderung.
- Stalin-Statuen nur dort als historisches Objekt verwenden, wenn eine plausible Grundlage für den konkreten Standort und das Jahr 1976 besteht; sonst z. B. fiktives eingelagertes historisches Relief oder Foto in einem Archiv. Keine flächendeckend frei erfundenen realen Stalin-Denkmäler im Jahr 1976.
- Gebrauchsspuren, Stadtmöbel, typische Limonaden-/Sodawasserautomaten, Sitzbänke, alte Telefonzellen, Papieranschläge, graulackierte Schaltschränke, Briefkästen, Metallzäune, Spielplätze, Schneeschaufeln, Heizungsrohre, klassische Ampeln und glaubwürdige Fahrzeuge.
- Stoff-, Putz-, Metall-, Ziegel-, Stein- und Betonoberflächen mit subtiler Variation; Reliefornamente, tatsächliche dreidimensionale Statuen oder sorgfältig gestaltete historische Darstellung, keine Statue aus vier neutralen Quadern.
- Realistische Platzierung: ein großer Platz mit repräsentativem Denkmal und Fahnenmasten, daneben Kulturhaus, Geschäfte, Verkehrsverbindung; kleinere Mosaike an Schulen und Fabriken; Plakate an Wänden, Anschlagtafeln und in Hauseingängen.

Historische Zeichen und Propagandamaterial dienen hier ausschließlich dem Zeitkolorit, der fiktiven Handlung und Umgebungserzählung. Das Spiel bleibt eigenständig und betreibt keine reale politische Werbung. Verwende echte historische Archivmaterialien nur mit nachweisbarer Nutzungsmöglichkeit für diese Art der Verteilung. Auch private Spielabsicht ist keine generelle Freigabe für fremde Assets; das Repo kann öffentlich sein. Sicherheits- und Rechtefragen dokumentieren.

### 3.4 Level-Design-Regel
Kein kariertes Blatt mit zwanzig rechtwinklig kreuzenden Straßen. Plane handgefertigte Mikrobezirke, Courtyards, Abkürzungen, schmale Durchgänge, Abzweige, Sackgassen mit Spielnutzen, Parkstreifen, Platzraum und konkrete Sichtachsen. Der Weg zum nächsten Poster soll aus einer Kombination aus Karte, Orientierung an Architektur und persönlicher Erkundung erschlossen werden.

Glaubwürdigkeit statt Größe um jeden Preis. Ein 200–350 m großer individuell ausgearbeiteter Spielraum ist als Startwert sinnvoller als ein endloser leerer Quadratkilometer. Werte pro Kapitel nach Playtest ändern. Randbebauung und Silhouetten erzeugen Tiefe ohne unpassierbares Leeregefühl. Kartenränder durch plausible Zäune, geschlossene Straßen, Industriegrenzen, Bahntrassen, Wasser oder bauliche Grenzen definieren. Keine unsichtbaren Wände mitten im sichtbaren Gehweg.

Alle wichtigen Stellen müssen gut erreichbar sein. Jedes Level bietet mindestens zwei tatsächlich betretbare Innenraumzonen, mehrere Schränke in nachvollziehbaren Fluchtwegen, ausreichende Sicht- und Hörhinweise sowie deutlich voneinander unterscheidbare Landmarken. Der Weg zwischen den Sammelzielen darf nicht aus 60 Sekunden leerem Geradeauslaufen bestehen. Platziere mindestens 2–3 Poster in Innenräumen oder am Übergang von Innen- und Außenraum pro Level; passe die genaue Aufteilung an den Charakter des Stadtteils an.

## 4. Fiktive Geschichte und Kampagnendramaturgie

### Ausgangspunkt
Der Spieler ist kein Soldat, kein Supersportler und kein Actionheld, sondern ein gewöhnlicher sowjetischer Bürger, z. B. ein Arbeiter mit winterlicher Jacke, schlichten Hosen, Mütze und Arbeitsschuhen. Für die Kampagne kann ein Name wie Alexei als Arbeitstitel dienen; er bleibt eine fiktive Person. Eine unerklärliche nächtliche Radiosendung berichtet von neun verschwundenen Anschlägen. Anstatt einer leeren Stadt findet er normale Wohnviertel, in denen einzelne Fenster noch leuchten, aber es ist niemand unterwegs. Uhren scheinen stillzustehen, Geräusche wiederholen sich, eine patrouillierende Gestalt scheint an keinem Ort zufällig aufzutauchen.

### Struktur
Die neun Plakate sind nicht bloß eine beliebige Sammelwährung, sondern bilden pro Kapitel einen zusammenhängenden visuellen Hinweis. Die Plakate können historische Motive tragen; ein separates, fiktives Notiz- oder Audiologsystem ordnet sie dem Mysterium zu. Keine erfundenen Behauptungen über echte Opfer, staatliche Akten oder reale Ereignisse als Wahrheit ausgeben.

Nach dem neunten Plakat öffnet sich ein Ausweg (Bahnhof, Werktor, Hafenpassage, Archivzugang o. Ä.); der Spieler muss diesen selbst erreichen. Übergangssequenzen nutzen eine Landkarte, Zuggeräusche, Radioschnipsel und kurze Orts-/Datumseinblendung als erzählerische Brücke. Die Kampagne muss nicht behaupten, alles geschehe in derselben Nacht; Zeit und Reisen können erzählerisch gerafft oder als rätselhafte Wiederholung inszeniert werden. Halte die Handlung bewusst surreal und lässt die Ursache lange offen.

Die fiktive Milizfigur ist eine wiederkehrende, unheimliche Verfolgergestalt, keine Darstellung aller realen damaligen Polizisten. Es ist möglich, dass der Spieler immer demselben Schatten begegnet, obwohl sich die Städte verändern. Der Horror entsteht aus Wiederholung, Entfernung, akustischer Erwartung und der Frage, ob der nächste sichere Raum wirklich sicher ist.

Finale in Moskau: Die bisherigen Hinweise laufen in einem begehbaren Ort zusammen. Alle neun letzten Plakate werden zum Abschluss benötigt. Finale Verfolgung, anschließende Auflösung in einer kurzen originalen Sequenz, Endbildschirm und Credits. Das Ende darf offen, aber nicht einfach abrupt sein. Es soll sich wie der Abschluss einer Kampagne anfühlen.

Keine Verpflichtung zu langen Zwischensequenzen. In der Cloud realisierbare Echtzeit-Kamerafahrten, Untertitel, Umgebungsdetails, Radiofilter und Originaltexte haben Vorrang. Kapitelziel: grob 15–25 Minuten für einen Erstspieler auf Standard ohne häufige Tode (gesamte Kampagne etwa 2,5–4 Stunden als Zielwert, nicht als Garantie). Teste und tune tatsächliche Dauer. Nach jeder abgeschlossenen Stadt wird der Fortschritt gespeichert; abgeschlossene Kapitel sind später erneut spielbar.


## 5. Die zehn Kapitel — verbindliche Game Design Bible

Alle Ortsnamen und Einrichtungen sind zeitlich plausibel zu wählen und vor Einsatz historischer Vorbilder zu prüfen. Nachfolgende Detailentwürfe beschreiben spielerische, fiktive Mikrobezirke, keine behauptete 1:1-Rekonstruktion. Die tatsächliche Straßenführung bleibt künstlerisch gestaltet. Die Kapitelnummern und Hauptorte sind gemäß der vorbereiteten Projektstruktur fix. Verwende die historischen Ortsnamen auf Schildern. Die folgenden neun Posterstandorte sind jeweils drei handgeplante Gruppen; konkrete Wand, Höhe, Raum, Zugangsweg und Poster-ID werden in der Leveldatei festgelegt.

### 01 — ВОРКУТА / Vorkuta: „Die verstummte Schicht“
Ordner: src/levels/01-vorkuta/. Leitbild: eingeschneite Bergarbeiterstadt, kurz vor Mitternacht; grauschwarzer Himmel, stetiger dichter Schneefall, keine Blizzard-Wand. Sichtweite als Startwert etwa 18–30 m für klare Nahsicht und darüber gestaffelter Nebel. Fassaden und leuchtende Fenster dürfen weiter hinten als Silhouetten erkennbar bleiben. Außen: frostiges Blau/Grau; warmes, schwaches Fensterlicht. Wind, Schnee unter Schuhen, fernes metallisches Dröhnen und einzelne Sirenenechos.

Architektur: zentraler großer Wohnhof mit unterschiedlichen fünfgeschossigen Chruschtschowkas, Nebenhöfe, versetzte Blockstellung, eine schräge Zufahrt, mehrere schneeverwehte Pfade. Höhere Breschnewka-Silhouette als Orientierung, Kulturhaus mit gelblich-weißer klassischer Front, Bergarbeiterrelief, Obelisk auf kleinem Platz, zeittypische Lenin-Figur oder historisch inspirierte Gedenkkunst. Sowjetische Sterne, Mosaike, Banner, Limonadenautomat, Briefkästen. Schneehaufen und niedrige Geländeunebenheiten natürlich modellieren, keine weißen flachen Teppiche auf roter Straße. Mindestens zwei begehbare Blockeingänge mit Treppenaufgang und Flur; Kulturhaus-Foyer als dritter Innenraum.

Spawn: der Spieler steht vor oder in seinem Hauseingang, sieht beim Intro den eigenen winterlich gekleideten Charakter in einer kurzen Orbit-Kamerafahrt. Kamera fährt fließend zu seinen Augen; anschließend bewegt er sich selbst. Lernweg: Licht an/aus, erstes Poster finden, Karte aufmachen, Schritte hören. Hauptorientierung: gelblich leuchtendes Fensterband des Spawnblocks, roter Stern bzw. Obelisk in der Mitte und hoher Block am Horizont.

Posterstandorte:
- P1 am schwarzen Brett im Spawn-Treppenhaus; P2 an der niedrigen Außenwand neben dem Obelisken (nicht im Schnee); P3 an der Rückwand des Milch-/Lebensmittelkiosks im Nachbarhof.
- P4 in einem zweiten Blockflur hinter ehrlicher, funktionierender Eingangstür; P5 innen im Foyer am Kulturhaus-Mosaik; P6 an der Werksarbeitsanzeige an einer schrägen Nebenstraße.
- P7 auf einer Anschlagtafel am Heizungsrohr-Durchgang; P8 an der Rückwand einer zugänglichen Hausmeisterkammer; P9 an der Wand des Bahnhofs-/Schichtbusterminals im äußersten, zunehmend bedrohlichen Areal.
Schränke: neben den Blockeingängen, hinter einem windgeschützten Gebäudewinkel, im Foyer und am Werktor. Platziere sie so, dass mehrere Fluchtentscheidungen möglich sind. Finale: nach 9/9 durch den freigeschalteten Terminal-Ausgang in eine kurze Übergangssequenz. Vorkuta ist das Qualitätsmaß aller weiteren Kapitel. Wenn nicht fertig, keine aufgeblähten Kopien in neun weiteren Städten.

### 02 — НОРИЛЬСК / Norilsk: „Die Schornsteine“
Ordner: src/levels/02-norilsk/. Leitbild: arktische Industriestadt, stärker industriell geprägt als Vorkuta. Schneestaub und metallischer Dunst, rauchige Schornsteinsilhouetten, rostige Rohrleitungen, amberfarbene Werklichter auf kaltem Beton. Keine moderne Industrie- oder Warnbeschilderung.
Architektur: dicht blockierte Arbeiterquartiere mit Verbindungspfaden und Leitungskorridoren, versetzte Höfe, Industriehallenvorfeld, Werkskulturhaus, Werkspforte, eine Skulptur der Industriearbeit und eine Wand mit historischen Mosaikmotiven. Mindestens eine begehbare Pförtnerloge und ein begehbarer Wartungs-/Werkstattbereich. Start vor einer schwach beleuchteten Kantine.
Poster: P1 Kantinenflur, P2 Arbeiterehrentafel am Werksplatz, P3 Hauswand neben Wohnhof; P4 Pförtnerloge, P5 Werkstatt-Anschlagtafel, P6 Kulturhaus-Seiteneingang; P7 im überdachten Rohrgang, P8 in einem kleinen Umkleideraum, P9 am Ausgangsportal des stärkeren Industrieareals.
Eigenmechanik: periodisches, vorher akustisch angekündigtes Werkslicht wechselt deterministisch zwischen helleren und dunkleren Wegabschnitten. Kein erzwungener Dauer-Blackout; Spieler kann den Rhythmus lesen. Verfolger wird im Rohrgang durch hörbare metallische Schritte angekündigt. Schränke in Umkleiden, Innenhöfen und Pförtnerbereich. Finale: das äußere Werktor.

### 03 — МУРМАНСК / Murmansk: „Das Hafenlicht“
Ordner: src/levels/03-murmansk/. Leitbild: winterliche Hafenstadt am Hang; kalte Meerluft, feuchter Nebel, diffuses Hafenlicht, Wind am Wasser, Schiffe und Kräne als Silhouetten, keine tatsächliche Hafenreplik. Wasser als sichere World Boundary mit plausibler Barriere.
Architektur: terrassierte, ansteigende Wege, Treppen und Höfe, Hafenschuppen, Bus-/Trolleybushaltestelle, Hausflure, kleine Seefahrer-Gedenkstätte und Relief oder passende, zeitlich überprüfte Denkmalreferenz. Blick von erhöhtem Wohnbereich auf Hafen. Start am oberen Treppenabsatz.
Poster: P1 am Wohnblockportal; P2 an einer Haltestellentafel; P3 an der niedrigen Mauer des Gedenkplatzes; P4 in einem Schuppenbüro; P5 in einem Blockflur am Hang; P6 neben dem Seefahrerkulturhaus; P7 am Fuß einer beleuchteten Treppe; P8 im Inneren einer kleinen Hafenkantine; P9 an der Wand der zugänglichen Abfertigungsstelle.
Eigenmechanik: Höhenunterschiede und Treppen schaffen alternative Routen, ohne die Karte unlesbar zu machen. Nebelhorn ist Umgebung, nicht zuverlässig das Gegnerwarnsignal; dessen eigenes akustisches Thema bleibt klar unterscheidbar. Schränke an Treppenpodesten und Hafenschuppen. Finale: freigegebene Hafenpassage.

### 04 — ЛЕНИНГРАД / Leningrad: „Das Echo der Fassaden“
Ordner: src/levels/04-leningrad/. Leitbild: feuchte spätherbstliche Nacht, gedämpfte gelbe Laternen, spiegelnde Wasserflächen, dunkle historische Fassaden, Durchfahrten und Höfe. Statt überall Schneemodulen mehr Stein, Putz und nasser Asphalt. Nicht bloß Vorkuta mit Regen.
Architektur: geschlossene Straßenfronten, breite repräsentative Achse mit Steinornamenten, kleine Plätze, Innenhöfe mit Durchgängen, Kanalrand mit Geländer, Straßenbahn-/Trolleybusdetails. Eine historisch passende kulturelle Fassade und sowjetische Ehren-/Gedenktafel, zeittypische Mosaik- oder Emblemkunst, klassische Buch- und Lebensmittelgeschäfte. Mindestens drei betretbare Innenzonen: Treppenhaus, Hausdurchgang/Foyer, kleiner Bücherladen oder Leseraum. Keine moderne Stadtsilhouette.
Poster: P1 im Hausdurchgang; P2 an einer Tram-Haltestelle; P3 an der Kulturfassade; P4 auf einer Pinnwand im Treppenhaus; P5 im Leseraum; P6 an der Hofmauer eines kommunalen Gebäudes; P7 am Kanalufer an einer sicheren, zugänglichen Anschlagtafel; P8 im kleinen Archivraum; P9 an der Bahnhofswand.
Eigenmechanik: Innenhöfe und verwinkelte Durchgänge brechen Sichtlinien; Schritte hallen hörbar zwischen Gebäuden. Fluchtwege sind enger, aber durch Abzweige fair. Schränke im Hofservicebereich, Foyer und kleinen Innenräumen, sichtbar im Taschenlampenkegel. Finale: Durchgang zum nächtlichen Bahnsteig.

### 05 — ВОЛГОГРАД / Wolgograd: „Das Denkmal im Dunst“
Ordner: src/levels/05-volgograd/. Leitbild: weiträumigere repräsentative Stadtplanung, verwitterte Sand-/Steintöne und nächtlicher Dunst, mächtige, respektvoll inszenierte Gedenkarchitektur, weite Sichtachsen, dunkle Nebenwege. Verwende passende historische Vorbilder, z. B. eine zeitlich recherchierte Silhouette der Mutter-Heimat-Gedenkanlage aus der Distanz, wenn korrekt modellierbar. Der begehbare Horror-Abschnitt ist ein fiktives angrenzendes Viertel; echte Gedenkorte nicht als reißerische Verfolgungsarena missbrauchen.
Architektur: boulevardartige Achse, Wohnblöcke, Parkanlage, steinernes Kulturhaus, Stützmauern, passende Arbeiter-/Gedenkreliefs, Plätze mit Fahnenmasten und Sternmotiven. Indoor: Kulturhaus-Foyer, begehbarer Pförtnerbereich, Blockflur. Start in einem kleinen Parkpavillon nahe dem Wohngebiet.
Poster: P1 Pavillon-Aushang; P2 am Wohnblockeingang; P3 an einer Stadtteil-Anschlagtafel am Platz; P4 im Kulturhaus-Foyer; P5 im Pförtnerraum; P6 an der Parkservicewand; P7 an einer Bushaltestelle hinter der Stützmauer; P8 im Blockflur; P9 am Stadtteilarchiv.
Eigenmechanik: größere offene Sichtachsen exponieren den Spieler; Wege über Alleen, Mauern und Höfe bieten alternative Deckung. Die weit entfernte Figur unter einer Laterne wird häufiger als Silhouette sichtbar. Finale: Zugang zum Archiv und anschließender Ortswechsel.

### 06 — СВЕРДЛОВСК / Swerdlowsk: „Die zweite Schicht“
Ordner: src/levels/06-sverdlovsk/. Ortsname im Jahr 1976 Swerdlowsk, nicht auf modernen Schildern Jekaterinburg. Leitbild: Ural-Industrie, Nieselregen oder Graupel, große Werksfassaden zwischen konstruktivistisch inspirierter und späterer sowjetischer Architektur. Leises Maschinenbrummen und Licht von Werkstatttoren.
Architektur: Arbeiterwohngebiet mit diagonaler Straße, Fabrikhofgrenze, verwinkelte Werksnebengebäude, charakteristische Kulturhausfront und industrielle Ehrenwand. Recherchiere architektonisch typische lokale Elemente; gestalte einen glaubwürdigen 1976-Mikrobezirk statt identischer Plattenbauten. Start am Ausgang eines Wohnheims; Halle, Sozialraum und Hausflur als tatsächlich begehbare Räume.
Poster: P1 Wohnheim-Flur; P2 an der Werkskulturhauswand; P3 am schmalen Eckladen; P4 in der Werkhalle am Schwarzen Brett; P5 in einem Sozialraum; P6 am Straßenbahnwartehäuschen; P7 am Heizungsunterstand; P8 im Verwaltungsflur; P9 an der Ausgangspforte.
Eigenmechanik: innerhalb bestimmter Gebäude werden Schritte des Spielers und des Gegners durch Materialwechsel (Beton/Metall/Linoleum) stark unterscheidbar. Türen und Korridore bieten Sichtunterbrechung, sind aber physisch solide. Finale: Werkstor.

### 07 — НОВОСИБИРСК / Nowosibirsk: „Die stille Magistrale“
Ordner: src/levels/07-novosibirsk/. Leitbild: weites sibirisches Stadtviertel, klarere kalte Nacht, breitere Magistrale, geometrische öffentliche Bauten, frostig blaue Schatten und beleuchtete Kulturfassaden. Ein historisch recherchiertes Opern-/Theatermotiv oder eine glaubwürdige fiktive Kulturarchitektur als zentrale Silhouette.
Architektur: mehrere Wohnhöfe, Platz mit skulpturalem Ensemble, Bibliotheks-/Theaternebenbau, unterführter, begehbarer Fußgängerweg, Busbahnhofbereich. Höhere Wohnblocks, kleiner Park, Posteranschlagstellen in Kugelfang-/Windschutzbereichen. Start am Seitenportal des Kulturbaus.
Poster: P1 Foyer-Infotafel; P2 am zentralen Platz nahe der Statue; P3 an der Hausfassade des Wohnhofs; P4 in der Unterführung an einer Wandtafel; P5 im Bibliotheksvorraum; P6 an der Bushaltestelle; P7 im zweiten Wohnblock-Eingang; P8 an der Mauer des kleinen Parks; P9 bei der Fernbus-/Bahnhofspassage.
Eigenmechanik: die Magistrale teilt die Karte in zwei miteinander verbundene Bezirke. Sichere Querungsmöglichkeiten (Unterführung und oberirdischer Weg) sind auf der Karte ersichtlich. Noch ein Sichtlinienbruch, keine künstliche Maze-Sackgasse. Finale am Verkehrsgebäude.

### 08 — МАГАДАН / Magadan: „An der letzten Laterne“
Ordner: src/levels/08-magadan/. Leitbild: abgelegene, windige Küstenstadt mit ansteigenden Wegen, Schnee-/Regenschauern, dunklen Hangsilhouetten; warmes Glühlampenlicht an einzelnen Häusern, große Leere außerhalb des Spielraums. Keine später errichteten bekannten Denkmäler als angeblich reale 1976er Objekte. Lokale Vergangenheit nicht als billige Schockkulisse ausnutzen.
Architektur: kleinere Wohnkomplexe, Schuppen, eine Kulturhaus-/Verwaltungsfront, zeittypisches Denkmal oder fiktives Arbeiterrelief, niedrige Hafen-/Lagerzonen, schräger Hauptweg, kleine Plätze zwischen Häusern. Start bei einer beleuchteten Bushaltestelle. Innenräume: Wohnhausflur, Depot, Kultur-/Gemeinderaum.
Poster: P1 am Haltestellen-Aushang; P2 an der Wand des Kulturhauses; P3 am Wohnblockeingang; P4 im Depot; P5 im Gemeindefoyer; P6 an einem Windschutzzaun mit Anschlagtafel; P7 im Blockflur; P8 am kleinen Lagerbüro; P9 neben der geöffneten Ausfahrtsstation.
Eigenmechanik: sichere Orientierungsinseln aus kleinen Lampen bei niedrigerer Fernsicht; zwischen zwei Lampen hören Spieler Wind und Schritte. Lampen dürfen in klar angekündigten Momenten flackern. Keine plötzlich unspielbare Stockdunkelheit. Schränke auch an kleinen Servicegebäuden. Finale: Ausfahrtsstraße.

### 09 — ВЛАДИВОСТОК / Wladiwostok: „Der Nebel über der Bucht“
Ordner: src/levels/09-vladivostok/. Leitbild: steile Küstenstraßen, nächtlicher maritimer Nebel, feuchte Steinstufen, Hafenarbeiterquartiere, dunkle Buchtsilhouette, wechselnde Ebenen. Keine modernen Brücken oder Skylines, die 1976 dort nicht existierten.
Architektur: stufige Wohnhöfe, ältere Stein-/Putzbauten und Plattenwohnbauten, Treppen, Geländer, Hafenmagazin, Hangstraßen, Seefahrer-/Arbeiterdenkmal, sowjetische Reliefs und Mosaike. Start in einer Hangstraße im oberen Bezirk. Innenraum: Hausdurchgang, Hafenbüro, Serviceflur.
Poster: P1 an der oberen Wohnhofwand; P2 am Weg zur Gedenkstelle; P3 an der Haltestelle; P4 im Hausdurchgang; P5 im Hafenbüro; P6 an der Seitenwand einer Lagerhalle; P7 am Treppenpodest mit Tafel; P8 im Serviceflur; P9 an der unteren Hafenabfahrt.
Eigenmechanik: vertikale Navigation mit klaren Treppen- und Rampensymbolen auf der 2D-Karte; mehrere Höhen dürfen sich in Kartenmarkern nicht überlagern. Verfolger nutzt echte Wege, nicht teleportierend durch die Hangmauer. Finale: Zugang zur Hafenausfahrt.

### 10 — МОСКВА / Moskau: „Der letzte Anschlag“
Ordner: src/levels/10-moscow/. Leitbild: Finale in der Hauptstadt, dunkelrotes und goldenes Licht an repräsentativen Bauwerken, mächtige neoklassizistische und sowjetische Silhouetten, kalte Nacht, dichter Dunst und rote Sternmotive. Erkennbare historisch passende Skylineelemente wie Stalin-Hochhaus-Silhouetten und Moskauer Stadtarchitektur, sofern Recherche und Assetqualität es ermöglichen. Kein Moskau-City der Gegenwart. Keine exakte Rekonstruktion staatlicher Sicherheitsbereiche. Die Spielkarte ist ein fiktiver Stadtbezirk mit einem Archivgebäude als Hauptziel.
Architektur: repräsentatives Ensemble mit Säulen, Gesimsen und Mosaiken, hochgezogene Wohnfassaden, Platz mit Lenin- oder Arbeiterdenkmal, klassischer Metroeingang als gestaltete Landmarke, Blockinnenhöfe, überwölbte Durchgänge, Archiv-Foyer und Bürogang. Start in einem Wohnhof nahe dem Boulevard. Innenräume etwas größer als in vorherigen Kapiteln, trotzdem klar strukturiert.
Poster: P1 am Hauseingang; P2 an der Anschlagtafel am Denkmalplatz; P3 am Metro-/Verkehrseingang; P4 an der Foyerwand des Kulturgebäudes; P5 im zweiten Wohnhaus-Flur; P6 in einem begehbaren öffentlichen Untergang; P7 im Archivvorraum; P8 im Aktenraum; P9 an der letzten Archivwand als erzählerischer Höhepunkt.
Eigenmechanik: nach 9/9 finale, klar lesbare Fluchtphase durch eine freigegebene Route, bei der Spieler Schrank, Lichtstun und Wegalternativen sinnvoll nutzen kann. Gegner ist am stärksten, aber nicht allwissend oder unfair. Nach Erreichen des Ausgangs löst sich das Mysterium in einer stilvollen kurzen Schlusssequenz. Kampagnenabschluss, Ergebnis, kompletter Abspann mit Original-Credits und Asset-Attributionen.

### Gemeinsame Produktionsanforderung pro Kapitel
Erstelle für jedes Kapitel maschinenlesbare Leveldaten und einen kurzen Levelsteckbrief in seiner Ordnerstruktur: Spawn, Laufwege, Begrenzungen, Gebäude, Türen, Innenräume, Navigation, neun stabile Poster-IDs mit Wandanker, Schrank-IDs, sichere Verfolger-Spawnpunkte, Ausgang, Lichtprofil, Materialpalette, Wetter, Audio, Ein-/Ausgangstext, Map-Beschriftung und Tests. Plane je einen einzigartigen Hauptlandmarkenblick, eine Innenraumansicht und eine Verfolgungsszene. Zeige in Screenshots, dass sich die Kapitel wirklich unterscheiden. Reuse modularer Bausätze ist erwünscht, aber nur mit lokaler Variation, passender Geometrie, Material und Atmosphäre.

---

## 6. Kernspielmechanik — präzise Funktionsanforderungen

### 6.1 Spieler, Kontrolle und Kamera
- Standard-First-Person ohne Schwimmen der Kamera. Körperliche Höhe ca. 1,70–1,80 m als Startwert; Character-Collider als Kapsel, plausible Bodenhaftung, kontrollierte kleine Stufen, keine Passage durch Mauern. Normaler Bürger mit glaubwürdiger Schrittlänge.
- WASD und optional Pfeiltasten für Bewegung, Maus für Blick, Shift für Sprint, E für kontextuelle Interaktion, F für Taschenlampe, M für Karte, Esc für Pause. C/Ctrl optional zum Ducken nur bei sinnvoller Mechanik. Vermeide Konflikte mit Browser-Shortcuts. Einblendung der tatsächlich gebundenen Tasten.
- E ist bei erreichtem, aktiv fokussiertem Objekt die Interaktion (Poster, Tür, Schrank). Gibt es kein interaktives Ziel, öffnet E das kleine Inventar; E schließt es wieder. Ein sichtbarer Prompt zeigt die Priorität. Zusätzlich optional I als unabhängige Inventartaste und frei konfigurierbare Belegung. M darf niemals wieder Interaktion sein.
- Bewegungsgefühl als Startparameter: Gehen ~2,7–3,2 m/s, Sprint ~4,1–4,7 m/s, kurze Beschleunigung und Abbremsung. Passe nach Weglängen und KI-Tests an. Sprint ist keine Supergeschwindigkeit. Optionale Ausdauer mit großzügiger Erholung, keine endlose Erschöpfungsspirale; auf Standard müssen Flucht und Orientierung möglich bleiben.
- Kamera bewegt sich leicht in glaubwürdigem Schrittrhythmus. Kein dauerndes Wackeln; Head Bob, FOV und Bewegungseffekte separat einstellbar. FOV voreinstellen ca. 75° horizontal/vertikal eindeutig dokumentieren; tatsächlichen Blickwinkel anhand Engine testen. Sichtbegrenzung kommt vor allem aus Nebel und Licht, nicht aus gefährlich engem FOV. Maus-Sensitivität, invertierte Blickachse, Controller-Sensitivität, Deadzone.
- Beim Blick auf den Boden sind Hände, Ärmel, Oberkörper/Beine passend sichtbar. In der rechten Hand eine echte erkennbare Taschenlampe mit korrektem Beam-Offset; beim Laufen dezenter Sway, bei Sprint passender Armbewegung. Kein riesiger viereckiger Platzhalter, keine in die Kamera clippenden Arme. Verwende ein First-Person-Viewmodel und ein zum selben Character passendes Weltmodell oder eine robuste Full-Body-Lösung. Sorge für passende Schatten und verdecke den Kopf im FPS-Renderer, nicht beim Intro.
- Intro zu Beginn des ersten Kapitels: 4–8 Sekunden sauber inszenierte Orbit-Kamera um einen tatsächlichen Bürger in historisch inspirierter Winterkleidung, Fokus auf Körper, kurzer Blick auf Innenhof und Wohnfassade, dann gleitet die Kamera physisch zu den Augen statt ins Nichts. Beschleunigung easing, Kollisionsschutz. Einmalig, jederzeit überspringbar. Weitere Kapitel kurze passende Intros; Wiederholung bei Restart standardmäßig überspringen.
- Alle Eingaben frameunabhängig, saubere Zeitintegration, Fokusverlust deaktiviert Eingaben. Keine klemmenden Tasten bei Alt-Tab. Begrenze delta-time-Spikes. Audio und Spielzustand bei Browser-Tabwechsel sauber behandeln.

### 6.2 Gamepad und Mobilbedienung
Implementiere einen zentralen Input-Manager als Abstraktion aus Actions statt direkt an Gameplay gekoppelter Tastencodes. Nutze die Web Gamepad API, prüfe aktuelle Browserunterstützung in der tatsächlichen Umgebung. Unterstütze übliche standardisierte Xbox-/PlayStation-Layouts, wenn vom Browser gemappt. Hotplug, Disconnect, Drift-Deadzone, Tastenflanken, Menüfokus und Sensitivität.

Vorgeschlagene Pad-Belegung (änderbar): linker Stick Bewegung, rechter Stick Blick; L3 oder RB Sprint; A/Kreuz kontextuelle Interaktion; X/Quadrat Taschenlampe; Y/Dreieck Inventar; View/Share oder D-Pad hoch Karte; Menu/Options Pause; B/Kreis schließen/zurück. Zeige dynamisch Tastatur- oder Gamepad-Hinweise. Menüs per D-Pad und Stick, Bestätigen und Zurück bedienbar, kein Mauszwang. Vibration nur optional und nur, wenn das Gerät bzw. der Browser sie tatsächlich unterstützt. Keine falsche Garantie für jedes Hardwaremodell.

Mobil als Zusatz: Touch-Joysticks, horizontale Ausrichtung, große Buttons für Interaktion, Licht, Karte und Pause; sensible Kamera, dynamisch reduzierte Renderqualität. Wenn mobile Steuerung zunächst nicht hinreichend performant ist, liefere zuerst eine vollständig funktionierende Mac-/Desktop-Browserfassung und dokumentiere den tatsächlichen Mobilstatus. Keine App-Pflicht.

### 6.3 Neun Poster und Kartenlogik — kritischer Kern
Jedes Kapitel besitzt exakt neun verschiedene echte Posterobjekte. Jedes trägt eine stabile ID (z. B. l01-p01), eindeutige historische oder klar als fiktiv gekennzeichnete Grafik, gültigen Wandanker, Position, Orientierung, Größe, Markierung auf der Karte, Status und kurze Archivbeschreibung.
- Poster nicht als gelbe/leuchtende Vierecke, freischwebende Gegenstände, im Boden versunkene Flächen oder auf der falschen Wandseite. Plane echte Aushänge an Wänden, Tafeln und Gebäudeeingängen. Achte auf Ecken und sauberen Decal-Abstand ohne Z-Fighting. Im Taschenlampenkegel muss Motiv erkennbar werden.
- Ein Poster lässt sich nur aus sinnvoller Entfernung und bei tatsächlichem Blickkontakt auswählen. Kein Einsammeln durch eine Wand. Dezenter Interaktionshinweis, Titel und 1-Sekunden-Papier-/Archiv-Sound. Nach Sammlung wird die Wandgrafik entfernt oder als klar eingesammelt visualisiert; Zähler exakt +1, kein mehrfacher Zählfehler.
- Kartengruppe 1: P01–P03 sichtbar von Spielstart bis alle drei gesammelt sind.
- Kartengruppe 2: Sobald alle drei IDs der ersten Gruppe gesammelt wurden, erscheinen unmittelbar P04–P06. Marker der eingesammelten Gruppe verschwinden.
- Kartengruppe 3: Sobald diese drei IDs gesammelt sind, erscheinen P07–P09. Nach sämtlichen neun IDs wird der Ausgang hervorgehoben.
- Um ausgerechnet den früher beobachteten Fehler „nur die ersten drei sichtbar“ zu verhindern, definiere dieses Verhalten in einer reinen, unit-testbaren Funktion aus actualCollectedIds und aktueller Levelkonfiguration. Kein nur beim Start gezeichneter Marker-Layer, kein hartcodierter Zustand. UI aktualisiert on collect, on map open, on load und on reset.
- Standardregel: Nur Plakate der gegenwärtig freigeschalteten Gruppe sind sammelbar. Wird ein späteres Poster früh gefunden, ist es als normales Wandmotiv sichtbar; ein dezenter Hinweis erklärt, dass dieser Abschnitt noch nicht aktiv ist. Nach Freischaltung eindeutiger Marker. Optional später eine alternative Freisuch-Variante nur mit eigens getesteter ID-basierter Logik. Nie durch vorzeitiges Einsammeln den Fortschritt blockieren.
- Alle aktiven Plakate können innerhalb ihrer Gruppe in beliebiger Reihenfolge gesammelt werden. Karte zeigt noch NICHT alle neun auf einmal. Gegner eskaliert nach der Zahl tatsächlich gesammelter IDs.
- 9/9 reicht nicht für automatische Teleportation in die nächste Stadt: der Fluchtpunkt wird freigeschaltet, der Spieler muss sicher ankommen. Kein Gegner-Spawning direkt im Ausgang. Das Kapitel ist erst danach abgeschlossen.

### 6.4 Die Karte — M, in Bewegung nutzbar
Die Map ist eine stilisierte 2D-Draufsicht, inspiriert von einer handgezeichneten Papier-/Stadtkarte; keine Kopie eines anderen Spiel-UI. Cremegraues Rasterpapier, dunkle Gebäudekonturen, Wege in zurückhaltendem Farbton, kyrillische Beschriftung, roter Stern als zentraler Landmarkenmarker und eindeutig unterscheidbare rote Kreise/Punkte für aktive Poster. Spieler hat einen hellen Pfeil samt Live-Richtung, Indoor-Markierung oder Etageninfo. Typographie lesbar, keine Fantasie-Kyrillisch-Buchstaben.
- M öffnet und schließt die Karte. **Während sie offen ist, kann der Spieler weiterlaufen und sich umsehen; die Spielwelt und der Gegner laufen weiter.** Dies ist ausdrücklich eine Korrektur des früheren Entwurfs, in dem Laufen gesperrt war.
- Karte darf den gesamten Sichtbereich nicht dauerhaft verdecken. Eine in der Hand gehaltene/offene Papierkarten-Anmutung oder halbseitige Overlay-Karte mit sichtbarer Umgebung ist ideal. Mausblick/Pointer Lock bleibt soweit Browser möglich aktiv; keine Mausfalle. Optional Zoom/Faltansicht mit Wheel/Pad, aber nicht zwingend.
- Spielerposition wird in Echtzeit aus der Game-World-Transform berechnet, gleiche Achsen, Skalierung, Offset und Orientierung wie Gebäudeflächen. Map entsteht aus der **gleichen** Levelgeometrie-/Platzierungsdatenquelle wie die 3D-Welt. Keine manuell verschobene, veraltete Zeichnung.
- Legende oben oder unten: «КАРТА РАЙОНА» (Stadtteilkarte), «Вы» (Du), «Плакат» (Plakat), «Ориентир» (Landmarke), «Выход» (Ausgang); übersetzte Legende oder lokalisierte Tooltips je nach Sprache. Poster und Landmarken auch unabhängig von Farbe durch Form/Symbol unterscheidbar.
- Keine automatische perfekte GPS-Route, kein dauerhafter Gegner-Tracker. Auf leichtem Modus darf eine optionale Wegandeutung helfen. Im Standardmodus genügend Orientierung, ohne Horror zu ruinieren.
- Teste Öffnen vor und nach jedem Poster, ohne Schließen bei 3 und bei 6, nach Restart, nach Laden, mit Pad, mit anderer Auflösung, während Verfolgung und beim Betreten von Innenräumen. Kein Marker darf außerhalb des tatsächlichen erreichbaren Bereichs liegen.


### 6.5 Taschenlampe und Stun
Das Licht ist essentiell: Orientierung, Lesen von Plakaten, Erkennen von Hindernissen, Ausweichen und kurze gezielte Abwehr. Die Taschenlampe ist ein sichtbarer 3D-Gegenstand in der Hand, nicht nur ein heller Kreis auf dem Bildschirm. Kegel mit weicher Kante, Hotspot, realem Falloff, Schatten in der Nähe und zurückhaltender Volumetrik. Normale Nutzung per F/Pad-Lichttaste an/aus. Der Spieler kann ohne Lampe laufen, aber schlechter sehen.

Energie: beim Kapitelstart 100%. Normales Leuchten verbraucht langsam und nachvollziehbar Energie; tune so, dass ein vorsichtiger Spieler mit Energie umgeht, aber nicht nach fünf Minuten zwangsweise blind ist. Optional wenige begrenzte Ersatzbatterien an plausiblen Stellen (nicht unendlich farmbar), Notlösung für ein leeres Inventar durch ausreichend Umgebungshinweise. Kein Softlock: neun Poster und Ausgang müssen auch mit schlecht genutzter Lampe grundsätzlich erreichbar sein. UI zeigt Energie und Stun-Verfügbarkeit.

**Aktiver Flashlight-Stun:** Wenn die Miliz angreift, der Spieler sie gezielt im Lichtkegel auf kurzer bis mittlerer Entfernung anvisiert und die Lichttaste bewusst auslöst oder eine klar erklärte Stun-Action nutzt, wird sie für eine kurze Zeit geblendet/zurückgeworfen. Benutze möglichst dieselbe F-Taste für Einschalten bzw. erneuten gezielten Blitz, mit eindeutiger Priorität und sichtbarem Bereitschaftshinweis; wenn normales Ausschalten sonst unklar wäre, ist ein separater Stun-Key (z. B. rechte Maustaste / RT) zusätzlich erlaubt. Erkläre exakt, wann welche Action greift. Keine automatische oder passive permanente Stun-Falle bei eingeschalteter Lampe.
- Startwerte zum Tuning: max. Distanz ca. 5–7 m, sinnvoller Winkel um die Blick-/Lichtachse, freie Sichtlinie, Gegner im angreifbaren Zustand, Energie mindestens 10 Prozentpunkte, Cooldown null. Kein Erfolg durch Wände oder hinter dem Spieler.
- Erfolgreicher Stun zieht exakt 10 **Prozentpunkte** Batterie ab (z. B. 80% auf 70%, nicht 72%). Normale Drain-Zeit getrennt berechnen. Energie clamp 0–100; bei weniger als 10 kein erfolgreicher Stun.
- Lampe schaltet danach sofort aus und ist exakt 5 Sekunden nicht nutzbar, auch kein Licht durch hektisches Drücken. Cooldown im HUD lesbar. Keine zusätzliche versteckte Strafe.
- Gegner reagiert animiert (blendet Augen, taumelt oder stockt) und bleibt als Startwert 1,5–2 Sekunden gestoppt. Spieler erhält hörbaren Herzschlag und ein realistisches Fluchtfenster. Nach dem Stun ist der Gegner nicht unendlich gestoppt, sucht erneut bzw. nimmt Verfolgung wieder auf, wenn Sichtkontakt besteht.
- Bei fehlender gültiger Auslösung normale Lichtfunktion, kein versteckter Batterieabzug.
- QA: 100→90, 90→80, 10→0 funktional; 9% schlägt fehl. Exakt 5 Sekunden Sperre, gegnerischer Zustandswechsel, wiederholbare Abwehr nach Cooldown, keine Auslösung durch Mauern. Entprellung für gedrückt gehaltene Tasten.

### 6.6 Spinde, Schränke und Hide-and-Seek
Schränke sind nicht nur Props. Design: zeittypische metallene Spinde oder Holz-/Metallschränke an Hauseingängen, neben Servicegebäuden, in Umkleiden und Technik-/Hausmeisterräumen. Gebrauchte Farbe, Rost, Lüftungsschlitze, Griffe, tatsächlich animierte Türen. Kein wiedererkennbares Modell, Icon oder UI eines fremden Spiels.

- E am fokussierten Schrank betritt ihn; Spieler wird sauber zur Schrankposition animiert, Tür schließt, Blick wird aus einem Innenraum/einem Schlitz eingeschränkt. Laufbewegung gesperrt; Licht sinnvoll abgeschaltet; Kamera darf begrenzt blicken, Atmung und dumpfer Außenklang. E verlässt, wenn nicht gerade eine Capture-Sequenz läuft. Zustand nicht beim Drücken mehrfach toggeln.
- Wenn der Spieler bereits Sichtkontakt gebrochen hat oder der Gegner weit genug entfernt ist und den Einstieg nicht wahrnimmt, verliert die Miliz ihre unmittelbare Verfolgung. Sie kann außen suchen und hörbar vorbeigehen; eindeutig sichere Gelegenheit zum Verlassen nach Suchphase. Der Gegner klebt nicht ewig am Schrank.
- Wenn der Gegner den unmittelbaren Schrank-Einstieg sieht und bereits sehr nah ist (als Tuningstart z. B. innerhalb 3–4 m plus tatsächliche Sichtlinie und sinnvoller Reaktionszeit), nähert er sich, fasst den Griff, öffnet den Schrank und löst den fatalen Jumpscare aus. Der Spieler soll erkennen können, dass er zu spät war. Der Grenzfall muss konsistent sein und nicht zufällig von Framerate abhängen.
- Wenn der Gegner weiter weg den Weg zum Versteck noch gesehen haben könnte, kann er den letzten bekannten Ort untersuchen, ohne automatisch tödlich zu teleportieren. Beispielsweise kurze nachvollziehbare Untersuchung mit Tür-/Schrittgeräusch; definiere die Schwelle im Zustandsmodell, teste sie.
- Kein garantierter Freifahrtschein durch Schrankspam. Kein unbegrenztes Camping durch eine unfaire Zeitstrafe ersetzen; stattdessen Gegner-Suche, verlässliche Sichtregeln und Positionierung. Spieler darf eine echte Verschnaufpause haben.
- In jedem Verfolgungsareal muss ein erreichbarer Spind oder ein alternativer Sichtlinienbruch existieren. Nicht an jede zweite Wand stellen, sondern strategisch verteilen. In Vorkuta etwa 7–10 sinnvolle Schränke als Designstartwert. Wände und Schrank-Collider dürfen keine Kollisionstaschen erzeugen.
- Teste sicheren Einstieg, gesehenen nahen Einstieg, Öffnen und Tod, Verlassen, Neustart im Schrankzustand, Unterbrechung durch Pause/Fokusverlust und Controller-Bedienung. Ein Schrank darf Spieler nicht hinter die Map setzen oder den Kill dauerhaft verhindern.

### 6.7 Gegner: Militsiya / МИЛИЦИЯ
Entwickle eine erkennbare, fiktive, zeitlich inspirierte männliche Milizgestalt mit dunklem Mantel, uniformtypischen Details, Mütze/Silhouette, Stiefeln und einem Gesicht, das besonders in der Nähe unheimlich wirkt. Ausgewählte Momente mit einem sichtbar gehaltenen Messer als stilisiertem Horror-Requisit, ohne grafische Gewaltdetails. Keine bloßen farbigen Rechtecke, keine identische fremde Horrorfigur, keine unsichtbare Kapsel. Gegner muss sichtbar sein, hörbar sein, physisch agieren und tatsächliche Konsequenzen haben.
- Echte Skelett- oder glaubwürdige prozedurale Animation: Idle, langsames Beobachten, Gehen, schneller Lauf mit Schrittzyklen, Kopfdrehung, aufmerksam werden, Suche, Stun, Tür/Schrank öffnen, Annäherung/Capture. Blend zwischen Clips; kein dauerhaftes Gleiten über den Boden oder unnatürliches T-Pose-Verharren.
- Navigation über begehbare Flächen (Navmesh oder robuste Grid-/Graph-Lösung mit Portalen), Kollisionsvolumen zu Gebäuden, keine Abkürzungen durch Beton, nicht auf Dächer spawnen. Getrennte, konservative Physik- und Renderrepräsentation. Sichtlinie mittels Raycast gegen echte Occluder, Sichtkegel, Abstand, Ereignisse; Hören über Schritte/Sprint mit differenziertem Zustand. Unterscheide „Spieler sieht Gegner“ von „Gegner sieht Spieler“.
- Die Bedrohung ist nicht permanent nur ein verfolgtes Symbol auf einer Map. Sie erscheint an plausiblen Positionen in und zwischen Häusern, reagiert auf echte Wege und sucht nach dem Spieler. Offscreen-Relocation nur für kontrollierte Horrormomente, nie im Blickfeld, nie innerhalb unfairer Mindestdistanz, nie direkt neben dem Spieler, in einem besetzten Schrank oder vor blockiertem Ausgang. Kein sichtbares Teleportieren.
- Wenn der Spieler ab Poster 3 die frei sichtbare Miliz entdeckt und eine gültige Begegnung besteht, setzt sie nach kurzer Lesbarkeit des Erkennens zur Verfolgung an. Langsame, klar erkennbare Annäherung oder plötzliches Anrennen, je nach Stufe. Die Miliz darf nicht folgenlos herumstehen, wenn der Spieler gezielt auf sie zuläuft. Bei physischem Kontakt im gefährlichen Zustand folgt Capture, auch wenn der Spieler selbst auf sie zugelaufen ist.
- Blick in Richtung der Miliz erzeugt ein unangenehmes, kurzes musikalisches/elektronisches Originalgeräusch und ggf. subtile Bildstörung, besonders wenn sie entdeckt wird. Auslösen bei tatsächlicher Sicht oder bewusst inszenierter Begegnung, nicht jede Frame oder ununterbrochen hinter einer Wand. Mindestabstand zwischen Sound-Cues, Master-Lautstärke respektieren, Dynamik statt Clipping. Bei Blickabwendung klingt der Effekt ab. Das macht Ansehen riskant und emotional, aber nicht technisch schmerzhaft.
- Schritte und Atem kommen räumlich aus der korrekten Position; hörbare Sirenen in der Ferne ab dem ersten Poster. Bei Verfolgung stärkere Schritte, gedämpfter Puls und Original-Ambient-Sound. Richtungsinformation ist Lernhilfe: Spieler soll beim Umdrehen einen glaubhaften Grund für seine Angst haben.

Zustandsautomat (beispielhafte Namen, als Code und Tests umsetzen):
DORMANT → DISTANT_OBSERVE → WATCH → PATROL/FOLLOW → ALERT → CHASE → SEARCH → PATROL; zusätzlich STUNNED, LOCKER_INVESTIGATE, CAPTURE und RETREAT/RELOCATE als klar geregelte Übergänge. Jede Transition erhält Bedingung, Timeout/Min-Dauer, Verhalten bei Unterbrechung, Animations- und Audio-Cue. Keine widersprüchlichen parallelen Timer, kein Capture nach bereits eingetretenem Tod oder Sieg. State machine besitzt eine Quelle der Wahrheit.

Beispiel-Balance: erste gefährliche Stufe gut entkommbar, später höhere Aggressivität, Wahrnehmung, geringere Reaktionszeit, längere Suche. Gegner etwas schneller als normales Gehen; Sprint und Sichtlinienbrüche müssen genug Raum bieten. Die Geschwindigkeit nicht so hoch, dass auf Standard jede echte Verfolgung zum unvermeidbaren Tod führt. Tune mittels reproduzierbarer Strecken. Such-/Chase- und Spawn-Abstände je Level datengetrieben statt hartcodiert.

### 6.8 Neun Eskalationsstufen je Karte
Ereignisse sollen im tatsächlichen Spiel sichtbar oder hörbar sein; nicht nur als Zahl im Debug-Log. Der Spieler soll den Unterschied zwischen 1/9, 3/9 und 8/9 deutlich spüren. Die Bedrohungskurve hat vier übergeordnete Phasen — Beobachtung (1–2), Verfolgungsbeginn (3–4), Jagd (5–7), Finale (8–9) — mit neun einzeln ausgelösten Stufen. Sichere Tutorialzeit bei 0/9, danach:
| Poster | Stimmung und einmalige Ereignisse | Dauerhaftes Gegnerverhalten |
|---|---|---|
| 1 | Entfernte kurze Milizsirene, erste sichtbare Silhouette an einer Laterne oder am weit entfernten Hofrand. | Distant observe; Spieler kann die Gestalt bewusst entdecken, sie wird nicht sofort in Nahdistanz töten. |
| 2 | Erster klarer verstörender Look-Cue, kurzes kontrolliertes Bildstörsignal, entfernte Schritte; Umgebung wirkt weniger normal. | Watch/Patrol; sie erscheint häufiger an plausiblen Orten und reagiert sichtbar auf Annäherung, noch mit fairer Eskalationsreserve. |
| 3 | Kurzes Flackern bzw. momentaner Ausfall einer örtlichen Lichtzone und/oder Lampe mit eigenständigem, klar angekündigtem Event; der Spieler bleibt handlungsfähig. | Erste echte Verfolgung: bei gültiger Sichtbegegnung Chase; Kontakt kann töten. |
| 4 | Schatten in einer seitlichen Gasse, räumliche Sirene und Schritte, einzelne Lichter erlöschen und kehren zurück. | Häufigere Verfolgung, Suche am letzten bekannten Ort, erste ernsthafte Schrankentscheidung. |
| 5 | Nah erkennbare laufende Figur mit bedrohlicher Animation; Herzschlag steigt. | Konsequenter Chase, Messer-Requisit gelegentlich in Laufpose, stärkere Suche; solide Fluchtoptionen verbleiben. |
| 6 | Wind/Raumklang verändern sich, entfernte Stimmen oder Radiofetzen der fiktiven Handlung. | Höhere Wachsamkeit; reagiert stärker auf Sprint und neue Sichtkontakte. |
| 7 | Umgebung wirkt leerer und dunkler; einzelne glaubwürdige, gezielte Störmomente statt Dauerflackern. | Gegner nutzt vorhandene Navigationsalternativen, verfolgt länger, untersucht schlechte Schrankwahl. |
| 8 | Kurzer Spannungsanstieg, starkes, aber regelbares Puls-/Verfolgungsaudio; letzter aktiver Kartenmarker wird deutlich. | Höchste normale Aggressivität des Kapitels; Sichtunterbrechung und gezielter Stun bleiben wirksam. |
| 9 | EXIT UNLOCKED, Radio-/Lichthinweis, eigens abgestimmte Fluchtphase. | Endphase, keine unfairen Spawns am Ausgang, echter Ankunftstrigger für Kapitelabschluss. |

Abläufe datengetrieben, durch IDs einmal pro Run ausgelöst. Pause, Restart, Laden oder doppelter Eventhandler darf sie weder überspringen noch doppelt auslösen. Gib kurze akustische Vorwarnungen für wichtige Effekte. Keine anhaltenden hochfrequenten Bildblitze; detaillierte Accessibility-Einstellung für Störung, Schrecklautstärke und Kamerabewegung. Auf leichten/gruselreduzierten Einstellungen mechanische Signale erhalten, aber visuelle/audio Intensität reduzieren.

### 6.9 Fataler Jumpscare und Ergebnis
Nur **ein wirklicher fataler Jumpscare pro fehlgeschlagener Runde**. Die gewöhnlichen Audio-Cues und Sichtungen sind davon zu unterscheiden. Keine zufälligen falschen Deathscreens. Capture kann durch tatsächliche Berührung im Chase-Zustand, einen nahen gesehenen Schrank-Einstieg oder eine klar erfüllte Catch-Bedingung erfolgen. Bei ausgelöstem Capture:
1. GameState wird atomar auf CAPTURE gesetzt, Eingaben gestoppt, alle parallelen Catch-/Chase-Ereignisse abgebrochen, keine zweite Auslösung.
2. Inszeniere kurz, als würde der Spieler an der Schulter gepackt/umgedreht; sichtbar modelliertes Gesicht und reale Figur dringen in den Kamerabereich. Kontrollierte Kamerabewegung, sinnvolle Beleuchtung und eigener schockartiger Sound. Nicht einfach eine Bilddatei über das Spiel legen. Keine exzessiven Gore-Details.
3. In ca. 1–2 Sekunden zur Dunkelblende und zum klaren Game-Over-Bildschirm. Schreckmoment intensivierbar/reduzierbar über Einstellungen, Lautstärke bleibt unter Master-Limit, kein missbräuchlicher Vollbild- oder Audiotrick.
4. Ergebnis: Kapitel, gesammelte Poster X/9, Zeit, Wiederholen, Hauptmenü. Standardmodus: Restart des Kapitels, vorher abgeschlossene Städte und Einstellungen bleiben erhalten. Optional leichter Modus mit explizitem Checkpoint nach 3/6, sofern implementiert und gründlich getestet. Bei Save/Laden darf kein schon laufender Capture-Zustand zu einem Start-Softlock führen.
5. Tests: sofortiger Tod bei gültigem Chase-Kontakt, kein Tod ohne validen Trigger, nur ein Capture-Audio/Animation, Restart räumt Gegner/Timer/Schrankzustände auf, Poster und Karte werden korrekt zurückgesetzt, abgeschlossener Kampagnenfortschritt bleibt bestehen.

## 7. Audio — die Angst entsteht durch Hören
Ein Horror-Game ohne räumliche Geräusche ist nicht akzeptabel. Verwende Web Audio oder die funktionierende Audioengine der ausgewählten 3D-Engine. Lade und dekodiere Audio zuverlässig; AudioContext erst nach einer echten Nutzergeste aktivieren. Wenn Autoplay blockiert, zeige verständliche Startmöglichkeit. Keine ungeklärten externen Hotlinks oder Musik aus anderen Spielen.

Soundkategorien mit getrennten Mixer-Bussen:
- Umgebung: Wind, Schnee, leichtes Knacken der Häuser, ferner Verkehr, ansetzende Heizungsrohre, Hafen- und Industriegeräusche je Stadt.
- Spieler: einzelne glaubwürdige Schritte auf Schnee, Beton, Holz, Metall, Asphalt; Kleidung bei Sprint; gedämpftes Atmen und Taschenlampengriff. Schritte per tatsächlich zurückgelegter Distanz oder Animationsfootfall, nicht pro Renderframe oder schneller Timer-Spam. Beispielsweise ca. 2 Schritte/s beim Gehen und 3 beim Sprint, mit Variation und passendem Tempo; richtige Abstände durch Hörtest. Falls eine Aufnahme mehrere Schritte enthält, einzelne Footfall-Samples sauber schneiden und normalisieren, nicht bei jedem Schritt den ganzen Clip übereinander legen. Bei Stillstand sofort keine weiteren Schritte.
- Gegner: separate hörbare Schritte, Richtung und Distanz per räumlicher Quelle; beim Sprint stärker und schneller; Klopfen, Schrankgriff, Türgeräusch, individuelle Motive. Sound nicht nachträglich völlig losgelöst von tatsächlicher Figur abspielen.
- Spannung: ferner Sirenen-Cue ab Poster 1, Blickkontakt-Stinger, Herzschlag beim Chase/Stun, dynamische Intensität. Leise Momente sind wichtig; kein ununterbrochener Drone auf voller Lautstärke.
- UI: subtile Papierfaltung beim Öffnen der Karte, Poster-Abriss, Inventar, Menüauswahl. Originale Radio-/Archivstimmen oder Texte, keine kopierten Dialoge.
- Jumpscare: eigener Sound mit kurzer starker Transiente, limiter/Kompressor gegen Clipping, Lautstärke und reduzierte-Schreck-Einstellung respektieren. Bei Pause oder Fokusverlust kontrolliert ausblenden, keine mehrfach gestapelten Audioquellen.
- Optionen: Master, Umgebung, Effekte, Musik, Stimmen/Untertitel, dynamische Bandbreite, optional Reduced Horror Audio. Untertitel für spielmechanisch wichtige Geräusche bei aktiviertem Accessibility-Modus (z. B. „[Schritte hinter dir]“ nur wenn Richtung korrekt aus der Simulation kommt).
- Jeder Event-Sound hat eine eindeutige ID, Lifecycle, maximale gleichzeitige Stimmen, räumliche Distanzkurve. Lade die für das aktuelle Kapitel nötigen Dateien, entferne Nodes nach Ende. Keine wachsende Audio-Instanzenliste durch Restart.

## 8. 3D-Arbeit, Beleuchtung und Weltphysik

### 8.1 Gebäude und Innenräume
Baue einen hochwertigen modularen Kit aus tatsächlicher Architektur: Fensterrahmen und Brüstungen, Balkone, Betonsockel, Eingangstüren, Treppenstufen, Dach, Ziegel-/Putzfugen, Fallrohre, Türschilder, mosaikverzierte Paneele, Leuchtfenster. Texturvariation und leichte Farbunterschiede pro Gebäude. Kollision getrennt und getestet. Verwende geeignet skalierte echte Assets oder gestalte sie mit prozeduralen Meshes aus sorgfältig definierten Modulen — keine unmotivierten Würfel. Innenräume: begehbarer Hausflur, funktionierender Türrahmen, Postkästen, Treppen, Geländer, Linoleumboden, Leuchten, Poster an tatsächlicher Wand. Türen mit Animation oder nachvollziehbarer offener Pose, Collider wechselt nur bei tatsächlichem Durchgang. Räume, die nicht zugänglich sind, sichtbar plausibel verschlossen.
Gebäude im Hintergrund können vereinfachte LOD-Modelle sein, sofern in Sichtweite glaubwürdig. Keine städtische Welt aus dem gleichen Gebäude mit unveränderten Texturen hundertfach kopiert.

### 8.2 Material und Terrain
Schnee als tatsächliche Bodenoberfläche mit Höhenvariation, Böschungen, Schneeansammlungen an Wänden, verschmutzten Wegkanten, betretbaren Flächen, ggf. einfachen Fußspuren/Decals ohne Speicherleak. Kein flackerndes Übereinanderlegen von weißem Boden und rotem Weg. Definiere eine Höhenquelle und disjunkte Materialzonen bzw. ein gemeinsames Terrainmaterial. Ausgewählte Pfade liegen sauber auf der Oberfläche, nicht minimal in ihr. Poster- und Straßendecals mit geeignetem PolygonOffset/Decal-Mesh, Schatten-Bias korrekt. Kollision folgt der Oberfläche (slope/step), keine unsichtbaren Höhenstufen. Nasse Oberflächen in anderen Städten mit moderater Reflexion und gutem Kontrast. Kein künstlich überzeichneter Plastikglanz.
Erzeuge plausible Terrainränder, Schnee-/Matschübergänge, Kies, Asphalt, Beton, Treppen, Eis/Schlamm als visuelle Variation; keine fiesen Zufallsrutschmechaniken ohne Vorwarnung.

### 8.3 Wetter, Licht und Postprocessing
Vorkuta: dauerhaft gut sichtbare Schneepartikel in Vorder-, Mittel- und Ferne, glaubwürdige Bewegung relativ zum Spieler, kontinuierlicher Spawn innerhalb der Sichtzone, zeitlich und räumlich begrenzter Partikelpool. Nicht bloß drei weiße Punkte. Wind leicht seitlich; kein heller Schneesturm, der alles verdeckt. Schneefall ist visuell ebenso wichtig wie der weiße Boden. In anderen Städten Wetter passend zu Leveldesign (Nebel, Graupel, Wind, Regen), ohne die gesamte Kampagne identisch aussehen zu lassen.
- Nebel mit weichem Distanz-Falloff, kein harter Clipping-Vorhang. Gebäude in der Ferne und warme Fenster bilden Orientierung. Licht dringt durch Nebel, aber man kann keine Plakate kilometerweit sehen.
- Nächtliche Umgebungsbeleuchtung und klare Kontraste, echte einzelne Lichtquellen an Eingängen/Plätzen. Dunkelheit muss Angst erzeugen, nicht Monitorschwarz ohne Information.
- Schatten dort, wo sie spielrelevant sind: Spielerumgebung, Schrank, Gegner, nahe Architektur. Verwende begrenzte Shadowmap-Auflösung und LOD; ferne Fenster können emissive/offline-baked Texturen statt echter dynamischer Punktlichter sein.
- Dezente AO, Filmgrain, optional leichte chromatische Aberration/Vignette, Bloom zurückhaltend, Farbkorrektur, Tonemapping und gamma-korrekte Ausgabe. Keine dauerhafte Unschärfe, kein übertriebener Glitch.
- Grafikeinstellungen für Nebeleffekte, Schnee/Partikel, Schatten, Texturen, Render Scale und PostFX. Optionale Retro-Pixel/Affine-Texturfilterung als ästhetisches Setting; Standardbild hochwertig und lesbar. Alle Qualitätsprofile behalten Sicht- und Spielregeln bei (eine Low-Einstellung darf nicht Gegner durch Nebel enthüllen).
- Verwende feste LOD-Übergänge, Instancing identischer Fensterteile/Props, Culling und Pooling. Keine zehntausend nutzlosen dynamischen Lichtquellen. Teste bei erster und später Eskalationsstufe.

### 8.4 Charaktere und Animation
Nutze hochwertige, rechtmäßig bereitgestellte oder offene 3D-Assets, aber überprüfe und integriere sie tatsächlich: eine plausible Winterkleidung für den Bürger, Gesicht, Hände, Schuhe und korrekte Proportionen. Miliz ist eine zusätzliche eigenständige Figur, nicht der Bürger mit Farbwechsel. Modelle an ein geeignetes Skelett binden oder legal nutzbare Rig-/Animationsclips retargeten. Ist kein Rig vorhanden, erstelle/repariere es in einer verfügbaren Cloud-Toolchain oder benutze ein sauber selbst erstelltes/prozedural animiertes Rig; bloßes Vorhandensein einer FBX-Datei ist keine Animation.
- Minimaler Clip-Satz Spieler: Idle, walk, run, start/stop, Blick-/Arm-Sway, interact/reach, flashlight, locker enter/exit; sichtbarer First-Person-Arm beim Blick nach unten.
- Minimaler Clip-Satz Gegner: Idle/Watch, walk, run, turn, stun, search/schrank, capture. Übergänge erzwingen keine T-Pose, Root Motion und Physikkapsel konsistent halten.
- Rig, Skins, Skeleton, Texturen und Animationen müssen beim GLB-Import wirklich im Browser rendern. Prüfe Modellansicht frontal/seitlich, tatsächliche Größe, Bodenkontakt, Kopf-/Handrotation und Animation in realer Szene. Screenshots der Intro-Ansicht und First-Person-Blick nach unten verpflichtend.
- Wenn ein hochwertiges Originalasset nicht verfügbar ist, entwickle eine brauchbare, ausdrücklich originale niedrig-polygonale Figur statt den visuellen Fehler zu verschleiern. Eine einfachere **gute** Silhouette ist besser als ein defektes fremdes Hochpolygonmodell.


## 9. Hauptmenü, HUD, Settings und die vollständige Benutzererfahrung

Das Menü ist Teil des Games, nicht eine generische Website um ein Canvas. Es soll ab dem ersten Besuch wie ein richtiges eigenständiges Spiel wirken. Jedes sichtbare Bedienelement muss funktionieren; kein Klick führt ins Nichts, kein „coming soon“ wird als Feature verkauft.

### 9.1 Studio-Intro und Branding
- Kurzer originaler Studio-Splash (2–4 Sekunden, überspringbar) mit **BOKETTA INTERNATIONAL** und nach bestätigter Datei dem echten Unternehmenslogo. Daneben/anschließend der Spieltitel mit eigener Typografie. Credit „A game concept by Niklas Boketta“ / „Spielkonzept: Niklas Boketta“ im Abspann.
- Auftraggeber lädt Original-Logo z. B. als assets/branding/boketta-international-logo.jpg bzw. .png/.svg hoch. Suche auch im Repo und in den tatsächlich verfügbaren mitgelieferten Assets nach einem Originalnamen wie logo-boketta-intl. (1).jpeg. Verwende nicht stattdessen das Tender-Intelligence-Logo oder ein frei erfundenes Logo. Konvertiere gegebenenfalls technisch in WebP/PNG, bewahre Proportionen, Markenfarben und Originaldatei. Falls Datei fehlt: sauberer Textzug „BOKETTA INTERNATIONAL“ als klar dokumentierter temporärer Fallback; später leicht austauschbar. Logo nicht als historische In-World-Firma darstellen.
- Version im Hauptmenü klein, z. B. v0.1.0 während Entwicklung; v1.0.0 erst nach tatsächlicher Abnahme.

### 9.2 Hauptmenü — visuelle Regie
Inszeniere einen ruhigen Blick auf den Vorkuta-Innenhof bei Nacht. Ein perspektivisch überzeugender realer 3D-Hintergrund (aus einer eigenen Menü-Szene oder dem Level, sparsam gerendert) mit Chruschtschowka, Schnee, Leuchtfenstern, Denkmal/rotem Stern und entfernten Silhouetten. Alternativ ein hochwertiges, eigenes gerendertes Still aus dem Spiel, wenn 3D-Menü auf schwächeren Geräten zu teuer ist. Sanfte Bewegung von Schneepartikeln oder Wind, zurückhaltendes Flackern weit hinten. Große eigenständige Titeltypografie links, „1976“ dunkelrot hervorgehoben, russischer Untertitel als zweite Zeile, minimale kyrillische Archiv-/Stadtlabel als Teil der Gestaltung. Layout wie ein Premium-Retro-Horrorspiel: klare visuelle Hierarchie, dunkle Konturen, Papier-/Archivdetails, keine modernen SaaS-Cards und keine acht riesigen neonfarbenen Buttons. Keine identische Kopie eines anderen Spielmenus.
Akustik: eigene Wind-/Radioschicht; leiser Menü-Stinger, angenehme Fokusgeräusche. Nach Spielstart passend ausblenden. Bei reduzierter Bewegung statischer Hintergrund, keine abrupten Lichtblitze.
Menüeinträge:
1. Fortsetzen (nur wenn ein gültiger Spielstand existiert; Label zeigt aktuelle Stadt).
2. Neue Kampagne (Schwierigkeitswahl, kurze Warnung vor Verlust eines vorhandenen aktiven Runs; bestehende abgeschlossene Kapitel nur nach bestätigtem Reset löschen).
3. Kapitel auswählen (zehn individuell bebilderte Ortskarten mit Titel, kyrillischem Namen, der eigenen Statusanzeige, Poster-Fortschritt und realistischer Unlock-Regel; verschlossene Kapitel klar erkennbar, optional separater Test-/Developer-Modus).
4. Einstellungen.
5. Steuerung / Anleitung (klarer Überblick, einschließlich E-Kontext, M-Karte in Bewegung, F-Stun, Schrank-Regeln, Controller und optionale Touchbelegung, kein irreführendes Piktogramm).
6. Archiv (gesammelte Poster, kurze historische Herkunft / Quelle, fiktive Handlungshinweise und Kapitelstatus; noch nicht eingesammelte Motive verdeckt, keine Spoiler).
7. Credits / Über das Spiel (Boketta International, Niklas Boketta, verwendete Open-Source-Bibliotheken/Assets und Lizenz-/Quellenübersicht, fiktiver Charakter der Story).
8. Optional Vollbild-Button und Sprachauswahl; Browser-Vollbild nur als unmittelbare Folge eines Klicks/Gamepad-UI, falls Plattform es erlaubt. Ein „Beenden“-Eintrag darf im Browser nur sinnvoll zurück ins Hauptmenü bzw. zur Startansicht führen; nicht versuchen, gegen Browserregeln Tabs zu schließen.

Hauptmenü, Kapitelwahl, Pause, Optionen und Rückkehr gehören zu einer zentralen UI-State-Machine. Menüs haben richtige Fokusreihenfolge und sichtbaren aktiven Fokus. Tastatur/Controller und Maus funktionieren, die UI passt an 16:9, 16:10 (MacBook), kleine Fenster und mobile Ansichten. Keine Texte außerhalb des Bildschirms, keine wichtigen Buttons unter Browserleisten. Im Ladebildschirm echte Fortschrittsanzeige nach registrierten Assets, Kapitelname, ein passender Hinweis und Fehlerbehandlung mit „Erneut versuchen“.

### 9.3 Optionen — echte Funktion und Persistenz
Rubriken:
**Gameplay:** Standard, Erkundung/Leicht, Albtraum/Schwer. Schwierigkeitswerte verändern nachvollziehbar KI-Wahrnehmung, Geschwindigkeit, Suche, Ressourcen und optionale Hilfen, nicht die Anzahl Plakate oder die Stadtorte. Standard ist die primäre ausbalancierte Version. Intro überspringen, Kartenhilfen, Interaktionshinweise, optionale Crosshair-Anzeige.
**Grafik:** Automatisch/Low/Medium/High/Ultra-Retro, Render Scale (z. B. 60–100% plus native Option), Schatten, Detailgrad, Effekte, Sicht-/Wetterqualität mit gleichbleibender Spielbalance, Partikel, Filmgrain, Vignette, Bloom, Retrofilter optional, FPS-Limit wenn stabil realisierbar, Vollbild-Option, Gamma/Helligkeit mit Testbild. Show FPS optional nur wenn aktiviert.
**Audio:** Master, Effekte, Musik, Umgebung, Stimmen, Jumpscare-Intensität, dynamischer Bereich, wichtiges Sound-Cue-Subtitle.
**Steuerung:** Tastenzuweisungen inklusive Konfliktanzeige, Maus-/Pad-Sensitivität, Deadzone, invertierte vertikale Achse, Controller-Layout, optional Vibration. Szenarien ohne Controller zeigen ehrlichen Status „Kein Gerät erkannt“. Konfiguration nicht durch hardcodierte Taste überschreiben.
**Barrierearmut:** Head bob an/aus, geringere Kamerabewegung, FOV, weniger Bildstörungen/Flackern, reduzierte Schreckintensität, Untertitel, größere Text- und Kartenmarker. Keine schnelle Strobe-Folge. Ein Warnhinweis vor starkem Horror und plötzlichen Geräuschen vor neuem Spiel reicht, nicht bei jedem Re-Launch.
**Sprache:** Deutsch (Standard für den Auftraggeber), Englisch, Russisch als Ziel in Version 1.0. Echte Übersetzungsdateien, keine hardcodierten Sprachstrings über Gameplay verteilt. Russische Umweltbeschriftung bleibt historischer Bestandteil; UI, Hinweise und Untertitel lokalisierbar.
**Daten:** Fortschrittsspeicherung lokal. Löschen nur nach Bestätigung. Reset für einzelne Einstellungsgruppen, Optionen anwenden/speichern, „Zurück“ und klare Defaults. Nicht vorhandene Plattformfunktionen deaktivieren und begründen. Keine Einstellungen vortäuschen, die nichts ändern.

### 9.4 Ingame-HUD und Inventar
Minimal, ohne dauernde Textwände: X/9 mit kleinem Poster-Symbol und animierter, dezent roter Fortschrittsmarkierung; Batterie mit Prozent- oder klarer segmentierter Anzeige; Cooldown bei erfolgreichem Stun; Interaktions-Prompt nahe dem Ziel; optional Crosshair. Puls, Atem und Licht vermitteln Gefahr statt riesiger Lebensbalken. Anzeigen visuell zurückhaltend, auch in dunkler Szene lesbar, keine UI verdeckt das Gesicht des Verfolgers.
E-Inventar als kleines, stilisiertes Ausrüstungs-/Archivfenster: echte Taschenlampendarstellung, Energie, kurze Bedienhinweise, ggf. gefundene Batterien und gesammelte Poster. Kein Fake-Loot-System. Auf Wunsch später erweitern. M-Karte bleibt eigenes nicht pausierendes Overlay. Escape/Pause hingegen friert Simulation bewusst ein, gibt Pointer Lock sauber frei und zeigt Fortsetzen, Einstellungen, Kapitel neustarten, Hauptmenü. Bei Fokusverlust sichere Pause, Eingaben zurücksetzen. Beim Wiederaufnehmen erneute Nutzeraktion für Pointer Lock/Audio, wenn erforderlich. Spiel im Browser darf nie Cursor dauerhaft einschließen.

### 9.5 Spielstände, Kapitelabschluss, Replay
- Ein zentraler versionierter Save-State, z. B. lokal in localStorage für kleine Daten, keine Pflichtregistrierung. Handle Storage blockiert/voll/korrupt mit verständlichem Fehler und In-Memory-Fallback. Keine persönlichen Daten, keine Telemetrie ohne Einverständnis. Spielstand enthält mindestens schemaVersion, unlockedLevelIds, completedLevelIds, Laufzeit/Statistiken, Archiv der gesammelten Poster, Einstellungen und ggf. aktuell gültigen Checkpoint.
- Verifiziere, dass Fortschritt nach Tab-Reload und Browser-Neustart (wenn Storage verfügbar) erhalten bleibt. Validiere Schema/IDs, migriere alte Versionen, begrenze Zahlen. Kein laufender CAPTURE-Zustand persistieren. Kapitelabschluss erst am richtigen Exit trigger, dann Fortschritt atomar speichern. Standard-Restart setzt laufendes Kapitel zurück, nicht abgeschlossene Kampagne. Fortsetzen lädt den letzten dokumentierten stabilen Fortschritt, kein unehrlicher „Autosave überall“.
- Abschlussbildschirm jedes Levels: Ort, 9/9, Zeit, nächste Stadt und optional Hauptmenü. Finale: eigene Abspannsequenz und zurück ins Menü; abgeschlossene Kapitel einzeln wieder spielbar. Ein neuer Kapitelrun darf Archiv und Unlocks nicht unabsichtlich überschreiben.
- Bei Pause/Restart/Levelwechsel alle Timer, Input-Listener, Collision- und Navmesh-Objekte, AnimationMixer, AudioNodes und GPU-Ressourcen kontrolliert entfernen; zwischen Levels kein mehrfacher Renderloop.

## 10. Technischer Plan — Browser, Cloud und Assets

### 10.1 Toolchain und Auswahl
Ziel ist eine normale, statisch hostbare Webanwendung mit HTML-Entry, JavaScript/TypeScript und echter 3D-Engine. Empfohlen als Ausgangspunkt TypeScript mit Vite sowie entweder Three.js (mit eigener modularer Game-Schicht) oder Babylon.js (mit Game-orientierten Foundation-Features). Prüfe erst Legacy-Audit, vorhandene Dependencies und aktuelle offizielle Doku. Wähle **eine** Engine und dokumentiere die Gründe in docs/ARCHITECTURE.md. Nutze WebGL2 als robuste Baseline für Mac- und andere Desktopbrowser; WebGPU höchstens separate optionale Enhancement, falls in tatsächlicher Zielumgebung unterstützt. Keine Engine-Version oder Browserkompatibilität erfinden.

- npm mit fixierten, reproduzierbaren Versionen und Lockfile. npm ci, typecheck, lint, test, build, preview als verständliche Scripts. Prüfe verfügbare Node-/Package-Manager-Version und passe CI entsprechend einheitlich an.
- Echte WebGL-Viewport-Szene, nicht eine Canvas-2D-Simulation, mit Kamera, Renderloop, Assetmanager, Timing/Scheduler, Collisions, Scene Lifecycle, Audio und Input. TypeScript strict soweit sinnvoll, keine massenhafte any-Nutzung zur Verschleierung von Typfehlern. Datengetriebene Konfiguration. Physik entweder schlanke Capsule/Static-Colliders für diese Art Spiel oder geprüft integrierte Physikbibliothek. Keep it robust, vermeide unnötig schwere Rigid-body-Simulation, wenn keine gebraucht wird.
- Simuliere Gameplay mit konsistentem festen oder begrenztem Update-Schritt, Renderer separat via requestAnimationFrame, Interpolation wo sinnvoll. Timebase für Stun-Cooldown, Schritte, Animationen und KI überprüfbar; keine an Framerate gekoppelten Gameplay-Geschwindigkeiten.
- Zuverlässiges Loading mit Kapitelmanifest, Timeouts und Fehler-/Retry-UI. Alle Laufzeit-Assets standardmäßig aus dem eigenen Build/zulässigen Hosting laden; nicht direkt von fremden Bild-Webseiten. Relative Asset-URL bzw. Vite BASE_URL für GitHub-Pages-Unterpfad. Dynamisch geladene Level-Chunks; nur notwendige Daten/Ressourcen aktuell laden, Nachladen frühzeitig. Keine Backend-Pflicht für Singleplayer.
- Eine HTML-Einstiegsdatei mit zugehörigen gebündelten Dateien ist vollwertige Browserlösung. Ein physisch einzelnes riesiges HTML mit allen GLBs ist kein Muss. Priorität hat eine URL, über die das Spiel ohne Installation startet. Optional ZIP mit statischem Build und Anweisung, wie es bei einem Host bereitgestellt wird; keine falsche Behauptung, dass file:// in jedem Browser alle Assetmodule starten kann.
- Keine native Mac-App, Unity-/Godot-Export oder lokale Blender-Abhängigkeit als obligatorischer Schritt. Falls ein Tool in einer bereitgestellten Cloud-/CI-Umgebung verfügbar ist, darf es dort benutzt werden. Bei fehlendem Tool alternative Pipeline implementieren; keine unaufgelösten „später mit PC konvertieren“-Abhängigkeiten.
- Browserfeatures robust erkennen (WebGL2, Pointer Lock, Gamepad, Audio, Fullscreen). Gib ehrliche verständliche Fallback-/Fehlermeldungen statt Black Screen. Offline-Kosten und Caches sinnvoll begrenzen; bei Service Worker Versionierung und Update/Invalidierung sauber lösen, optional statt erzwungen. Keine ständigen Download-Popups.

### 10.2 Modulverantwortung / Datenmodell
Vorgeschlagener Zuschnitt, an die gewählte Engine anpassen:
- engine: Rendering, Loop, ResourceManager, SceneManager, physics/collision, navgraph, debug/test hooks, quality profiles.
- player: InputManager, PlayerController, CharacterPhysics, CameraRig, FirstPersonViewModel, flashlight, inventory.
- enemies: MilitiaController, state machine, Perception, PathPlanner, SpawnDirector, Chase/Search, Capture.
- gameplay: PosterRegistry, CollectionState, MapProjection, MapModel, StageDirector, InteractableRegistry, LockerController, Doors, ExitTrigger, CampaignManager, GameState.
- animations: rig/clip management, animation state und crossfade, orbit/capture sequences.
- lighting/audio: weather, light profiles, fog, particle pools, mixer, spatial audio, footsteps, heartbeat.
- ui: ScreenRouter, MainMenu, ChapterSelect, Settings, HUD, MapOverlay, Inventory, Pause, Death, Credits, Archive, localized labels, input focus.
- story: event timings, intro/outro, original radio/text/audio references.
- levels: handgestaltete Inhalte, JSON/TS configs, level-local assets und start-/exit-/poster-/locker IDs.
- tests: pure unit, integration, browser E2E, level validation, screenshot evidence.

Gemeinsame LevelDefinition enthält id, historicalDisplayName, localized names, signatureDescription, bounds/terrain, spawn position & heading, building placements mit collision/doors, walkable graph/mesh, landmarks (map coordinates automatisch aus world), poster definitions (id, batch, visual source, wall transform, reachability data), lockers, light/weather profile, enemy spawn nodes & patrol nodes, difficulty modifiers, exit condition und story cues. Prüfe Schema/Typen und Integrität beim Build. IDs global eindeutig, Verweise auf Assets auflösbar. GameState: BOOT, MAIN_MENU, LOADING, INTRO, PLAYING, PAUSED, CAPTURE, GAME_OVER, CHAPTER_COMPLETE, CAMPAIGN_COMPLETE. Map/Inventory als overlay state (Map stoppt PLAYING nicht); Lockers als Spielerzustand mit klaren erlaubten Aktionen.

Eventbus oder zentrale Zustandsverwaltung: collectPoster, stageChanged, mapUpdated, hit/stun, lockerEntered, lockerExited, capture, chapterCompleted. Definiere einmalige Zustandswechsel und Listener-Lifecycle. Kein veralteter UI-Zustand aus doppelten unabhängigen Countern.

### 10.3 Reale Asset-Pipeline — nicht nur Texturversprechen
Beschaffe geeignete Assets autonom soweit Internetzugriff, Rechte und tatsächlich verfügbare Tools dies erlauben. Keine Behauptung, eine Datei sei heruntergeladen, konvertiert oder im Build, bevor sie existiert und testbar ist. Nutze vorherige Nutzerelemente nach Freigabe und Kompatibilitätsprüfung.

1. Recherchiere historische Referenzquellen auf seriösen Archiven/Museumsseiten/Wikimedia-Commons-Dateiseiten und geeignete 3D-Assets aus nachvollziehbar lizenzierten Sammlungen. Beispielhafte Recherchewege: öffentliche historische Sammlungen, CC0-Materialbibliotheken wie Poly Haven/AmbientCG, offen lizenzierte 3D-Modelle mit eindeutiger Autor-/Lizenzangabe, frei nutzbare Soundlibraries mit Datei-spezifischer Lizenz. Prüfe tatsächliche Lizenz jeder Datei und ggf. Nutzungs-/Weiterverbreitungsrechte; Nennung einer Plattform ist keine Garantie für alle Inhalte.
2. Keine Assets direkt aus Roblox, Krunker, Slender, Dead by Daylight, Unity Asset Store oder sonstigen fremden Spielen kopieren, wenn die konkrete Nutzungserlaubnis nicht vorhanden ist. Auch keine Fan-Sprites ungeklärter Herkunft als echte Statuen ausgeben. Nutze eigene Modelle, wissenschaftlich/historisch inspirierte Formen und legal zugängliche Originalmaterialien.
3. Für historische Propagandaplakate bevorzugt unterschiedliche echte, hochauflösende Scans mit nachvollziehbarer Quelle, Jahr (spätestens 1976 für In-World-Plakate), Urheber und rechtlich passender Lizenz, dokumentiert pro Datei. Keine späteren Entwürfe als 1976 verkaufen. Wenn reale Archivdatei nicht nutzbar ist, entwirf ein neues, periodeninspiriertes fiktives Plakat ohne fremde Komposition nachzuzeichnen und kennzeichne es im Register. Auf korrekte kyrillische Texte, stimmige Druckgrafik, zeittypische Farben, Alterung und ausreichende Lesbarkeit achten. Neun unterschiedliche Motive pro Level; Wiederverwendung einer begrenzten Anzahl historisch plausibler Motive über Kapitel hinweg nur bewusst und als Stil-/Storyentscheidung, vorzugsweise eine wachsende Sammlung.
4. GLB/glTF als primäres Laufzeitformat. Falls Blender headless in einer zulässigen Cloud-Umgebung installiert/verfügbar ist, automatisierte Konvertierung mit Skript und Versionsinfo: import FBX, apply transforms, scale/fix pivot, material repath, bake/pack maps wenn nötig, rig sanity check, export GLB inkl. Clips. Falls nicht verfügbar, prüfe andere real verfügbare offene Konverter/Assimp/glTF-Pipeline, Engine-kompatible Loader oder eigene geometrische Assets. Kein lokaler Blender-Zwang. Nicht beliebige FBX als .glb umbenennen. Bei jedem Export reimportieren und ansehen, nicht nur Dateiendung prüfen.
5. Texturen auf passende Maxgrößen optimieren, z. B. 512–1024 für gewöhnliche Bauteile, 1024–2048 für Key Assets und Poster, wenn sinnvoll. WebP/PNG/JPEG oder verifizierte GPU-Kompression/KTX2 je nach Browserkompatibilität und Toolchain. Low/High Profile über Assetvarianten. sRGB für BaseColor, linear für Normal/Roughness; Mipmaps/Texture wrap, UVs korrekt. Models ggf. glTF-Optimierung (meshopt/Draco nur nach erfolgreichem Loader-/Decode-Test), Decimierung/LOD mit Beibehaltung der Silhouette.
6. Audio in browserkompatiblen, tatsächlich getesteten Formaten (z. B. Ogg/MP3/WAV abhängig von Zielbrowser), normalisiert, sauber geschnitten, kleine Clips und Ambientloops. Eigene generierte/aufgenommene Synthese oder lizenziertes Material statt fremder Musik. Wenn Cloud Sound-/Bildgeneratoren verfügbar sind, nutze sie für originale Assets nur unter deren zulässigen Bedingungen. Prüfe die Ergebnisse visuell/akustisch.
7. Assetmanifest: jede Runtime-Datei hat stabile ID, relative URL, Typ, Version, Größe und Ladepriorität; automatisierter Check: Quelldatei vorhanden, Export vorhanden, alle internen Referenzen gültig, MIME/Extension korrekt, kein 404 im Build, Lizenzregister vollständig. Prüfe doppelte/zu große Dateien und Fehlimporte. Rohassets und generierte Dateien sauber trennen; keine riesigen unnützen Binary-Dumps in Git. Ist Git LFS erforderlich, verifiziere tatsächliches Hosting-/Build-Verhalten und keine unerwarteten Kosten.
8. docs/ASSET_LICENSES.md als Register: Asset-ID, Beschreibung, Urheber, exakte Quell-URL, Lizenz inkl. Version, Attribution, relevante Einschränkungen, Änderungen/Konvertierung, Zielpfad; bei originalem eigenen Asset „original“ und Ersteller. Unklare Nutzungsrechte = nicht in public build übernehmen, eindeutig nutzbaren Ersatz erstellen. Keine pauschale Behauptung „alles public domain“. Entferne nicht aus Versehen bereits gelieferte Rohdateien.
9. Gib für insbesondere Wohnblock, Spieler und Miliz jeweils einen Screenshot im Browser-Laufzeitrender und eine Asset-Manifest-Prüfung aus. Es reicht nicht, unter assets/ irgendwo ein FBX abzulegen. Übergib eindeutigen Nachweis, welche Modelle/Textures/Clips im Spiel wirklich geladen werden.
10. Fehlende Assets und Zugriffsgrenzen in docs/MISSING_ASSETS.md mit benötigtem Pfad, erfolgloser Maßnahme, zulässigem Ersatz, Qualitätsauswirkung und ggf. Was der Nutzer hochladen soll. Arbeite an übrigen deliverables weiter. Platzhalter im finalen Spiel, insbesondere Figur, Wohnblöcke, Miliz, Poster und Hauptlogo, niemals still verschweigen.

### 10.4 Performance und Hardwareziel
Primäres Zielsystem MacBook Pro M1 mit begrenztem SSD-Speicher, aktueller unterstützter Desktopbrowser (insbesondere Safari und Chrome als reale Prüfziele). Browser-Funktion zuerst, nicht Ultra-Grafik auf Kosten von Spielbarkeit. Die Entwicklung erfolgt Cloud-seitig, Spieler braucht nur ein Browserfenster.
- Ziel: auf mittleren/automatischen Einstellungen möglichst nahe 60 FPS bei sinnvoller Auflösung, stabiles 30-FPS-Profil als Fallback. Das sind Performance-Ziele, keine Behauptung über ungetestete Hardware. Miss reale Framezeiten, 1%-Lows, Lastspitzen, CPU/GPU-Last soweit verfügbar, Ladezeit und Speicher. Wenn keine M1-Hardware zur Verfügung steht, kennzeichne genau, was nur im Headless-Test beobachtet wurde.
- Beispiel-Zielbudget initialer Menü-Download klein (z. B. unter 10–15 MB komprimiert ohne erstes Level), Vorkuta erster Spielbereich vorzugsweise unter 40–60 MB komprimiert, weitere Kapitel on demand statt gesamten Kampagnenassets sofort. Abweichungen anhand echter Messwerte begründen; kein willkürliches Herunterskalieren aller guten Modelle. Kein Download von GB-großen Toolchains beim Nutzer.
- Instancing, Texture-Atlases, gebündelte Static Geometry wo sinnvoll, LODs, Frustum/Occlusion, begrenzte Echtzeitschatten, Partikel-/Audio-Pools; minimierte Draw Calls. Profilwerte erfassen (Triangles, Draw Calls, CPU/GPU-Framezeit, geladene Texturen/Assets).
- Framegenau dynamische Render Scale/quality presets nur, wenn zuverlässig und ohne ständiges Flackern. Sichtweite, Posterlesbarkeit, Gegnerwahrnehmung und Gameplay-Balance bleiben auf jedem Profil kontrolliert. Renderqualität, aber nicht Welt- und Spiellogik, adaptieren.
- Beim Wechsel zwischen zehn Levels müssen ungenutzte Meshes, Texturen, Materialinstanzen, Soundquellen und event hooks freigegeben werden. Wiederhole Wechsel und Neustarts und teste langsame Speicherzunahme. Context loss Recovery oder saubere Meldung statt kaputtem Canvas.


## 11. Entwicklungsphasen und verbindliche Gates

Arbeite zielorientiert bis zum höchsten real erreichbaren Meilenstein, nicht bloß bis zu einer hübschen Readme. Die Phasen sollen bei begrenzter Cloud-Laufzeit fortsetzbar sein. Vermeide monatelange Architekturarbeit ohne Spiel. Jedes Gate verlangt einen lauffähigen Zwischenstand, reproduzierbaren Build, konkrete Nachweise und keine erkannten kritischen Regressionen.

| Phase | Ergebnis / Arbeit | Gate |
|---|---|---|
| A — Audit | Repo/Legacy/Assets prüfen; Risiko-, Lizenz- und Feature-Inventar; Architektur und CI-Skripte festlegen; erste Browser-Szene. | Baseline dokumentiert, npm ci/typecheck/build laufen tatsächlich, Browserstart nachgewiesen. |
| B — Core | State Machine, Controller, Input, Weltkollision, Licht, Audio, Map, Poster-IDs/3-6-9, Schrank, Gegner, Capture, Exit, Save. Testszene zum schnellen Durchlaufen aller Mechaniken. | Automatisierte Kernlogik-Tests grün; vollständiger spielbarer Loop (auch mit Testgeometrie) plus Fehler-/Restart-Test. |
| C — Vorkuta Vertical Slice | Echte hochwertige Architektur/Innenräume, Terrain, Schnee, Leuchtfenster, Geschichte, Bürger-Intro, Milizmodell/Animation, Poster, Ambient, echte Wegführung, UI und Einstellungen. | Vorkuta komplett vom Start bis 9/9 und Exit spielbar, Fatal-Jumpscare und erneuter Start funktionieren, reale Screenshots, keine QA-Blocker. |
| D — Premium-Menü / Input / Kampagnenkern | Studio, Hauptmenü, Kapitelwahl, Gamepad, Settings, Lokalisierung, Archiv, Fortschritt, Loading/Ende. | Alle Buttons geprüft; echte Save/Reload, Gamepad-Simulation sowie reale Pad-Prüfung soweit möglich, UI-Screenshots bei 16:9/16:10. |
| E — Levels 02–05 | Norilsk, Murmansk, Leningrad, Wolgograd nacheinander. Gemeinsame Kit-Bibliothek mit jeweils eigener Silhouette, Assets, Wetter, Geometrie, neun erreichbaren Postern und Signature-Mechanic. | Für jedes Level vollständiger Quest-/Exit-Test, Innenräume, Screenshot, kein defektes Kapitel. |
| F — Levels 06–10 | Swerdlowsk, Nowosibirsk, Magadan, Wladiwostok und Moskau inklusive Story-Finale. | Alle zehn Kapitel durchgängig verbunden, 90 eindeutige Poster, Credits und Replay. Keine identischen Level-Recolors. |
| G — Polish/Balance/Optimierung | Sichtbarkeit, Schritt- und Chase-Tuning, Verstecke, Material-/Animation-Polish, historische Konsistenz, UI, Performance und Mobilfallback. | Testmatrix, Messwerte, dokumentierter manueller Spieltest soweit möglich, keine schwerwiegenden Regressionen, Assetregister vollständig. |
| H — Release | Build, Preview, Deployment in autorisierte Umgebung, User Guide, versionierter Release/Commits, finaler Test der erzeugten URL. | Erfüllte Definition of Done; konkrete getestete URL oder eindeutiger Deployment-Blocker, ehrlicher Status. |

Wichtig: Phase B-Testgeometrie ist ein internes Entwicklertool, nicht die gewünschte visuelle Endfassung. Nicht in zehn Leveln Würfel-Maps erstellen, nur um numerisch fertig zu werden. Vorkuta zuerst hochwertig und gründlich testbar, dann Asset-Bibliothek und bewährte Mechanik in die verbleibenden individuellen Kapitel übertragen. Falls ein kompletter Level aufgrund realer Beschränkung fehlt, nicht einen Lock-Screen oder Recolor als fertig verkaufen. Fortsetzbaren Stand abliefern.

Arbeite mit kleinen, verständlichen Git-Commits nach funktionalen Gates: z. B. engine bootstrap, core loop, map regression fix, vorkuta environment, militia rig, menu & settings, level 02 usw. Keine Änderungen ohne Bezug, kein Fix, der frühere Assets entfernt. Aktualisiere PRODUCTION_STATUS.md je Gate mit Datum, Commit, fertig/In Arbeit/blockiert, Tests, Screenshots/Run-IDs, verbleibende Schritte. Bei späterer Session diese Datei zuerst lesen. Wenn die Cloud Aufgaben im aktuellen Lauf nicht vollständig leisten kann, nicht „über Nacht schon fertig“ versprechen.

## 12. Teststrategie — frühere Spielzerstörung darf sich nicht wiederholen

Der Auftraggeber hat oft erlebt, dass neue Updates zu Script-Fehlern führten, integrierte Modelle verschwanden, Charaktere nicht animiert wurden, Poster nicht mehr angezeigt wurden oder der Gegner nichts tat. Deshalb ist Qualitätssicherung hier eine zentrale Produktfunktion.

### 12.1 Automatische Prüfungen
- Clean install mit Lockfile, Build und TypeScript-Prüfung ohne ungelöste Fehler. ESLint bzw. passende statische Analyse. Unit-Testframework wie Vitest, wenn passend.
- Pure logic: Poster-ID Registry (9 pro Level, 90 gesamt), Batch-Freischaltung 1–3/4–6/7–9 bei jeder Permutation innerhalb einer Gruppe, Duplicate collect, Resume/Reset, ungültige IDs, Exit-Gate, Kampagne/Unlock, Save-Migration und korrupte Daten.
- UI/Map: active markers from world state, korrekte World-to-map-Projektion für bekannte Punkte, richtige Live-Spielerrichtung, 3/6-Update bei offener Karte, M nicht Pause, Bewegung & Chase laufen beim Overlay, kein Marker für eingesammelte Poster, Ausgang sichtbar bei 9.
- Flashlight: normal an/aus, Verbrauch, erfolgreicher Stun genau −10 Prozentpunkte, 5 s Sperre in aktiver Spielzeit, Batteriegrenzen, ungültige Reichweite/Winkel/LOS, Gegner tatsächlich gestoppt, Pause und Tab-Wechsel. Gleichzeitige Eingaben und gedrücktes F.
- Enemy state machine: Stage 1/2 hör- bzw. sichtbar; Stage 3 → tatsächlicher Chase; LOS break → Search; wiedererkennen → Chase; Capture nur bei validen Zuständen, kein Angriff durch Wand; korrektes Pathfinding um Gebäude, keine geschlossenen Türen durchlaufen, Zeiten deterministisch.
- Locker: sicherer Einstieg vor Verfolger, Eintritt zu spät und gesehen → Untersuchung/Capture, verlassen ohne Clipping, Schrank-/Capture-State bei Restart zurückgesetzt. Player wird nicht gleichzeitig als frei laufend und versteckt geführt.
- Collision: Wände, Ecken, Türöffnung, Treppe, Bodenkanten, Hang, Spawn, Poster- und Exit-Reichweite, keine Durchfälle, keine Abkürzung durch Weltgrenze. Simuliere definierte Start-zu-Ziel-Pfade.
- LevelValidator für alle Levels: jede Poster-ID genau einmal, Batch korrekt, ankern an tatsächlicher Oberfläche, erreichbare Navigationspunkte, mindestens zwei begehbare Innenzonen, Start/Exit valide, Hindernis-/Door-Status korrekt, keine Schrankposition in Wand oder außerhalb Map, keine gegnerischen Spawnpunkte im Spieler-Startbereich oder Exit, Assetreferenzen lösend.
- Audio: überprüfe Footstep-Auslösung nach Distanz, keine Events bei Stillstand, realistische Walk-/Sprint-Taktung, maximal eine Capture-Auslösung, Listener-Leaks bei Restart. Audioqualität zusätzlich durch tatsächliches Hören.
- Gameplay-Zeit bei 30/60/120 FPS bzw. simulierten delta-Zeiten konsistent. Timer stoppen bei echter Pause, laufen weiter bei Karte, keine Sprünge nach Tab-Inaktivität. Spielereingaben bei Fokusverlust zurückgesetzt.
- Settings-Werte tatsächlich an Renderer/Audio/Input/Gameplay gebunden, lokale Speicherung, Grenzen, Reset, Sprache und Schrift. Input-Tests für Keyboard und simulierten Standard-Controller (wo E2E API dies erlaubt). Keine falsche Behauptung über reale Controller-Hardware, wenn sie nicht verfügbar ist.
- Lifetime: mehrfache Restart und Levelwechsel, keine duplizierten Renderloops, Eventhandler, AudioNodes oder fortlaufend geladene alte Assets.

### 12.2 Browser-End-to-End und echter Spieltest
Nutze Playwright oder vergleichbares im Cloud-/CI-System, Chromium und wenn verfügbar WebKit. Installiere Testbrowser ausschließlich in der Cloud. In Headless-Linux kann Software-WebGL nötig sein. Prüfe, ob die Umgebung tatsächlich WebGL rendern kann. Wenn Grafik oder Audio/GPU nicht testbar, kennzeichne die Limitation und liefere trotzdem soweit möglich Logik- und Buildtests. Nicht das Spiel auf 2D herunterstufen, nur um CI zu bestehen. Browserfehler, unhandled rejections und unerwartete Netzwerkfehler sammeln und als Testfehler behandeln.
Testen:
1. Startseite lädt das echte Menü ohne Blank Screen; Start, Intro, Überspringen, tatsächlicher First-Person-Canvas; Assets ohne 404.
2. Steuerung durch Tastatur bzw. automatisierten Input in reale Szene. Wenn Pointer Lock in Headless eingeschränkt ist, nutze gezielte Testadapter für reproduzierbare Bewegungen, ohne den eigentlichen UI-/Core-Pfad zu ersetzen. Getrennt echte User-Gesten prüfen soweit möglich.
3. Vorkuta vollständiger Run durch alle neun Poster (mit realem Collider- und Interaktionspfad), Map-Öffnung während des Laufens, Batch-Umschalten 3/6, Gegner ab 1 und Chase ab 3, Stun und Cooldown, erfolgreicher Schrank, Tod bei zu spätem Schrank, Restart, erneut bis 9/9 und Ausgang.
4. Für jedes Kapitel Start/Spawn, Laufpfad zu sämtlichen neun Poster-Wandankern, tatsächliche Interaktion, Flucht-/Schrank-/Stun-Tests, freigeschalteter Exit und Übergang. Teste nicht einfach direkt den Zähler auf 9 zu setzen und dann zu behaupten, es sei ein Spieltest. Test-API darf deterministisch starten und echte Aktionen steuern; zusätzlich Liveness/Navigation/Rendering belegen.
5. Mindestens eine komplette Kampagnenfortschrittssimulation mit echter Level-Sequenz und korrektem Save/Reload, finale Auflösung/Credits und Replay. Falsche/unzulässige Level-ID sicher abweisen.
6. Menüpunkte, Settings-Anwendung/Reset, Sprache, Kapitelwahl, Game-Over/Resume, Karte und Inventar, Vollbild/Pause/Fokus, sichtbare Cursor-Recovery.
7. Teste Build sowohl im normalen Preview-Server als auch unter realem Deployment-Unterpfad. Case-sensitive Linux-Dateinamen; keine absoluten lokalen Dateipfade. Keine stille 404 nach Browser-Refresh.
8. Vor Release muss mindestens ein manueller/visuell inspizierter Test pro priorisiertem Kapitel stattfinden soweit Browserwerkzeug verfügbar. Dokumentiere, ob echte Bedienung, automatisierter Run oder nur statische Validation möglich war. Keine Testabdeckung erfinden.

### 12.3 Visuelle Abnahme und Artefakte
Speichere sinnvolle, real aus der Spielszene gerenderte Screenshots (z. B. docs/evidence/ oder CI-Artifact, Größe optimieren). Keine generierten Konzeptbilder als Ingame-Screenshot ausgeben. Mindestbilder:
- Hauptmenü mit Studio-Branding und Titel; Kapitelwahl; Settings; Sprache/Controller-Layout; Game-Over.
- Vorkuta Intro mit vollständig sichtbarem Charakter, First-Person nach unten mit Taschenlampe und Händen, Außenhof mit Schneefall/Nebel/Leuchtfenstern, Kulturhaus/Obelisk/Denkmal, echte Innenraumtreppe, historisches Poster an der Wand, Karte bei 0/3/6/9, Miliz nahe im Chase, Blick aus Schrank, Stun.
- Je weiterem Kapitel: charakteristischer Außenblick, begehbarer Innenraum, repräsentativer Verfolgungs-/Landmarkenblick. Finale/Credits.
- Screenshots bei mehreren Seitenverhältnissen und Low/High-Einstellung. Inspiziere tatsächlich, ob Fenster, Materialien, Schatten, Character-Scale, Poster, Nebel, Schnee, lesbares UI, Texturen, Kollisionseindruck und unterschiedliche Stadtsilhouetten stimmen. Fix sichtbar falsche Renderings vor Abschluss. Wenn Tools keine visuelle Inspektion zulassen, berichte das.

### 12.4 Manuelle Mac-Abnahme für den Auftraggeber
Liefere nach Bereitstellung einen kurzen konkreten Testplan (ohne Entwicklerinstallationen): im Browser URL öffnen → Intro → WASD/F/E/M → 3 Poster sammeln und nächste Marker prüfen → bis Stage 3 und Miliz begegnen → Flashlight Stun und Sperre prüfen → Schrank rechtzeitig und zu spät prüfen → Game over/Restart → 6/9 und Exit → nächste Stadt → Controller per Bluetooth/USB verbinden und Menü/Spiel prüfen. Optionen testen und ggf. Low/Medium wählen. Falls Safari oder Chrome spezifische Einschränkungen tatsächlich beobachtet werden, beschreibe sie. Keine als getestet behauptete reale Mac-/Gamepad-Leistung ohne Hardware.

## 13. CI, Verpackung und Online-Spielbarkeit

GitHub Actions soll bei Push/PR auf den geeigneten Branches einen reproduzierbaren Build ausführen. Schreibe Workflow-Dateien in .github/workflows/:
- CI: checkout, nach offiziellem Setup korrekte Node-Version, npm ci, typecheck, lint, unit, level/asset validation, build. Wenn möglich Playwright-Installation in CI, Headless E2E, Screenshot-/Log-Artifact bei Fehlversuch und optional erfolgreicher Abnahme. Nutze passende Timeouts und Dependencycache; nicht Tests durch continue-on-error grün färben.
- Deployment separat, nur mit vorhandener Autorisierung und korrekter Branch-/Pages- oder Hosting-Konfiguration. Mögliches Ziel GitHub Pages oder Cloudflare Pages, abhängig von bestätigter tatsächlicher Umgebung. Bei öffentlichem Repository nur freigegebene, weiterverbreitbare Assets und keine privaten Notizen/Originale im öffentlichen Build. Nicht ohne Zustimmung neue Accounts, Kosten oder Sichtbarkeit ändern. Verifiziere, dass Pages tatsächlich aktiviert ist und der Status der Deployment-Action erfolgreich. Falls nicht aktiviert oder Rechte fehlen, liefere den geprüften dist-Build und genaue Schritte, um die Preview/URL zu öffnen; behaupte keine fertige URL.
- Konfiguriere base path für Repository-Hosting; teste statische URLs, dynamische Imports, Assets/Font/Audio und Ladebildschirm. Keine Abhängigkeit von einer lokalen Desktop-Server-Instanz beim Nutzer. Optionaler Offline-/ZIP-Export nützlich, sofern wirklich testbar.
- Keine Secrets im Build, kein Client-Token, kein unautorisierter Upload von unbekannten lizenzierten Assets. Runtime-Spielfortschritt standardmäßig nur lokal, keine externen Trackingrequests.

Handover: tatsächliche Build- und Test-Befehle, Commit/Branch, PR sofern sinnvoll und verfügbar, Status-Links, URL (nur wenn nachweislich erreichbar und spielbar), kompakter User Guide. Die Zugriffsmöglichkeit für einen normalen Nutzer ohne Git- oder Node-Kenntnisse ist ein Hauptziel. Wenn der Auftraggeber nur ein MacBook und Browser hat, darf der Testprozess nicht voraussetzen, eine große Engine zu installieren.

## 14. Definition of Done — harte Abschlusskriterien

Nenne Version 1.0 nur „fertig“, wenn die folgenden Punkte tatsächlich erfüllt sind, oder erkläre klar, welche fehlen. Priorität: ein stabiler und schöner spielbarer Kern; von dort zur vollständigen Kampagne. Ein schöner Trailer, ein leerer Levelselector oder neun unverknüpfte 3D-Szenen ist KEIN vollständiges Spiel.

### P0 — Release-Blocker
- [ ] Browser startet ein echtes 3D-Spiel ohne unbehandelte Script-/Assetfehler.
- [ ] Vorkuta vollständig, begehbare historische Wohnarchitektur, Schnee, Nebel und sichtbare Fenster, Poster an echten Wänden, begehbare Innenräume.
- [ ] Spieler körperlich sichtbar, animierte Figur und funktionsfähige Intro-Kamerafahrt; First-Person Viewmodel statt Quader.
- [ ] Gegner eindeutig erkennbar, hörbar, animiert, ab erstem Poster sichtbar, ab drittem echte Jagd, tatsächlicher fataler Jumpscare mit sauberem Game-Over und Restart.
- [ ] 9 eindeutige Poster pro fertigem Kapitel, 3-6-9-Marker auch im laufenden Overlay, M-Karte erlaubt Bewegung, E kontextuelle Interaktion/Inventar.
- [ ] Flashlight-Stun wiederholt einsetzbar, genau 10 Prozentpunkte Energie pro Erfolg, 5 s Sperre, keine triviale Unbesiegbarkeit.
- [ ] Sichere und zu späte Schranknutzung liefern unterschiedliche, reproduzierbare Konsequenzen.
- [ ] Voll funktionsfähige Kollision, Türen, begehbare Pfade, keine unreparierten Bodenglitches, keine aus Versehen erstellbaren Softlocks.
- [ ] Kapitelabschluss am Exit, dauerhafter Kampagnenfortschritt, tatsächlicher Übergang in nächste freigeschaltete Karte.
- [ ] Alle zehn individuell gestalteten Städte mit 90 validen, erreichbaren Postern vor finalem Full-Release; Credits/Fazit nach Moskau.
- [ ] Alle eingesetzten Assets existieren im tatsächlichen Build und sind mit Quelle/Lizenz belegt.
- [ ] Clean Build, automatisierte Kernlogik-/Integrationsprüfungen, überprüfbare Browser-Evidenz; keine ausgelassenen Fehler als „passed“ markieren.

### P1 — Produktqualität
- [ ] Originales hochwertiges Hauptmenü und Studio-Branding, bestätigtes Logo falls vorhanden, sonst ehrlicher Textfallback.
- [ ] Voll bedienbare Optionen, Speichern, Tastatur-/Gamepad-Steuerung, 16:10/16:9 Layout, relevante Accessibility-Einstellungen, DE/EN/RU.
- [ ] Individuelle Wetter-/Licht-/Audio-Identität aller zehn Städte; erkennbare Monumente, Mosaike und historisch inspirierte Architektur. Echte Levelvariation, keine Clone-Maps.
- [ ] Zeitlich glaubwürdige originale Audioelemente, rhythmische Schritte, räumliche Gegnerhinweise, abgestufte Horrorereignisse.
- [ ] Visuelle Screenshots und dokumentierte Prüfungen auf dem tatsächlich verfügbaren Host. Performance-Ziel und tatsächliche Messergebnisse auseinanderhalten.
- [ ] Installationsfreier Online-Playtest auf verfügbarer veröffentlichter/Preview-URL; wenn Hosting noch Freigabe erfordert, präzise blockierte Schritte und getesteter Build statt Fake-Link.

### P2 — Erweiterungen erst nach stabilem P0/P1
Touch-Optimierung, mehr zusätzliche Poster, optionale Challenges/Speedruns, alternative Schwierigkeitsmodi, weitere subtile Animations- und Ambientdetails. Keine elfte Stadt ohne neue Freigabe. Kein Multiplayer, kein Gacha-/Shop-System und keine irrelevanten Zusatzfeatures. Qualität statt Scope Creep.

## 15. Übergabeformat und Arbeitsbeginn

Wenn du den Auftrag beginnst, antworte knapp mit:
- erkanntem Repo/Branch und vorhandener Legacy-Datei/Logo/Assets (oder „nicht vorhanden“),
- gewählter Architektur und grobem Phasenplan,
- anschließend tatsächlichen Code-/Asset-Arbeiten, nicht bloß erneut einer Planung.

Während der Arbeit liefere periodisch belastbare Fortschrittsinformationen: Was ist wirklich umgesetzt? Was ist gerade getestet? Welche Assets sind konvertiert *und* gerendert? Welche Meilensteine sind noch offen? Keine künstlichen Prozentzahlen oder erfundenen Zeitversprechen. Jede wichtige Entscheidung oder Abweichung im Statusdoc. Arbeite bei fehlender optionaler Datei mit dokumentiertem Fallback weiter und blockiere nur bei tatsächlich erforderlichem Zugriff/Freigabe.

Wenn ein Cloud-Lauf endet, hinterlasse einen startfähigen Arbeitsstand und einen kleinen Fortsetzungsprompt mit konkretem Commit, offenen Tasks, Fehlern und Testkommandos. Bei einem neuen Lauf: zuerst tatsächlichen Status prüfen, keine erneute unnötige Komplett-Neuentwicklung.

Zum Schluss liefere:
1. Spieltitel, tatsächlich erreichte Version, Branch/Commit/PR.
2. Geprüfte Play-URL, sofern verfügbar, und genaue Startanleitung für den Mac-Browser; andernfalls präziser Preview-/Deploymentstatus.
3. Welche Kapitel vollständig spielbar sind, Posteranzahl, welche Funktionen fertig sind und welche noch nicht.
4. Screenshots der tatsächlich gerenderten Szenen, Test- und Workflow-Ergebnisse mit konkreten Befunden; ungetestete Plattformen deutlich benennen.
5. Liste der genutzten Originalassets und Assetlizenzen, tatsächliche Bild-/Modell-/Audioqualität, fehlende Originaldateien/Logo.
6. Auflistung von Bugs/Limitierungen, insbesondere Performance, Mobil/Gamepad, historische Unsicherheit, nicht ausgeführte Tests. Keine versteckten Defizite.
7. Kurzer Nutzer-Guide und Prioritäten für einen weiteren Update-Prompt (falls nötig).

**Beginne jetzt. Du hast einen vollständigen Produktionsauftrag, nicht lediglich eine Liste von Wunschfeatures. Liefere den bestmöglichen realen, stabilen und vor allem atmosphärisch glaubwürdigen Entwicklungsstand. Die ursprüngliche Idee von Niklas Boketta bleibt im Zentrum: ein sowjetisches Horrorerlebnis, das sich nicht wie ein generisches Baukastenprojekt anfühlt.**

// ENDE DES MASTER-PRODUKTIONSAUFTRAGS
