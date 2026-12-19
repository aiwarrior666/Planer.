# Plan: Schlaf, Erholung, Belastung und Stress (Auftrag 19.12. nachmittags)

Sein Wort 19.12.: Schlaf-Seite mit Schlafscore, Herzfrequenzabfall, Schlafbilanz, Schlafbedarf, Empfehlung; dann „Erholung so wie Schlaf, nur die passenden Werte, Bevel als Vorbild“, „auf Heute Belastung mit schlauem System und den Werten wie von Bevel in unserem Design, alles Nötige dazufügen“, „Stressmonitor möglichst live wie bei Bevel, eigenes Design“, „genau berechnen, wie es am meisten Sinn macht“. Aussehen: je drei Varianten mit „Heute“ daneben, seine Wahl abwarten.

## Was Bevel tut (Hilfeseiten, keine Formeln veröffentlicht)
- Erholung: Schlafscore, Ruhepuls, HRV (RMSSD), Atemfrequenz, SpO₂, Handgelenk-Temperatur gegen die eigene Basis, 1–100 %.
- Schlafscore: Dauer gegen Bedarf, Tief, REM, Herzfrequenzabfall, Effizienz, Unterbrechungen; Fehlendes fällt heraus. Bedarf: Ziel + Schuld der letzten 7 Tage, verteilt auf 4 Tage.
- Belastung: aktiv (Trainings) und passiv (Puls und Bewegung über den Tag), Zeit in eigenen Pulszonen, abnehmender Zuwachs. Zielbelastung aus der Erholung.
- Stress: 0–100 tagsüber aus Puls und HRV, Bewegung herausgefiltert.

## Rechnung in Track. (alles im Script, die iPhone-App liefert nur Rohwerte)
- **Schlaf** (gebaut, Abschnitt „Gesundheit: Schlafscore“): Bedarf = eigener Median 7–9 Std; Bilanz 7 Tage; Bedarf heute = Bedarf + ¼ der Schuld (höchstens 1 Std); Schlafenszeit aus Aufwachen derselben Tagesart und Effizienz. Score aus sieben Teilen (Bevels sechs + Rhythmus). Größte Baustelle = meiste verlorene Punkte im Schnitt von 7 Tagen, mit einem Satz, was hilft.
- **Belastung 0–100 %**: TRIMP nach Banister aus der Zeit je Puls (x = Pulsreserve-Anteil, nur ab 0,3; Faktor 1,92 Mann, 1,67 Frau aus Einstellungen → Gesundheit); Pulsmax 208 − 0,7 × Alter (Tanaka) oder der höchste gemessene Wert der letzten 90 Tage, wenn höher; Ruhepuls = Ruhepuls des Tages. Krafttraining zusätzlich: harte Sätze × 2 (die Uhr unterschätzt Kraft). Belastung = 100 × (1 − e^(−TRIMP/110)): 60 min locker ≈ 55 %, 60 min hart ≈ 78 %, Alltag ≈ 20–30 %.
- **Ziel**: Schnitt der Belastung der letzten 28 Tage × Faktor aus der Erholung (sehr gut 1,2 · gut 1,05 · mäßig 0,85 · wenig 0,6). „Belastungsleistung“ = heute gegen Ziel in %.
- **Belastungsverhältnis** (eigener Zusatz): Schnitt 7 Tage gegen 28 Tage (akut zu chronisch); 0,8–1,3 gut, über 1,5 Gefahr.
- **Stress 0–100**: nur Messungen in Ruhe (keine dichte Messreihe = kein Training, kein bekanntes Training aus Track., Puls unter 50 % der Reserve). x = (Puls − Ruhepuls der Nacht) ÷ (Pulsmax − Ruhepuls); Stress = (x − 0,05) ÷ 0,30, begrenzt 0–100; liegt eine HRV-Messung in der Viertelstunde und ist sie tiefer als der eigene Tagesschnitt, steigt der Wert. Stufen: ruhig bis 25, normal bis 50, erhöht bis 75, hoch.
- **Live** ohne neue Installation: Die Nachricht `nacht` liefert Pulsmessungen jeder Spanne bis 16 Std; Track. fragt sie für heute (Kennung `stress` statt eines Tags) beim Öffnen und alle 5 Minuten, solange die Seite offen ist.

## Daten (iPhone-App 4.2, nur am Mac zu bauen)
- je Kalendertag in `T.kp`: `ht` Tagespuls (Median der Viertelstunden 9–21 Uhr), `hh` Minuten je 5er-Pulsstufe ab 40 (Zeit bis zur nächsten Messung, höchstens 10 min), `ka` aktive kcal, `kb` Ruhe-kcal. Schritte `sc` und Trainingsminuten `ex` gibt es schon.
- Bis zum Bau: Herzfrequenzabfall, Belastung früherer Tage und Energie fehlen; heute rechnet Track. Belastung und Stress live aus der Antwort von `nacht`.

## Scheiben
1. Schlaf (gebaut bis auf Empfehlung) · Tafel 1: Empfehlung A, B, C.
2. Erholung wie Schlaf ohne Doppeltes: große Zahl oben, Kacheln Erholung, HRV, Ruhepuls, Atemfrequenz, SpO₂, Temperatur · Tafel 2.
3. Belastung: Rechnung, Kachel auf Heute, Seite mit Kacheln (Belastung, Trainingsdauer, Tagespuls, Energie, Schritte, Leistung gegen Ziel, Verhältnis) · Tafel 3. Ort: Gesundheit → Reiter „Belastung“ (Annahme, wie Bevel; seine Bestätigung offen).
4. Stressmonitor live auf der Seite Belastung · Tafel 4.
5. Linien mit Schein und Fläche überall, Kraft-Blatt mit Zeitraum · Tafeln 5 und 6.
6. Swift 4.2 (`ht`, `hh`, `ka`, `kb`), Server, Tests, Fortschritt.

## Stand
- 19.12. abends: alles gebaut nach seiner Wahl (1B, 2B, 3B → Stress neu, 4A, 5A, 6A, 7B mit Vitalwerten wie Werte der Nacht, 8A); Stress mit drei Stufen wie Bevel, Tag samt Nacht (zweites Stück `stress2` nach 16 Uhr), Tag gespeichert in `sz`/`sm`; Abfrage erst nach „bereit“. Neue Testreihe `tests/schlaf.js` (am Stand v306 rot). Server: `track-heute` → `koerper.schlaf`, `belastung`, `stress`; `track-koerper` acht Spalten hinten. Swift für 4.2 geschrieben, nicht übersetzt. Abweichung vom Plan: Stress ohne Filter nach Dichte der Messungen (die Series 12 misst dicht), Skala (x − 0,03) ÷ 0,45 nach seinem Bevel-Wert.

## Scheibe 7: auf Goldstandard nachschärfen (sein Wort 19.12. abends: „wissenschaftlich auf Goldstandard und neuestem Stand, mindestens so gut wie Whoop und Bevel“)
- Schlafbedarf: Grundbedarf nicht mehr Median der eigenen Nächte (unterschätzt bei Dauer-Schuld), sondern Dauer der Nächte, nach denen die Erholung gut war (HRV über dem eigenen Median), sonst 8 Std; dazu Belastung des Vortags (bis +45 min; Sportler 8–10 Std, Walsh 2021, BJSM), minus Nickerchen; Schuld der 7 Nächte gewichtet (jüngere schwerer, Abbau über 4 Tage wie Bevel; Kitamura 2016).
- Regelmäßigkeit: Sleep Regularity Index statt ±Minuten (Phillips 2017; Windred 2024: sagt Sterblichkeit stärker voraus als Dauer) aus den Schlafzeiten von 7 Tagen, im Score und als Kachel.
- Erholung: Handgelenk-Temperatur als Warnzeichen (ab +0,5 °C über dem eigenen Median zieht ab, wie die Atmung; Krankheit, Smarr 2020), SpO₂ unter 93 % als Warnzeichen.
- HRV genauer: iPhone-App liest die Herzschlag-Reihen (`HKHeartbeatSeriesSample`, Abstand Schlag zu Schlag) und rechnet RMSSD selbst (Goldstandard für kurzfristige Vagus-Aktivität, Task Force 1996); für Erholung (Nacht) und Stress (Tag). Neue Installation nötig.
- Stress: eigene Basis statt fester Skala (Puls in Ruhe gegen die eigene Verteilung ruhiger Viertelstunden der letzten 14 Tage), HRV aus den Herzschlag-Reihen, Bewegung über Schritte (4.2) und Trainings.
- Grenzen ehrlich: Die Apple Watch misst den Puls im Alltag alle paar Minuten (Series 12 dichter), HRV nur einige Male am Tag; Whoop misst rund um die Uhr. Ganz live ginge nur mit einer eigenen App auf der Uhr (großer Bau). Bevel nutzt dieselben Daten wie Track.: dort ist „mindestens so gut“ erreichbar.
