#!/bin/bash
# Baut die iPhone-App und prüft sie im Simulator. Läuft nur auf seinem Mac mit Xcode (Regel seit 18.12.2026: Apps baut nur sein Mac; Aufruf und Ablage: IPHONE.md, „Bau am Mac“).
# Ergebnis im Ordner ios/: Planer.ipa (unsigniert, zum Installieren mit SideStore), simulator.png, widget*.png, schnell-*.png (Notiz, Termin), pruefung-1…3.json.
# Die IPA entsteht erst, wenn alle Prüfungen bestanden sind.
set -eo pipefail
trap 'echo "ABBRUCH in Zeile $LINENO: $BASH_COMMAND"' ERR
cd "$(dirname "$0")"
rm -rf web build Payload Planer.ipa.neu Planer.ipa simulator.png widget*.png schnell-*.png pruefung-*.json

echo "== Web-App in die Hülle legen, Projekt erzeugen =="
mkdir -p web
cp ../index.html ../manifest.webmanifest ../icon-180.png ../icon-192.png ../icon-512.png web/
# XcodeGen als Zip von GitHub statt über Homebrew (Audit 11.12.: Homebrew baut für Intel-Macs nicht mehr, GitHub nimmt sie 2027 weg); läuft auf Intel und Apple Silicon
XCODEGEN=$(command -v xcodegen || true)
if [ -z "$XCODEGEN" ]; then
  curl -fsSL -o "${TMPDIR:-/tmp}/xcodegen.zip" https://github.com/yonaskolb/XcodeGen/releases/download/2.42.0/xcodegen.zip
  # Prüfsumme der Fassung 2.42.0 (wie in mac.sh): ein später ausgetauschter Download bricht den Bau ab, statt ins Projekt zu gelangen
  echo "a760b4bf97460341316a2c00d8c87b2946c6c2729eb57e9a72abb3ef7bc0ef82  ${TMPDIR:-/tmp}/xcodegen.zip" | shasum -a 256 -c -
  rm -rf "${TMPDIR:-/tmp}/xcodegen" && unzip -q -o "${TMPDIR:-/tmp}/xcodegen.zip" -d "${TMPDIR:-/tmp}" && XCODEGEN="${TMPDIR:-/tmp}/xcodegen/bin/xcodegen"
fi
"$XCODEGEN" generate
xcodebuild -version

fehler() { grep -E "error|BUILD" -B2 -A6 "$1" | head -150; exit 1; }

echo "== Für den Simulator bauen =="
# Für den Simulator signiert Xcode von selbst „zum lokalen Ausführen“; nur so kommen die Freigaben (App-Gruppe für das Widget) in die App
xcodebuild -project Planer.xcodeproj -scheme Planer -sdk iphonesimulator -configuration Debug -derivedDataPath build/sim CODE_SIGN_IDENTITY=- build > sim.log 2>&1 || fehler sim.log
tail -3 sim.log
SIM=build/sim/Build/Products/Debug-iphonesimulator/Planer.app
test -d "$SIM/PlugIns/PlanerWidget.appex"

echo "== Für das iPhone bauen (unsigniert) =="
xcodebuild -project Planer.xcodeproj -scheme Planer -sdk iphoneos -configuration Release -derivedDataPath build/ios CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY="" build > ios.log 2>&1 || fehler ios.log
tail -3 ios.log
mkdir Payload && cp -R build/ios/Build/Products/Release-iphoneos/Planer.app Payload/
# Freigaben (App-Gruppe) ohne Zertifikat in die App schreiben: AltStore liest sie beim Installieren und richtet die App-Gruppe dafür ein.
# Erst das Widget, dann die App.
# Ab 2.0 steht der Name der App-Gruppe als $(TRACK_GRUPPE) in den Freigaben (für ios/mac.sh): codesign setzt keine Variablen ein, deshalb hier der feste Name
mkdir -p build/frei
sed 's/$(TRACK_GRUPPE)/group.de.trackapp.planer/' Info/Widget.entitlements > build/frei/Widget.entitlements
sed 's/$(TRACK_GRUPPE)/group.de.trackapp.planer/' Info/Planer.entitlements > build/frei/Planer.entitlements
codesign --force --sign - --entitlements build/frei/Widget.entitlements Payload/Planer.app/PlugIns/PlanerWidget.appex
codesign --force --sign - --entitlements build/frei/Planer.entitlements Payload/Planer.app
codesign -d --entitlements - Payload/Planer.app 2>&1 | grep -E "application-groups|group\."
codesign -d --entitlements - Payload/Planer.app/PlugIns/PlanerWidget.appex 2>&1 | grep -E "application-groups|group\."
plutil -p Payload/Planer.app/Info.plist | grep -E "CFBundleURLSchemes|planerpunkt|CFBundleShortVersionString|CFBundleIdentifier|UILaunchScreen|UIFileSharingEnabled|LSSupportsOpeningDocumentsInPlace"
# Beide Schlüssel müssen da sein, sonst erscheint der Ordner mit den Sicherungen nicht in „Dateien“ (Auf meinem iPhone › Planer.)
test "$(plutil -p Payload/Planer.app/Info.plist | grep -c -E "UIFileSharingEnabled|LSSupportsOpeningDocumentsInPlace")" = 2
# Kalender (1.3): Ohne diesen Text beendet iOS die App, sobald sie nach dem Zugriff fragt
plutil -p Payload/Planer.app/Info.plist | grep -q NSCalendarsFullAccessUsageDescription
if plutil -p Payload/Planer.app/Info.plist | grep -q NSHealth; then echo "Health gehört nicht hierher"; exit 1; fi
# Name der App-Gruppe ist eingesetzt (keine Variable mehr), in den Freigaben und in der Info.plist
codesign -d --entitlements - Payload/Planer.app 2>&1 | grep -q "group.de.trackapp.planer"
if codesign -d --entitlements - Payload/Planer.app 2>&1 | grep -q "TRACK_GRUPPE"; then echo "App-Gruppe ohne Namen"; exit 1; fi
plutil -p Payload/Planer.app/Info.plist | grep -q '"TrackGruppe" => "group.de.trackapp.planer"' 
plutil -p Payload/Planer.app/PlugIns/PlanerWidget.appex/Info.plist | grep -E "NSExtensionPointIdentifier|CFBundleIdentifier|CFBundleShortVersionString"
# Aktionen für Kurzbefehle müssen in der App beschrieben sein, sonst erscheinen sie dort nicht
ls Payload/Planer.app/Metadata.appintents
for AKTION in NotizHinzufuegen TerminEintragen SchnellOeffnen NotizAbhaken; do
  grep -q "$AKTION" Payload/Planer.app/Metadata.appintents/extract.actionsdata || { echo "Aktion fehlt: $AKTION"; exit 1; }
done
zip -qr Planer.ipa.neu Payload
ls -la Planer.ipa.neu

echo "== Im Simulator prüfen und Bilder machen =="
GERAET=$(xcrun simctl list devices available | grep -m1 -E "iPhone 1[5-9]|iPhone [2-9][0-9]" | grep -oE "[0-9A-F-]{36}")
xcrun simctl list devices available | grep -m3 iPhone
xcrun simctl boot "$GERAET" || true
xcrun simctl bootstatus "$GERAET" -b
xcrun simctl ui "$GERAET" appearance dark
# Am Mac bleibt der Simulator zwischen zwei Bauten stehen: ohne Entfernen zählten Starts und Notizen vom letzten Bau mit (9.12.)
xcrun simctl uninstall "$GERAET" de.trackapp.planer || true
xcrun simctl install "$GERAET" "$SIM"
# Kalender (1.3): Der Selbsttest legt dort einen Termin an, liest, ändert und löscht ihn. Die Abfrage von iOS kann im Simulator niemand antippen, deshalb vorab erlaubt.
xcrun simctl privacy "$GERAET" grant calendar de.trackapp.planer
# Dreimal starten: Der Zähler im Speicher der Web-App muss 1, 2, 3 zeigen, sonst überlebt der Speicher den Neustart nicht.
# Vor dem Beenden geht die App in den Hintergrund (Einstellungen öffnen), wie auf einem echten iPhone.
DATEN=$(xcrun simctl get_app_container "$GERAET" de.trackapp.planer data)
for LAUF in 1 2 3; do
  rm -f "$DATEN/Documents/pruefung.json"
  xcrun simctl launch "$GERAET" de.trackapp.planer -pruefen
  for I in $(seq 1 30); do [ -f "$DATEN/Documents/pruefung.json" ] && break; sleep 2; done
  echo "PRUEFUNG $LAUF: $(cat "$DATEN/Documents/pruefung.json" 2>/dev/null || echo 'keine Datei')"
  cp "$DATEN/Documents/pruefung.json" "pruefung-$LAUF.json" 2>/dev/null || true
  if [ "$LAUF" = 3 ]; then break; fi
  sleep 4
  xcrun simctl launch "$GERAET" com.apple.Preferences; sleep 4
  xcrun simctl terminate "$GERAET" de.trackapp.planer; sleep 2
done
# Die Widgets als Bild (oben: groß; unten: klein, mittel, Sperrbildschirm; leer: Graphit ohne Daten), dann die App selbst
for BILD in "widget:-widgetbild" "widget-unten:-widgetbild -widgetunten" "widget-leer:-widgetbild -widgetleer"; do
  xcrun simctl terminate "$GERAET" de.trackapp.planer || true; sleep 2
  xcrun simctl launch "$GERAET" de.trackapp.planer ${BILD#*:}; sleep 10   # nach 6 s war das Bild auf einem langsamen Mac noch schwarz
  xcrun simctl io "$GERAET" screenshot "${BILD%%:*}.png"
done
xcrun simctl terminate "$GERAET" de.trackapp.planer; sleep 2
xcrun simctl launch "$GERAET" de.trackapp.planer -ohneFragen; sleep 6
xcrun simctl io "$GERAET" screenshot simulator.png
# Schnelleingabe aus dem Widget. Gestartet mit „-schnell …“ statt über die Adresse: Im Simulator fragt die Adresse erst „Open in Planer.?“.
xcrun simctl terminate "$GERAET" de.trackapp.planer; sleep 2
xcrun simctl launch "$GERAET" de.trackapp.planer -ohneFragen -schnell notiz; sleep 5
xcrun simctl io "$GERAET" screenshot schnell-notiz.png
# Termin (1.6): ein Satz, darunter was eingetragen wird, und die Kalender (drei Beispielkalender)
xcrun simctl terminate "$GERAET" de.trackapp.planer; sleep 2
xcrun simctl launch "$GERAET" de.trackapp.planer -ohneFragen -schnell termin -schnellkonten; sleep 5
xcrun simctl io "$GERAET" screenshot schnell-termin.png
# Mit „-schnellprobe“ trägt sie von selbst „Schnell notiert“ ein und geht zurück auf den Home-Bildschirm (Bild danach).
# Die Notiz muss dann im gemeinsamen Ordner für das Widget stehen.
xcrun simctl terminate "$GERAET" de.trackapp.planer; sleep 2
xcrun simctl launch "$GERAET" de.trackapp.planer -ohneFragen -schnell notiz -schnellprobe; sleep 7
xcrun simctl io "$GERAET" screenshot schnell-danach.png
GRUPPE=$(xcrun simctl get_app_container "$GERAET" de.trackapp.planer groups | awk '{print $2}' | head -1)
echo "Gruppe: $GRUPPE"; cat "$GRUPPE/stand.json" | head -c 600; echo
grep -q "Schnell notiert" "$GRUPPE/stand.json"
# Dasselbe für den Termin (1.6): Die Probe schreibt „Planer Schnellprobe morgen 15 Uhr“ und wählt den zweiten Beispielkalender (b2, den es nicht gibt: dann der von iOS).
# Im Kalender muss genau ein Termin „Planer Schnellprobe“ stehen, 60 Minuten lang, nicht ganztägig, ohne Fehler (danach löscht die Probe ihn wieder).
xcrun simctl terminate "$GERAET" de.trackapp.planer || true; sleep 2
rm -f "$DATEN/Documents/schnellprobe.json"
xcrun simctl launch "$GERAET" de.trackapp.planer -ohneFragen -schnell termin -schnellkonten -schnellprobe; sleep 7
echo "TERMINPROBE: $(cat "$DATEN/Documents/schnellprobe.json" 2>/dev/null || echo 'keine Datei')"
grep -q '"t":"Planer Schnellprobe"' "$DATEN/Documents/schnellprobe.json"
grep -q '"gefunden":1' "$DATEN/Documents/schnellprobe.json"
grep -q '"minuten":60' "$DATEN/Documents/schnellprobe.json"
grep -q '"fehler":""' "$DATEN/Documents/schnellprobe.json"
grep -q '"kal":"b2"' "$DATEN/Documents/schnellprobe.json"
# Speicher übersteht Neustarts · Web-App und Hülle sind verbunden · der Stand liegt für das Widget bereit · Plan der Mitteilungen stimmt
grep -q '"starts":3' pruefung-3.json
grep -q '"bruecke":true' pruefung-3.json
grep -q '"widgetTag":true' pruefung-3.json
# Eingang (Widget, Kurzbefehle): drei Notizen vorgemerkt, eine abgehakt → 2 Notizen in der Web-App, nichts bleibt vorgemerkt
grep -q '"notizenZahl":2' pruefung-3.json
grep -q '"eingangRest":0' pruefung-3.json
# Sicherung von selbst: Beim Verlassen nach dem ersten und zweiten Start schickt die Web-App ihre Sicherung, je Tag eine Datei
# (planer-automatisch-JJJJ-MM-TT.json). Beim dritten Start liegt genau eine in „Dokumente“, lesbar und mit app „takt“.
# (Läuft der Bau über Mitternacht, wären es zwei: dann neu starten.)
grep -q '"sicherungen":1[,}]' pruefung-3.json
grep -q '"sicherungOk":true' pruefung-3.json
# Kalender (1.3): ein Termin angelegt und gefunden, 60 Minuten, Erinnerung 30 Minuten vorher, nach dem Umbenennen einer, nach dem Löschen keiner;
# und die Web-App hat Zustand und Liste bekommen
# Ab 1.4 dazu: die Liste für das große Widget fand den Termin einmal, und es gibt Kalender zur Wahl (k)
grep -q '"kalender":"an|1|60|30|1|0|1|k"' pruefung-3.json
grep -q '"kalenderWeb":"an|liste"' pruefung-3.json
# Schnelleingabe „Termin“ (1.6): Tag und Uhrzeit aus dem Satz wie in der App (Rechnung in TerminLesen.swift)
grep -q '"terminLesen":"Zahnarzt|2026-11-29|900|960;Kino|2026-12-04|1215|1275;Klausur|2026-12-03|540|660;Treffen|2027-01-02|540|600;guten Morgen sagen|-|-|-;Urlaub|2026-12-24|-|-"' pruefung-3.json
grep -q 'sicherung-0 20.11. 18:00, sicherung-1 23.11. 18:00' pruefung-3.json
grep -q 'ablauf 20.11. 12:00' pruefung-3.json
mv Planer.ipa.neu Planer.ipa
echo "== Alles bestanden: Planer.ipa ist fertig =="
