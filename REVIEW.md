# Track. – Prüfliste für jeden Review

Gilt für jeden Review: den eigenen nach dem Bauen, `/code-review` und den frischen Prüf-Agenten. Punkt für Punkt gegen den Diff und die Funktionen, die er berührt, abhaken. Entstanden aus den Funden vom 4.12. (v214 bis v216), die ein Review direkt nach dem Bauen übersehen hatte, und aus der externen Prüfung am 13./14.12. (v288: zehn Fehler, die 1.769 grüne Tests nicht zeigten).

## Vor dem Eingriff (bei jeder Fehlerkorrektur und jeder Änderung an Daten)
- Vom Alltagsschritt her: Was sieht er vor dem Tippen, was will er als Nächstes tun, woran erkennt er, dass es geklappt hat?
- In einem Satz: Was muss nach der Handlung erhalten bleiben?
- Den Fehler am alten Stand zeigen: Die neue Prüfung muss vor der Änderung rot sein. Eine Prüfung, die schon vorher besteht, belegt die Korrektur nicht.
- Gegenfall festlegen und prüfen: ein Fall, in dem die App bewusst nichts ändern darf (der gewählte Rückblick bleibt beim Tageswechsel stehen, der unabhängige Eintrag bleibt beim Einlesen, der abgelehnte Versuch lässt beide Tage gleich).
- Die kleinste Stelle ändern, die den Fehler verursacht; keine Bereinigung auf Verdacht.

## Datum und Zeiträume
- Monatsgrenzen: 1. und letzter Tag, Monate mit 28, 29, 30 und 31 Tagen. Zählt eine Eintragung am 1. oder am 31. in genau dem Zeitraum, in den sie gehört?
- Fenster über Tage (30 Tage, Woche): Wo liegt der erste Tag? Fällt am Monatsende ein Tag zwischen zwei Fenster?
- Laufender Monat und laufendes Jahr: Zählen Daten des Vormonats mit, obwohl im Zeitraum nichts eingetragen ist? Steht ein Prozent oder Wert an einem Zeitraum ohne eigene Eintragung?
- Jahreswechsel und Januar (Vorjahr, Vormonat im anderen Jahr), Februar im Schaltjahr.
- Datum nur als `YYYY-MM-DD` in Ortszeit über `keyOf`, `parseKey`, `addDays`; kein `toISOString` (UTC verschiebt den Tag).
- Daten, die eine fremde Stelle später liefert (Uhr → Health, Kalender, Server): Merkt die App, wenn sie nach dem Öffnen ankommen, oder zeigt sie den Stand der ersten Antwort, bis er sie verlässt und wiederkommt (v290)?
- App bleibt offen (Tageswechsel, nachgereichte Daten aus Health): Mit geht nur, was auf „aktuell“ stand; ein gewählter Rückblick und ein offenes Blatt bleiben, wo sie sind. Beide Fälle prüfen.

## Speichern und Bestätigen (Prüfung von außen, 19.12.)
- Bestätigt die App etwas nach außen (Eingang an die iPhone-App, „eingelesen“, Erfolgsmeldung), erst nachdem `saveLocal` gelang (`speicherFehl` vorher und nachher vergleichen). Scheitert es, nichts bestätigen und keinen Merker setzen.
- Aufträge, die wiederkommen können, legen ihren Eintrag unter der Kennung des Auftrags an (keine Kopie bei Wiederholung; Gelöschtes bleibt gelöscht).
- Viele Gruppen auf einmal (Einlesen): im Speicher der Seite sammeln (`sammeln`), ein einziges Speichern; nie ein halber Stand nach dem Neustart.
- Prüfen mit gescheitertem Schreiben (`Storage.prototype.setItem` wirft, wie in `tests/pruefung.js`).

## Zahlen und Text
- Passt die Beschriftung zur Zahl (Schnitt mit „Ø“, bester Satz ohne)? Gleiche Größe überall gleich benannt?
- Gesamtwerte: Vergleichen alle Teile denselben Zeitraum? Gehen nur Teile ein, die im Zeitraum Daten haben?
- Leere Fälle: keine Eintragung, eine einzige, nur Dropsatz, nur ohne Gewicht. Kein „0,0“, kein „NaN“, kein „–“ dort, wo ein Wert sein müsste.
- Geld in Cent, Prozent aus Cent; Rundung erst in der Anzeige.
- Eingaben: die ganze Eingabe prüfen, nicht ihren gültigen Anfang (`dec()`, `parseEur()`; „4,2,7“, „6x“, „−3“ sind Fehler). Bei einem Fehler bleibt die Eingabe sichtbar und der gespeicherte Wert erhalten; nichts wird still gestrichen oder auf 0 gesetzt.
- Rundreise: Grenzwert anlegen, wieder öffnen, unverändert speichern. Die gespeicherte Zahl ist dieselbe (Anzeige mit Tausenderpunkt „1.000“, gerundete Strecke, Punkte mit Komma).

## Daten
- Neues Feld: in der passenden `norm…`-Funktion, sonst geht es beim Laden verloren. Alte Sicherungen laden weiter.
- Geändert nur über die `…doc.patch()`-Wege; Gelöschtes bleibt als `null`.
- Das Ergebnis nach dem nächsten Laden prüfen, nicht nur die Anzeige: Was kürzt oder verwirft `norm…` (20 Sätze je Übung und Tag, 30 Übungen)? Vor dem Schreiben prüfen und melden statt abschneiden.
- Verschieben und Zusammenlegen auf ein belegtes Ziel: Bleibt, was dort stand (Werte, Anzahl, Reihenfolge)?
- Der ganze Weg: eingeben, ändern, neu laden, in einer zweiten Ansicht vergleichen. Bei Änderungen an Sicherung, Einlesen oder an Daten, die über mehrere Dokumente liegen (Jahre `MY`): sichern und in ein getrenntes Profil einlesen, alt über neu und neu über alt; die Einträge über alle Dokumente zählen, dazu einen unabhängigen Eintrag, der bleiben muss.
- Nach „Speichern und weiter“ (Enter für die nächste Notiz): Zustand und Anzeige zusammen zurücksetzen.

## Nach einer Änderung an einer Rechnung
- Alle Aufrufer der geänderten Funktion gesucht und geprüft? Kommentare und Erklärtexte („i“) nachgezogen?
- Test für den Grenzfall, den die Änderung betrifft; bei Rechnungen mit Datum `node tests/grenzen.js [reihe]`.
- Doppelte Rechnung (dieselbe Größe an zwei Stellen verschieden gerechnet)?

## Bedienung und Aussehen
- Tippfläche messen, nicht schätzen: `document.elementFromPoint` 21 px links, rechts, über und unter der Mitte muss das Teil selbst treffen (Muster in `tests/anpassen.js`). Das äußerste Teil einer Reihe und seinen Nachbarn antippen: So zeigen sich Ziele, die sich überlagern. Ein kleines sichtbares Rechteck ist noch kein Fehler; die unsichtbare Fläche (`::after`) zählt mit.
- Sprung in eine andere Ansicht: Landet er beim angetippten Ziel (richtiger Zeitraum, Zeile über der Leiste sichtbar)?
- Vorher und nachher vergleichbar machen: derselbe Zustand, dieselben Beispieldaten, dasselbe Datum, Breite, hell oder dunkel, Bewegung an oder aus. Sagt er „wie hier“ oder schickt ein Bild: zuerst das genaue Beispiel, die Seite und den Ausschnitt benennen und was gleich bleiben soll, dann bauen.
- Bewegte Werte (hochzählende Zahl, einfahrende Linie) erst nach dem Ende messen; mit „Bewegung reduzieren“ muss der Wert sofort stimmen.
- Graphen: Linie, Endpunkt, Füllung und Marker beim Ablesen getrennt prüfen (`G_RAND`, `gEnd()`, `gFlaeche()`, `scrubShow()`); der letzte Punkt ist ganz sichtbar und sein Wert ablesbar.
- Beispieldaten realistisch: Ein Fund an künstlich dichten Kurven oder überlangen Namen ist kein Grund, die Darstellung zu ändern.

## Tests und Bericht
- Geänderte Erwartung in einem bestehenden Test: einzeln begründen (in `PROGRESS.md`); nie abschwächen, damit der Lauf grün wird.
- Die Prüfhilfe selbst prüfen: Öffnet der Bildtest noch die Ansicht, die er meint (alte Klappzeile, umbenanntes Blatt)?
- Im Bericht trennen: belegte Fehler, Urteile über Gestaltung, offene Entscheidungen; dazu, was nicht geprüft ist (echtes iPhone, Tastatur, Health, Server).

## Vorgaben aus CLAUDE.md
- `esc()` für Nutzertexte und Kennungen, auch in `data-…`.
- Blätter über `openDlg()`/`closeDlg()`, Fokus mit `fokus()`; Farben nur über Variablen; hell, dunkel, 320 px.
- Version: `sw.js`, `<span class="ver">`, Überschrift von `CLAUDE.md`, und die Nummer auf `main` vorher angesehen.
