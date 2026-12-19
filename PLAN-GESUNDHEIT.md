# Plan: Gesundheit neu (Erholung, Schlaf) und Heute als schnelle Übersicht

Stand 18.12.2026 abends. Sein Auftrag mit Bildschirmvideo aus Bevel: „Das ist stark: eigener Bereich Schlaf und passende Werte, eigener Bereich Erholung und passende Werte usw. Mach das so, aber in unserem Design und Stil. Aus der Übersicht Kalender weg und Finanzen usw., sondern Erholung, Schlaf, Gewicht und Training für schnelle Übersicht, und ein Klick führt zur jeweiligen Karte. Bevel ist Inspo, wir machen es besser.“

## Was von Bevel übernommen wird (und was nicht)
- Übernommen: je Thema eine eigene Seite; oben die Zahl und ein Satz, was sie heißt; darunter jeder Wert als Karte (Wert, über/unter/wie sonst, kleine Kurve mit dem eigenen Normalband); Tipp auf eine Karte öffnet das Blatt des Werts (große Kurve, Normalband, Zeitraum).
- Nicht übernommen: Ringe (sein Geschmack: keine Ringe wie Whoop), Bevels Erholungs-Skala (Track. rechnet seine eigene, v301), Texte von einer KI, Bezahlschranke.
- Besser als Bevel: Der Satz sagt, warum (welche Teile die Erholung tragen) und was daraus folgt (Training heute); alles geht in den Fortschritt und auf den Server; Erholung und Schlaf verweisen aufeinander; alles bleibt auf dem Gerät.

## Aufbau
- **Heute**: Wochenleiste (Kalender) und die Karten Finanzen, Arbeit, Uni, Laufen fallen weg; stattdessen vier Kacheln Erholung, Schlaf, Gewicht, Training. Ein Tipp öffnet die Seite des Bereichs. Bleiben: Leisten des Wochenplans, Hinweise (Sicherung, Rückblick), laufendes Training.
  - Training: Gym-Einheiten und Lauf-Kilometer der Woche. Bis jetzt stand auf Heute nur Laufen (sein Wort 8.12.: „Gym nicht auf Heute“); mit seinem neuen Wort „Training“ beides, auf Wunsch wieder nur Laufen.
- **Gesundheit**: Unterseiten Erholung · Schlaf · Gewicht · Alter (bisher Alter · Schlaf · Gewicht; die Erholung stand oben auf Schlaf).
  - Erholung: Zahl und Stufe, Satz „warum“; Karten: Erholung (Verlauf), HRV, Ruhepuls der Nacht, Atemfrequenz, Sauerstoff, Temperatur.
  - Schlaf: Dauer, Zeitspanne, Schlafbilanz; Schlafphasen; Karten: Schlafdauer, Schlafbilanz, Tiefschlaf, REM, Einschlafen, Aufwachen, Wachphasen, Rhythmus.
- **Blatt eines Werts**: die bestehenden Blätter (Nacht-Werte `ngsheet`, Schlaf im Einzelnen) bekommen das Normalband und den Zeitraum 30 T · 3 M · 6 M · 1 J.

## Scheiben
1. Heute: vier Kacheln, Tipp führt zur Seite. Drei Varianten zur Wahl. Fertig, wenn: Test zeigt die vier Kacheln mit Werten aus Beispieldaten, Tipp öffnet die richtige Seite, ohne Daten fehlt die Kachel.
2. Gesundheit → Erholung als eigene Seite mit Werte-Karten. Drei Varianten der Karte zur Wahl.
3. Gesundheit → Schlaf neu mit Werte-Karten.
4. Blätter der Werte mit Normalband und Zeitraum.
5. Server und Fortschritt nachziehen, Einstellungen → Heute (Reihenfolge der Kacheln).

## Stand (Nacht 18./19.12., er schlief: „bau die ganze Nacht durch“)
- Scheibe 1 gebaut, Variante C (meine Empfehlung; die Tafel mit A, B, C hatte er gesehen, aber nicht gewählt): Erholung groß mit Satz (`erWarum`), darunter Schlaf, Gewicht, Training klein (`hKacheln`). Wochenleiste weg; der Kalender öffnet über das Zeichen rechts neben dem Zahnrad (`#kalknopf`, im Monat). Einstellungen → Heute und „Seite anpassen“ kennen die vier Kacheln (OV, E.aus, E.ovReihe; im Anpassen stehen sie untereinander).
- Scheiben 2 und 3 gebaut: Unterseiten Alter · Erholung · Schlaf · Gewicht. Erholung: Karte mit Teilen, Satz, die Kacheln der Nacht (sie sind schon Bevels „Gesundheitsmonitor“ mit Bereich, und Anpassen und Prüfungen hängen daran). Schlaf: Dauer, Phasen und die neue Werte-Liste (`slWerteHTML`: Schlaf, Eingeschlafen, Aufgewacht, Tief, REM, Wach gewesen, Effizienz, Rhythmus mit Bereich und 30 Nächten; Tipp öffnet „Schlaf im Einzelnen“ bei dem Wert).
- v305 (19.12., sein Bild von v304: „was bringt die Kurve bei Erholung, Schlaf? nichts … wieso haben Kurven nicht den Glow“, die Werte-Liste „sieht scheiße aus“; seine Wahl „überall B“ aus drei Tafeln): Heute ohne Kurven bei Erholung und Schlaf. Erholung zeigt statt Satz und Kurve ihre Teile als Punkt im eigenen Bereich (wie die Karte auf der Seite), Schlaf die Phasen der letzten Nacht als Leiste mit Tief und REM (`hPhasen`). Gewicht behält die Kurve, sie zeigt den Trend; alle kleinen Linien mit `#g-schein`. Werte der Nacht als Kacheln zu zweit (`.gw-raster`, `.gwk`): Name, Zahl, eigener Bereich mit Punkt, Stand. Abgelehnt: A sieben Balken (Woche), C Bereich mit Punkt und Liste wie bei Erholung.
- Offen: Scheibe 4 (Normalband und Zeitraum in den Blättern), Scheibe 5 (Server, Fortschritt).
