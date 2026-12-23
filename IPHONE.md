# iPhone-App (ios/)

Eine Hülle um `index.html` (WKWebView) plus Widgets, Schnelleingabe und Kurzbefehle. Ziel iOS 18, Projekt über XcodeGen (`project.yml`).

## Nie ändern (sonst sind seine Daten weg)
Adresse `planerapp://lokal/index.html` (daran hängt der Speicher), Kennungen `de.trackapp.planer` und `.Widget`, App-Gruppe `group.de.trackapp.planer`, Adresse `planerpunkt://`.

## Nachrichten
- Web → App (`art`): `bereit`, `stand` (tag, nz, nn, wg, akz, kals, kal, erZ, erG, kalNein, sicherung), `sicherung` (name `planer-sicherung-JJJJ-MM-TT.json`, text), `ordner`, `ordnerWeg`, `haptik`, `termine`, `terminAn`, `termin`, `terminWeg`, `einstellungen`.
- App → Web (`window.TrackHuelle`): `info`, `termine`, `terminFehler`, `eingang`, `gesichert`, `sichern`, `neu`.
- Eingang (App-Gruppe, `eingang.json`): `notiz` (x), `notizWeg` (nid), `kalwahl` (kal). Gestrichen wird nur, was die Web-App bestätigt.
- Wege aus dem Widget: `planerpunkt://schnell/notiz|termin` (nur das Eingabefeld), `planerpunkt://neu/notizen|kalender|uni`, `planerpunkt://neu/x?was=kalender:JJJJ-MM-TT` oder `was=notiz:<Kennung>`.

## Widgets (`Gemeinsam/Ansichten.swift`, `Widget/PlanerWidget.swift`)
- Kalender (klein, mittel, groß mit Monat), Notizen (klein, mittel, groß, Sperrbildschirm), Kalender & Notizen (groß: Woche, Termine, Notizen; wer wenig hat, gibt Platz ab), Nächster Termin (Sperrbildschirm), Knöpfe Notiz und Termin im Kontrollzentrum.
- Notizen kommen aus `stand.json`, Termine liest das Widget selbst aus dem Kalender (`Tagesblick`), sonst aus `termine.json` der App.

## Bau
- Am Mac `bash ios/bau.sh`: baut für Simulator und iPhone, prüft sich selbst (dreimal Start, Kalender, Eingang, Sicherung, Schnelleingabe), macht Bilder; `ios/Planer.ipa` entsteht nur, wenn alles stimmt.
- `bash ios/mac.sh`: mit seiner Apple-ID direkt aufs iPhone (Kabel oder WLAN), ohne SideStore.
