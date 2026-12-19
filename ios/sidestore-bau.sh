#!/bin/bash
# Baut SideStore mit Health-Patch (ios/sidestore-health.py) am Mac und legt SideStore.ipa nach iCloud Drive in den Ordner „Track.“.
# Nur nötig, wenn SideStore selbst neu gebraucht wird (neue Fassung, geänderter Patch): Das installierte erneuert sich von selbst.
# Ersetzt seit 18.12.2026 den Bau bei GitHub (Regel: Apps baut nur sein Mac). Braucht Xcode, sonst nichts (kein Homebrew).
# Am Mac belegt am 18.12.2026 (Xcode 27.3, rund 4,5 Minuten, 27,4 MB; IPHONE.md, „SideStore mit Health“).
set -eo pipefail
cd "$(dirname "$0")"
IOS=$(pwd)
# SideStore 0.7.0-alpha, fest auf den Commit hinter dem Tag (Audit 11.12.): ein später verschobener Tag bringt keinen fremden Code in den Bau
SHA=6032424a0e56c1c319762e786099bdd9186a238b
ORT="$IOS/build/sidestore"
rm -rf "$ORT" && mkdir -p "$ORT/ss" "$ORT/werkzeug"

echo "== Quelltext von SideStore holen =="
cd "$ORT/ss"
git init -q
git fetch -q --depth 1 https://github.com/SideStore/SideStore "$SHA"
git checkout -q FETCH_HEAD
git submodule update --init --recursive --depth 1

echo "== ldid holen (schreibt die Freigaben ohne Zertifikat in die App) =="
# Fertige Datei von GitHub statt über Homebrew; Prüfsumme der Fassung v2.1.5-procursus7 für Apple Silicon: ein ausgetauschter Download bricht ab
if ! command -v ldid >/dev/null; then
  curl -fsSL -o "$ORT/werkzeug/ldid" https://github.com/ProcursusTeam/ldid/releases/download/v2.1.5-procursus7/ldid_macosx_arm64
  echo "5dff8e6b8d9dc3ff7226276c81e09930865f15381f54cb55b98b196a94c5ca50  $ORT/werkzeug/ldid" | shasum -a 256 -c -
  chmod +x "$ORT/werkzeug/ldid"
  PATH="$ORT/werkzeug:$PATH"
fi

echo "== Patch =="
python3 "$IOS/sidestore-health.py"
git -C Dependencies/SideSign diff --stat

echo "== Bauen (dieselben Schritte wie scripts/ci/workflow.py build von SideStore) =="
xcodebuild -version
make -B build > "$ORT/bau.log" 2>&1 || { grep -E "error|BUILD" -B2 -A6 "$ORT/bau.log" | head -150; exit 1; }
tail -3 "$ORT/bau.log"
make fakesign
make ipa
unzip -l SideStore.ipa | grep -q "Payload/SideStore.app/Info.plist"

ZIEL="$HOME/Library/Mobile Documents/com~apple~CloudDocs/Track."
mkdir -p "$ZIEL" && cp SideStore.ipa "$ZIEL/SideStore.ipa"
ls -la "$ZIEL/SideStore.ipa"
echo "== Fertig: SideStore.ipa liegt in iCloud Drive im Ordner „Track.“ =="
