# Plan Release: Track. wird die öffentliche App

Für die Arbeit über mehrere Sitzungen. Jede Sitzung an diesem Thema liest diese Datei zuerst und hält sie aktuell. Befragung vom 16.12.2026 (drei Runden).

## Ziel
Track. ist Bereich für Bereich so gut, dass Fremde von ihrer bisherigen App wechseln (Gym: Alpha Progression, Hevy), ohne Hilfe starten und bleiben. Veröffentlicht wird erst, wenn alles steht, dann direkt als richtige App im App Store, kostenlos.

## Entscheidungen
- 16.12.: Die native Fitness-App ist eingestellt, ihr Repo gelöscht (sein Wort: „verbuggt und hässlich, Track. ist viel besser“). Gebaut wird an Track. weiter, Stück für Stück.
- 16.12.: Eine App, ein Code. Fremde sehen Heute, Training (Gym, Cardio) und Gesundheit (Gewicht, Schlaf, Erholung, Alter); Finanzen und Planer bleiben nur bei ihm.
- 16.12.: Kein Link vorab. Die heutige iPhone-App (Inhalt `index.html`, Swift für Widgets, Health, Watch) geht in den App Store; kein Neubau in Swift.
- 16.12.: Kein fester Endpunkt. Erst alles perfektionieren, jedes für sich: Gym, dann Cardio, dann Gesundheit (Alter, Schlaf, Erholung).
- 16.12.: Für Fortgeschrittene und Einsteiger, also mit Plan-Generator für Gym und Laufen. Maßstab sind die teuren Apps (Gym: Alpha Progression, RP Hypertrophy, Fitbod; Laufen: Runna): Funktionen besser nachbauen, im eigenen einfachen Design, kostenlos. Er schickt Beispiele.
- 16.12.: Erst Deutsch und kg; Englisch und lb als eigenes Paket vor dem App Store.
- 16.12.: Körpergewicht bei Übungen mit dem eigenen Körper: Schalter ja/nein je Übung (v302), bei „ja“ immer der gleitende Schnitt (7 Tage, Wert des Trainingstags, Lücke: letzter davor, sonst erster danach), rückwirkend; nicht mehr fest 90 kg. Der Katalog bringt still einen Anteil mit (Klimmzüge 100 %, Liegestütze rund 65 %).
- 16.12.: Alle Gym-Rechnungen von Hand nachrechnen, vom Satz bis zum Jahr; ein frischer Prüfer rechnet gegen. Keine Rechenfehler.
- 16.12.: Gym-Plan ohne Reihenfolge (seine Wahl A): Haken an jeder trainierten Einheit, bis alle einmal dran waren, dann alle leer. Kein Ring „dran“, kein Knopf „… starten“, kein Überspringen; ein Tipp auf die Zeile startet.
- 16.12.: Katalog „muss premium sein“: 534 geprüfte Übungen, jede mit „Setup“ und „Ausführung“ in zwei bis vier Punkten, Figur mit den Muskeln statt Foto (Wahl A); eigene Zeichnungen für die wichtigsten 50 später; keine Videos. Fotos, Videos und Texte fremder Apps werden nicht übernommen.
- 16.12.: Reihenfolge im Gym: Rechnungen; Plan ohne Reihenfolge; leerer Start und „Alle Daten löschen“ (seine drei Pläne gehen nicht mehr an neue Geräte); Katalog mit „Übung wählen“ und Blatt der Übung; Austauschen mit Ausstattung; Basis des Generators (der alte aus v283 als Start); danach Import (Hevy, Strong), Notiz je Übung, Aufwärmsatz, Übungen auf Zeit.
- 16.12.: Nachtsessions: alles bleibt auf dem Zweig, nichts geht auf sein iPhone; beim Aussehen wird die Empfehlung gebaut, morgens liegen drei Varianten als Bilder und eine Vorschau zum Antippen bereit; er entscheidet Stück für Stück.

## Offen
- [ ] Apple-Prüfung: Geht die Bauart durch (Web-Inhalt in einer Swift-Hülle, neue Fassungen von selbst von Pages)? Vor dem Einreichen klären.
- [ ] Aussehen wie Apple (seine Frage 18.12. zur Lauf-Seite im Stil von Fitness): Vor dem Einreichen prüfen gegen App-Store-Richtlinie 5.2.5 (keine App, die einer Apple-App zum Verwechseln ähnlich sieht) und 4.1 (Nachahmung). Aufbau (Raster, Tabelle, Kurven, Karte) ist üblich und erlaubt; zum Verwechseln wären feste Fitness-Farben je Wert zusammen mit Läufer-Symbol, Wörtern und Reihenfolge wie dort. Für die öffentliche Fassung eigene Farben und Track.-Schrift (wie Variante C), keine Apple-Symbole oder Ringe, „Apple“ nie im Namen oder in der Werbung. Bei der Karte (MapKit-Bild) prüfen, ob Apple-Karten-Logo und Hinweis „Rechtliches“ dazu müssen.
- [ ] Entwicklerkonto bei Apple (99 € im Jahr): sein Knopf, erst wenn alles steht.
- [ ] Vorbilder für den Generator: wartet auf seine Beispiele.
- [ ] Stillstand, „Nach Pause leichter“ und leichte Woche (aus v283): sein Wort war „später“; siehe Scheibe G0.

## Scheiben
Gym (Nachtsession 16./17.12.):
- [x] G0 Grundlage: Das Paket aus v283 (Commit `f10db2f`, entfernt in `3c47c69`) liegt wieder auf dem Stand v302. Fertig, wenn `node tests/alle.js` „Alle Tests stimmen“ meldet.
- [x] G1 Rechnungen: jede Gym-Rechnung von Hand nachgerechnet, Körpergewicht auf den Schnitt, Empfehlung bei großen Schritten. Fertig, wenn die Prüfungen mit Handwerten stimmen und der frische Prüfer keinen Fund offen lässt.
- [x] G2 Plan ohne Reihenfolge. Fertig, wenn Tests und der Weg „1 und 3 trainiert, 2 bleibt offen“ stimmen.
- [x] G3 Leerer Start, „Alle Daten löschen“, seine Pläne nicht mehr im Start. Fertig, wenn ein neues Gerät leer beginnt und sein Gerät unverändert bleibt.
- [x] G4 Katalog premium: Texte „Setup“ und „Ausführung“ für alle Übungen, Figur mit Muskeln, Blatt der Übung. Fertig, wenn jede Übung Text hat, ein zweiter Helfer die Texte geprüft hat und die Reihe `katalog` stimmt.
- [x] G5 Austauschen mit Ausstattung. Fertig, wenn die Reihe `tausch` stimmt.
- [x] G6 Basis des Generators. Fertig, wenn die Reihe `generator` stimmt.
- [x] G7 Abschluss der Nacht: alle Tests, Grenztage, Bilder A/B/C, Vorschau, Bericht in `PROGRESS.md`; dritter Prüfer (frisch, nur Diff und Prüfliste) mit 9 Funden und vierter Prüfer zu deren Korrekturen mit 6 Funden, alle nachgeprüft und behoben oder als Entscheidung notiert.

Danach, je eine Sitzung:
- [ ] Import aus Hevy und Strong; Notiz je Übung; Aufwärmsatz; Übungen auf Zeit.
- [ ] Generator an seinen Beispielen messen und ausbauen.
- [ ] Cardio mit Lauf-Generator; Gesundheit; Englisch und lb; App Store.

## Für das Abschluss-Audit
- (sofort eintragen: Zweifel, Messungen, ungeprüfte Annahmen)
- Nacht 16./17.12., ungeprüfte Annahmen: Anteile des Körpergewichts je Übung (`ka=`; Liegestütze 65 % nach Ebben 2011, Beine aus Segmentmassen geschätzt); 75 kg ohne Wiegung (`BW_OHNE`); Schwelle großer Schritt `GROSS = 2` und Deckel „acht über dem oberen Ende, wenigstens 3 Wdh“.
- Regeln, die ein Urteil sind: Rekord und Pokal brauchen beide Vergleiche (eigenes Gewicht des Tages und gleiches Gewicht); Stillstand rechnet alle Einheiten mit dem Körpergewicht der letzten; Kraft, Tempo und Kurve mit dem des Tages.
- Nicht über die Oberfläche prüfbar und darum nur gelesen: Schutz in `exKurve` gegen Rauschen der Waage; Körpergewicht vom Tag des laufenden Trainings über Mitternacht (`bwT`).
- Offen (sein Wort nötig, Liste in `PROGRESS.md`, „Offene Probleme“): vierter Satz als Dropsatz (`kDi`), Schnitt aller Sätze (`einWert`), Gleichstand im Stillstand, sehr kleine Gewichte (Verdopplung), Pokal gegen höchstes angezeigtes 1RM.
- G7, neue Regeln, die ein Urteil sind: Pause und leichte Woche, wenn das Zusatzgewicht nicht reicht (Wdh zwischen „ohne Zusatzgewicht“ und „Gewicht reicht genau“, geradlinig nach Anteil); eine volle Runde von damals bleibt voll, auch wenn später eine Einheit dazukommt.
- Texte der Anleitung: von Helfern geschrieben und von zwei weiteren gegengelesen, nicht von einem Menschen mit Trainerschein. Die Figur ist eine Skizze, keine Anatomie: 18 Muskelgruppen des Katalogs, keine Unterteilung (z. B. oberer und unterer Brustmuskel).
- `tests/start-gym.json` enthält seine drei Pläne (wie zuvor der Block `start-gym`, für den er Ja gesagt hatte); ihn fragen, ob das im öffentlichen Repo so bleiben darf.
- Messung: `index.html` wuchs durch die Texte um rund 160 KB auf 1,5 MB; Ladezeit am iPhone nicht gemessen.

## Nicht Teil der Aufgabe
- Ernährung, Freunde, Coach, eigene Watch-App, Videos je Übung, RPE.
