# Stand

- **v333 (23.12.2026, sein Auftrag: „baue daraus iPhone-App, orientiert an Design der letzten Stride-Version, nur Kalender, Notizen, Uni, Rest archiviert, Widgets Kalender, Notizen und beides kombiniert groß“):** Drei Bereiche. Kalender: Monat mit Marken, darunter der gewählte Tag mit Terminen und fälligen Notizen, dann „Demnächst“; Stunden und scrollender Monat im Vollbild wie seit v144. Notizen wie bisher. Uni: Bogen zum Soll, Punkte je Fach, Uni-Notizen. `index.html` von 14 600 auf rund 2 600 Zeilen. Belegt: `tests/alle.js`.
- **iPhone-App 1.0 (Bau 1, 23.12., sein Wort „bau in github“, einmalige Ausnahme):** auf GitHubs Mac gebaut (Xcode 16.4), übersetzt ohne Fehler, alle Selbsttests von `ios/bau.sh` bestanden (Start, Speicher, Kalender, Eingang, Sicherung, Schnelleingabe), Bilder der Widgets angesehen. Download: Releases `iphone-1-0` (`Planer.ipa`, enthält v334). Der Workflow ist wieder gelöscht, die Regel „Apps baut nur der Mac“ gilt weiter. **Am iPhone noch nicht gelaufen.**
- **v334 (23.12.):** Abstand im Datum bei „Demnächst“; kleines Notizen-Widget zeigt nur die Fahne statt der Frist (sonst blieb vom Text nichts übrig).

# Aufs iPhone
- `Planer.ipa` laden, in SideStore über „+“. Geht SideStore nicht (Stand 21.12.): am Mac mit Kabel `bash ~/Claude/GitHub/Planer./ios/mac.sh`. Kostenlose Apple-ID: höchstens 3 Apps (SideStore, Stride., Planer.), Ablauf nach 7 Tagen.
- Neuer Bau am Mac: `git pull`, `bash ios/bau.sh`, Bilder `widget*.png` ansehen (auf langsamen Macs kann das erste schwarz sein).

# Am iPhone zu prüfen
- Kalender verbinden (iOS fragt nach dem Tipp), Termin eintragen, ändern, löschen.
- Widgets: alle Größen, Abhaken, Tipp auf Tag und Notiz, Plus öffnet nur das Eingabefeld.
- Sicherung aus Stride. einlesen; Ordner in iCloud wählen.

# Offen
- Arbeitstage aus den Server-Daten `planer-arbeit` in die App übernehmen: erst, wenn „Arbeit“ aus dem Archiv zurückkommt.
- Claude liest und schreibt noch nicht mit: Die App lädt nichts auf seinen Server (Dokumente müssten `planer-…` heißen).
