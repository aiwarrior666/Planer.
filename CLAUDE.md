# Planer. – Projektwissen (App-Stand v334)

Aarons Gedächtnis liegt im Repo `aiwarrior666/Obsidian`. Zu Beginn über den Server laden (`gedaechtnis_laden` mit `projekt` „planer“) und dessen Regeln befolgen; Stand und Entscheidungen dort festhalten. Das Ausführliche bleibt hier.

## Was die App ist
- „Planer.“ (mit Punkt): seine App für **Kalender, Notizen, Uni** auf dem iPhone, sonst nichts (sein Wort 23.12.2026: „ich brauche NUR Kalender, Notizen, Uni, Rest kann vorerst archiviert werden“). Drei Widgets: Kalender, Notizen, beides zusammen groß.
- Herkunft: am 19.12.2026 1:1 aus Track. v308 kopiert, am 23.12. auf drei Bereiche reduziert und ins Aussehen von Stride. v332 gebracht. **Der volle alte Stand** (Woche, Arbeit, Finanzen, Gym, Gesundheit, alle Notizen und Tests dazu) liegt im Zweig `archiv-v308`. Etwas zurückholen: dort nachsehen, nicht neu erfinden.
- Aussehen: `DESIGN.md` im Repo `aiwarrior666/Track.` gilt auch hier (nur dunkel, Titelpunkt in der Signaturfarbe, Gewähltes im Glas-Ring, Schrift und Rundung nur über Variablen, Tippflächen ab 44). Ändert Stride. das Design, hier nachziehen.

## Dateien
- `index.html`: die ganze App (CSS, Blätter als `<dialog>`, ein Script). Abschnitte im Script: `grep -n '/\* ---------- ' index.html`. Eigenes CSS am Ende des `<style>` unter „Planer. (v333)“.
- `sw.js`, `manifest.webmanifest`, `icon-*.png`, `start/`: Web-App. `ios/`: iPhone-App (`IPHONE.md` lesen vor jeder Arbeit daran). `tests/alle.js`: alle Prüfungen (rund 15 s). `PROGRESS.md`: Stand und Offenes.
- Auslieferung: GitHub Pages aus `main`, https://aiwarrior666.github.io/Planer./ ; die iPhone-App holt neue Fassungen von dort selbst, sobald die Nummer höher ist.

## Daten (nie verlieren)
- Ein Eintrag `takt.v1` = `{ S, LY, W, MF, MY, T, K, N, E }`, die Namen bleiben (alte Sicherungen und Stride. lesen sie). Benutzt werden nur `N` (notes, uni) und `E` (Einstellungen). **S, LY, W, MF, MY, T, K** sind Archiv: gelesen und Zeichen für Zeichen wieder geschrieben (`ARCHIV`), nie geändert; ebenso in `N` die Arbeitszeiten (`work`), der Wochenplan (`wp`) und Altes. `tests/alle.js` prüft das.
- Ändern nur über `ndoc.patch({…})` (`null` löscht, bleibt als Schlüssel stehen) und `setE()`. Neue Felder in `normN` bzw. `normE` eintragen.
- Sicherung: Eine aus Stride. (oder Track.) wird eingelesen, übernommen werden Notizen, Uni, Arbeit, Finanzen; Gym, Läufe, Gewicht bleiben in Stride. Die eigene enthält sie deshalb nicht (sonst überschriebe sie dort Neueres).
- Termine liegen nur in Apples Kalender; die App liest und schreibt über die iPhone-App (`kal…`, `TrackHuelle.termine`). `takt.termine` ist nur ein Ausschnitt für den schnellen Start.

## Code
- Nutzertexte und Kennungen immer durch `esc()`. Blätter über `openDlg()`/`closeDlg()`, Fokus sofort mit `fokus()`. Farben nur über Variablen. Bewegung fragt `ruhig()`.
- Je Bereich eine `render…`-Funktion; Klicks: `data-h` (Kalender, Einstellungen), `data-n` (Notizen, Uni), `data-c` (Kalender im Vollbild).
- Verbindung zur iPhone-App: `hPost({ art, … })` hin, `window.TrackHuelle` zurück. Namen und Felder nur ergänzen, nie umdeuten (Liste in `IPHONE.md`).

## Veröffentlichen
- `index.html` geändert: Nummer in `<span class="ver">v334</span>`, `sw.js` (`takt-v334`) und der Überschrift hier gemeinsam hochzählen, nie dieselbe zweimal. Die Stelle mit `ver` bleibt Zeichen für Zeichen so.
- Vorher `NODE_PATH=<ordner mit playwright> node tests/alle.js` grün; dann nach `main` (dauerhaft erlaubt, landet auf seinem Handy).
- Öffentliches Repo: keine Schlüssel, keine Dateien oder Zahlen von ihm.
- Die iPhone-App baut nur sein Mac, außer er sagt für einen Bau ausdrücklich „über GitHub“ (Workflow danach wieder löschen).
