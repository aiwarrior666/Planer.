# Stand

- **v333 (23.12.2026, sein Auftrag: „baue daraus iPhone-App, orientiert an Design der letzten Stride-Version, nur Kalender, Notizen, Uni, Rest archiviert, Widgets Kalender, Notizen und beides kombiniert groß“):** Drei Bereiche. Kalender: Monat mit Marken, darunter der gewählte Tag mit Terminen und fälligen Notizen, dann „Demnächst“; Stunden und scrollender Monat im Vollbild wie seit v144. Notizen wie bisher. Uni: Bogen zum Soll, Punkte je Fach, Uni-Notizen. `index.html` von 14 600 auf rund 2 600 Zeilen. Belegt: `tests/alle.js`.
- **iPhone-App 1.0 (Bau 1):** neu zugeschnitten, ohne Health, Gym, Server. **Geschrieben in der Cloud, noch nie übersetzt** (nur Schreibweise geprüft).

# Am Mac zu bauen
1. Repo in GitHub Desktop nach `~/Claude/GitHub/Planer.` klonen, dann `bash ios/bau.sh`. Zuerst auf Fehler beim Übersetzen achten (Widgets sind neu geschrieben).
2. Bilder ansehen: `widget.png`, `widget-unten.png`, `widget-leer.png`, `schnell-*.png`, `simulator.png`. Prüfen: nichts abgeschnitten, Zeilen füllen das Widget.
3. Installieren: `Planer.ipa` nach iCloud Drive, Ordner „Planer.“, in SideStore über „+“; geht SideStore nicht (Stand 21.12.), mit Kabel `bash ios/mac.sh`. Kostenlose Apple-ID: höchstens 3 Apps (SideStore, Stride., Planer.), Ablauf nach 7 Tagen.

# Am iPhone zu prüfen
- Kalender verbinden (iOS fragt nach dem Tipp), Termin eintragen, ändern, löschen.
- Widgets: alle Größen, Abhaken, Tipp auf Tag und Notiz, Plus öffnet nur das Eingabefeld.
- Sicherung aus Stride. einlesen; Ordner in iCloud wählen.

# Offen
- Arbeitstage aus den Server-Daten `planer-arbeit` in die App übernehmen: erst, wenn „Arbeit“ aus dem Archiv zurückkommt.
- Claude liest und schreibt noch nicht mit: Die App lädt nichts auf seinen Server (Dokumente müssten `planer-…` heißen).
