#!/bin/bash
# Track. mit deiner Apple-ID über Xcode aufs iPhone bringen (ab 2.0). Nur so geht Apple Health: AltStore lässt die Freigabe beim Signieren weg.
# Läuft auf deinem Mac im Terminal, das iPhone per Kabel oder im selben WLAN:
#   bash ~/Claude/GitHub/Track./ios/mac.sh           installieren oder erneuern (Daten bleiben)
#   bash ~/Claude/GitHub/Track./ios/mac.sh selbst    der Mac erneuert ab jetzt von selbst (jede Stunde nachsehen; installiert, wenn es eine neue iPhone-App gibt oder die Installation abgelaufen ist, und das iPhone erreichbar ist)
#   bash ~/Claude/GitHub/Track./ios/mac.sh aus       das wieder abschalten
#   bash ~/Claude/GitHub/Track./ios/mac.sh xcode     nur das Projekt erzeugen und in Xcode öffnen (bauen dort mit ▶)
#   bash ~/Claude/GitHub/Track./ios/mac.sh kollege   auf ein anderes iPhone (am Kabel, entsperrt, „Vertrauen“), mit deiner Apple-ID; dein gemerktes iPhone und die Erneuerung bleiben unberührt
# Mit kostenloser Apple-ID läuft Track. nach 7 Tagen ab, mit dem Entwickler-Konto nach einem Jahr; erneuern = dieses Skript noch einmal.
# Einmal vorher: Xcode aus dem App Store, dort Einstellungen → Accounts → + → deine Apple-ID; iPhone per Kabel anstecken und „Vertrauen“ (Schritte in IPHONE.md, „Mac“).
set -eo pipefail
cd "$(dirname "$0")"
HIER="$(pwd)"
ORDNER=~/.track
mkdir -p "$ORDNER"
WAS="${1:-}"

sag() { echo "== $*"; }
stopp() { echo "!! $*" >&2; exit 1; }

# ---------- von selbst erneuern: Aufgabe für launchd (läuft, solange du angemeldet bist; verpasste Läufe holt der Mac nach dem Aufwachen nach) ----------
AUFGABE=~/Library/LaunchAgents/de.trackapp.erneuern.plist
if [ "$WAS" = "selbst" ]; then
  mkdir -p ~/Library/LaunchAgents ~/Library/Logs
  cat > "$AUFGABE" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>de.trackapp.erneuern</string>
  <key>ProgramArguments</key><array><string>/bin/bash</string><string>$HIER/mac.sh</string><string>still</string></array>
  <key>StartInterval</key><integer>3600</integer>
  <key>RunAtLoad</key><true/>
  <key>StandardOutPath</key><string>$HOME/Library/Logs/track-erneuern.log</string>
  <key>StandardErrorPath</key><string>$HOME/Library/Logs/track-erneuern.log</string>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin</string></dict>
</dict>
</plist>
PLIST
  launchctl bootout "gui/$(id -u)" "$AUFGABE" 2>/dev/null || true
  launchctl bootstrap "gui/$(id -u)" "$AUFGABE"
  sag "Eingerichtet: Der Mac sieht jede Stunde nach und installiert Track., sobald es eine neue iPhone-App gibt oder die Installation abgelaufen ist, und das iPhone erreichbar ist (Kabel oder selbes WLAN)."
  sag "Protokoll: ~/Library/Logs/track-erneuern.log"
  exit 0
fi
if [ "$WAS" = "aus" ]; then
  launchctl bootout "gui/$(id -u)" "$AUFGABE" 2>/dev/null || true
  rm -f "$AUFGABE"
  sag "Abgeschaltet: Der Mac erneuert Track. nicht mehr von selbst."
  exit 0
fi
[ "$WAS" = "still" ] && echo "--- $(date '+%d.%m.%Y %H:%M')"

# ---------- Werkzeuge ----------
xcode-select -p 2>/dev/null | grep -q "Xcode" || stopp "Xcode fehlt. Lade es aus dem App Store, öffne es einmal und stimme zu. Danach: sudo xcode-select -s /Applications/Xcode.app"
# Was Xcode beim Einrichten der Signatur in die Freigaben schreibt (feste App-Gruppe statt $(TRACK_GRUPPE)), verwerfen: Committet bricht es den Bau mit bau.sh (so am 8.12.2026, damals bei GitHub),
# und dieses Skript setzt die Gruppe beim Bauen ohnehin selbst
git -C "$HIER" checkout -- Info/Track.entitlements Info/Widget.entitlements 2>/dev/null || true
# Neuester Stand von GitHub (nur wenn nichts von Hand geändert ist)
if git -C .. rev-parse --git-dir > /dev/null 2>&1; then git -C .. pull --ff-only -q 2>/dev/null || echo "Hinweis: konnte den neuesten Stand nicht holen, baue mit dem vorhandenen."; fi
# Stand der iPhone-App: letzter Commit unter ios/ (ohne dieses Skript). still (Aufruf von launchd) installiert nur, wenn er neu ist oder die Installation abgelaufen ist
# (~/.track/bis; fehlt die Datei, nach 4 Tagen). Früher erneuern bringt nichts: Apple gibt bis zum Ablauf dasselbe Profil aus (5.12.2026 bestätigt).
# Ohne iPhone in Reichweite endet es still.
STAND=$(git -C "$HIER" log -1 --format=%H -- . ':(exclude)mac.sh' 2>/dev/null || true)
if [ "$WAS" = "still" ]; then
  ZULETZT=$(cat "$ORDNER/zuletzt" 2>/dev/null || echo 0)
  ENDE=$(cat "$ORDNER/bis" 2>/dev/null || echo $(( ZULETZT + 345600 )))
  if [ "$(date +%s)" -lt "$ENDE" ] && [ "$STAND" = "$(cat "$ORDNER/stand" 2>/dev/null)" ]; then echo "Keine neue iPhone-App, Installation läuft bis $(date -r "$ENDE" '+%d.%m. %H:%M'): nichts zu tun."; exit 0; fi
fi
XCODEGEN=$(command -v xcodegen || true)
if [ -z "$XCODEGEN" ] && [ -x "$ORDNER/xcodegen/bin/xcodegen" ]; then XCODEGEN="$ORDNER/xcodegen/bin/xcodegen"; fi
if [ -z "$XCODEGEN" ]; then
  sag "XcodeGen holen (einmalig, erzeugt das Xcode-Projekt aus project.yml)"
  if command -v brew > /dev/null; then brew install xcodegen && XCODEGEN=$(command -v xcodegen)
  else
    curl -fsSL -o "$ORDNER/xcodegen.zip" https://github.com/yonaskolb/XcodeGen/releases/download/2.42.0/xcodegen.zip
    echo "a760b4bf97460341316a2c00d8c87b2946c6c2729eb57e9a72abb3ef7bc0ef82  $ORDNER/xcodegen.zip" | shasum -a 256 -c - || stopp "XcodeGen: Prüfsumme stimmt nicht."
    rm -rf "$ORDNER/xcodegen" && unzip -q -o "$ORDNER/xcodegen.zip" -d "$ORDNER" && XCODEGEN="$ORDNER/xcodegen/bin/xcodegen"
  fi
fi
[ -x "$XCODEGEN" ] || stopp "XcodeGen ließ sich nicht einrichten."

# ---------- Team (deine Apple-ID in Xcode): bevorzugt ein bezahltes Team (Entwickler-Konto), sonst das kostenlose ----------
TEAM="${TRACK_TEAM:-$(cat "$ORDNER/team" 2>/dev/null || true)}"
if [ -z "$TEAM" ]; then
  TEAM=$(/usr/bin/python3 - <<'PY'
import plistlib, os
try:
    p = plistlib.load(open(os.path.expanduser('~/Library/Preferences/com.apple.dt.Xcode.plist'), 'rb'))
except Exception:
    p = {}
teams = [t for konto in (p.get('IDEProvisioningTeamByIdentifier') or p.get('IDEProvisioningTeams') or {}).values() for t in konto]
teams.sort(key=lambda t: 1 if t.get('isFreeProvisioningTeam') else 0)
print(teams[0].get('teamID', '') if teams else '')
PY
)
fi
[ -n "$TEAM" ] || stopp "Keine Apple-ID in Xcode. Öffne Xcode → Einstellungen → Accounts → + → Apple-ID, melde dich an und starte das Skript noch einmal."
echo "$TEAM" > "$ORDNER/team"

# ---------- nur das Projekt für Xcode erzeugen und öffnen (bauen dann dort mit ▶) ----------
erzeugen() {
  rm -rf web && mkdir -p web
  cp ../index.html ../manifest.webmanifest ../icon-180.png ../icon-192.png ../icon-512.png web/
  "$XCODEGEN" generate --quiet
  GRUPPE="${TRACK_GRUPPE:-group.de.trackapp.planer.$TEAM}"
  # Gruppe und Team ins Projekt schreiben: So stimmt es auch beim Bauen in Xcode selbst
  perl -pi -e "s/TRACK_GRUPPE = group\.de\.trackapp\.planer;/TRACK_GRUPPE = $GRUPPE;\n\t\t\t\tDEVELOPMENT_TEAM = $TEAM;/" Track.xcodeproj/project.pbxproj
}
if [ "$WAS" = "xcode" ]; then
  erzeugen
  open Track.xcodeproj
  sag "Xcode ist offen. Oben in der Mitte dein iPhone wählen, dann ▶ (oder Cmd + R)."
  exit 0
fi

# ---------- iPhone suchen (per Kabel oder im WLAN gekoppelt) ----------
xcrun devicectl list devices --json-output "$ORDNER/geraete.json" > /dev/null 2>&1 || true
read -r GERAET UDID NAME < <(/usr/bin/python3 - "$ORDNER/geraete.json" "$(cat "$ORDNER/geraet" 2>/dev/null)" "$WAS" <<'PY'
import json, sys
try:
    d = json.load(open(sys.argv[1]))['result']['devices']
except Exception:
    d = []
# Nur iPhones, die gerade erreichbar sind (per Kabel oder im WLAN). Gemerkt ist das iPhone der letzten Installation: Dann nur dieses
# (auf seinem Mac ist auch ein fremdes iPhone gekoppelt, 30.11.).
d = [x for x in d if x.get('hardwareProperties', {}).get('platform') == 'iOS' and x.get('hardwareProperties', {}).get('deviceType') == 'iPhone'
     and x.get('connectionProperties', {}).get('tunnelState') != 'unavailable']
merk = sys.argv[2].strip() if len(sys.argv) > 2 else ''
# kollege: jedes andere iPhone als das gemerkte, das am Kabel zuerst. tunnelState ist bei einem frisch angesteckten iPhone oft noch „disconnected“ (8.12.2026 bei ihm)
if len(sys.argv) > 3 and sys.argv[3] == 'kollege':
    d = [x for x in d if x.get('hardwareProperties', {}).get('udid') != merk]
    d.sort(key=lambda x: 0 if x.get('connectionProperties', {}).get('transportType') == 'wired' else 1)
    print(d[0]['identifier'], d[0]['hardwareProperties'].get('udid', '-'), d[0].get('deviceProperties', {}).get('name', 'iPhone').replace(' ', '_')) if d else print('- - -')
    sys.exit(0)
elif merk:
    d = [x for x in d if x.get('hardwareProperties', {}).get('udid') == merk]
d.sort(key=lambda x: 0 if x.get('connectionProperties', {}).get('tunnelState') == 'connected' else 1)
x = d[0] if d else None
print(x['identifier'], x['hardwareProperties'].get('udid', '-'), x.get('deviceProperties', {}).get('name', 'iPhone').replace(' ', '_')) if x else print('- - -')
PY
)
if [ "$GERAET" = "-" ]; then
  [ "$WAS" = "still" ] && { echo "Kein iPhone erreichbar: später noch einmal."; exit 0; }
  if [ "$WAS" = "kollege" ]; then
    echo "Der Mac sieht diese Geräte (Name · Verbindung · Zustand · gemerkt = dein iPhone):"
    /usr/bin/python3 - "$ORDNER/geraete.json" "$(cat "$ORDNER/geraet" 2>/dev/null)" <<'PY'
import json, sys
try:
    d = json.load(open(sys.argv[1]))['result']['devices']
except Exception:
    d = []
for x in d:
    c = x.get('connectionProperties', {})
    print('  ', x.get('deviceProperties', {}).get('name', '?'), '·', c.get('transportType', '-'), '·', c.get('tunnelState', '-'), '· gemerkt' if x.get('hardwareProperties', {}).get('udid') == sys.argv[2].strip() else '')
if not d: print('   keine')
PY
  fi
  [ "$WAS" = "kollege" ] && stopp "Kein anderes iPhone am Kabel. Steck es an, entsperre es, tippe „Vertrauen“; am iPhone muss der Entwicklermodus an sein (Einstellungen → Datenschutz & Sicherheit)."
  stopp "Kein iPhone erreichbar. Steck es per Kabel an, entsperre es und tippe „Vertrauen“. Für später ohne Kabel: einmal per Kabel koppeln, dann reicht dasselbe WLAN (ältere Xcode: Window → Devices and Simulators → „Connect via network“)."
fi
sag "iPhone: ${NAME//_/ } · Team: $TEAM"

# ---------- bauen ----------
# Die App-Gruppe heißt hier group.de.trackapp.planer.TEAM: Den Namen ohne Team gibt Apple nur einem Konto (erster Versuch am 30.11.: „doesn't match … application-groups“)
erzeugen
PROFILE=~/Library/Developer/Xcode/UserData/"Provisioning Profiles"
# Profile von Track. (Apple stellt sie aus): wegräumen, damit Xcode frisch anfordert; anzeigen, was darin steht
profileWeg() { for f in "$PROFILE"/*.mobileprovision; do [ -f "$f" ] || continue; security cms -D -i "$f" 2>/dev/null | grep -q "de.trackapp.planer" && rm -f "$f"; done; return 0; }
profileZeigen() {
  for f in "$PROFILE"/*.mobileprovision; do [ -f "$f" ] || continue
    security cms -D -i "$f" 2>/dev/null | /usr/bin/python3 -c "
import plistlib, sys
p = plistlib.loads(sys.stdin.buffer.read()); e = p.get('Entitlements', {})
if 'de.trackapp.planer' in p.get('Name', ''):
    print('   Profil:', p.get('Name'), '| Gruppen:', e.get('com.apple.security.application-groups', 'keine'), '| Health:', 'ja' if 'com.apple.developer.healthkit' in e else 'nein', '| Hintergrund:', 'ja' if 'com.apple.developer.healthkit.background-delivery' in e else 'nein')
" 2>/dev/null
  done; return 0
}
bauen() {
  xcodebuild -project Track.xcodeproj -scheme Track -configuration Release -destination "id=$UDID" -derivedDataPath build/mac \
    -allowProvisioningUpdates -allowProvisioningDeviceRegistration DEVELOPMENT_TEAM="$TEAM" CODE_SIGN_STYLE=Automatic \
    TRACK_GRUPPE="$GRUPPE" build > "$ORDNER/bau.log" 2>&1
}
sag "Bauen und mit deiner Apple-ID signieren (1 bis 3 Minuten)"
VERSUCH=0 FRISCH="" OHNE=""
until bauen; do
  VERSUCH=$((VERSUCH + 1))
  # Kann das Team Health im Hintergrund nicht (kostenlose Apple-ID), dann ohne: Läufe kommen dann beim Öffnen der App statt sofort nach dem Lauf
  if [ -z "$OHNE" ] && grep -qi "background.delivery\|background-delivery" "$ORDNER/bau.log"; then
    OHNE=1
    sag "Dein Team kann Health im Hintergrund nicht: baue ohne (Läufe kommen dann beim Öffnen der App)"
    cp Info/Track.entitlements "$ORDNER/Track.entitlements.bak"
    trap 'cp "$ORDNER/Track.entitlements.bak" "$HIER/Info/Track.entitlements"' EXIT
    /usr/bin/python3 -c "import plistlib; p='Info/Track.entitlements'; d=plistlib.load(open(p,'rb')); d.pop('com.apple.developer.healthkit.background-delivery', None); plistlib.dump(d, open(p,'wb'))"
    continue
  fi
  # Ein altes Profil ohne die App-Gruppe (erster Versuch, 30.11.): wegräumen, Xcode fordert dann ein neues mit der Gruppe an
  if [ -z "$FRISCH" ] && grep -qi "application-groups\|provisioning profile" "$ORDNER/bau.log"; then
    FRISCH=1
    sag "Altes Profil passt nicht: fordere ein neues an"
    profileWeg
    continue
  fi
  grep -E "error:" "$ORDNER/bau.log" | sort -u | head -20
  echo "-- Was in den Profilen von Apple steht:"; profileZeigen
  grep -qi "cannot be registered\|is not available" "$ORDNER/bau.log" && echo "Eine Kennung ist bei Apple vergeben: Schick Claude diese Meldung."
  grep -qi "maximum number\|three apps\|3 apps" "$ORDNER/bau.log" && echo "Mit kostenloser Apple-ID gehen höchstens 3 Apps zugleich: lösche eine selbst signierte App vom iPhone."
  if grep -qi "application-groups" "$ORDNER/bau.log"; then
    echo "Einmal von Hand in Xcode: open $HIER/Track.xcodeproj → links „Track“ → Ziel „Track“ → „Signing & Capabilities“ → bei „App Groups“ den Haken bei $GRUPPE setzen"
    echo "(fehlt er: „+“ und genau diesen Namen eingeben). Dasselbe beim Ziel „TrackWidget“. Dann dieses Skript noch einmal."
  fi
  stopp "Bauen ging nicht (Protokoll: $ORDNER/bau.log). Schick Claude die Zeilen oben."
done

# ---------- installieren ----------
APP=build/mac/Build/Products/Release-iphoneos/Track.app
[ -d "$APP" ] || stopp "Die App wurde nicht gebaut."
sag "Auf das iPhone (bitte entsperrt lassen)"
xcrun devicectl device install app --device "$GERAET" "$APP" > "$ORDNER/install.log" 2>&1 || { tail -15 "$ORDNER/install.log"; stopp "Installieren ging nicht. Ist das iPhone entsperrt und der Entwicklermodus an (Einstellungen → Datenschutz & Sicherheit)?"; }
if [ "$WAS" = "kollege" ]; then
  # Nichts merken: Stand, Ablauf und gemerktes iPhone gehören zu deinem iPhone
  BIS=$(security cms -D -i "$APP/embedded.mobileprovision" 2>/dev/null | /usr/bin/python3 -c "
import plistlib, sys, datetime
print(plistlib.loads(sys.stdin.buffer.read())['ExpirationDate'].replace(tzinfo=datetime.timezone.utc).astimezone().strftime('%d.%m.%Y %H:%M'))" 2>/dev/null || echo "?")
  sag "Fertig. Track. ist auf ${NAME//_/ }, gültig bis $BIS. Seine Daten bleiben (gleiche App, gleiche Apple-ID). Erneuern: nach dem Ablauf dieses Skript mit „kollege“ noch einmal."
  echo "Beim ersten Mal auf seinem iPhone: Einstellungen → Allgemein → VPN & Geräteverwaltung → deine Apple-ID → Vertrauen."
  exit 0
fi
date +%s > "$ORDNER/zuletzt"
[ -n "$STAND" ] && echo "$STAND" > "$ORDNER/stand"
[ "$UDID" != "-" ] && echo "$UDID" > "$ORDNER/geraet"   # dieses iPhone ab jetzt merken (anderes: rm ~/.track/geraet)
# Ablauf aus dem Profil (Apple gibt UTC an): Sekunden nach ~/.track/bis für still, Anzeige in Ortszeit
read -r BISS BIS < <(security cms -D -i "$APP/embedded.mobileprovision" 2>/dev/null | /usr/bin/python3 -c "
import plistlib, sys, datetime
d = plistlib.loads(sys.stdin.buffer.read())['ExpirationDate'].replace(tzinfo=datetime.timezone.utc)
print(int(d.timestamp()), d.astimezone().strftime('%d.%m.%Y_%H:%M'))" 2>/dev/null || echo "- ?")
if [ "$BISS" != "-" ]; then echo "$BISS" > "$ORDNER/bis"; else rm -f "$ORDNER/bis"; fi
BIS=${BIS//_/ }
GESUND=$(codesign -d --entitlements - "$APP" 2>/dev/null | grep -c "healthkit" || true)
sag "Fertig. Track. ist auf dem iPhone, gültig bis $BIS. Health: $([ "$GESUND" -gt 0 ] && echo ja || echo nein)."
[ "$WAS" = "still" ] || echo "Beim ersten Mal: am iPhone Einstellungen → Allgemein → VPN & Geräteverwaltung → deine Apple-ID → Vertrauen. Von selbst erneuern: bash $HIER/mac.sh selbst"
