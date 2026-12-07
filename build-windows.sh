#!/bin/bash
# Empaqueta DraftOverlay para Windows (x64) desde el Mac.
# Resultado: build/DraftOverlay-win-x64.zip  (descomprimir y abrir DraftOverlay.exe)
#
# Se trabaja en el disco interno porque exFAT no admite los enlaces de node_modules.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
WORK="$HOME/Library/Caches/DraftOverlay-build"

mkdir -p "$WORK/app" "$ROOT/build"
rm -rf "$WORK/app/ui" "$WORK/out"
cp "$ROOT"/windows/main.js "$ROOT"/windows/lcu-socket.js "$ROOT"/windows/ui-strings.js "$ROOT"/windows/preload.js "$ROOT"/windows/settings.html "$ROOT"/windows/music.html "$ROOT"/windows/package.json "$WORK/app/"
cp -R "$ROOT/ui" "$WORK/app/ui"
find "$WORK/app" -name '._*' -not -path '*/node_modules/*' -delete

cd "$WORK/app"
npm install --no-audit --no-fund
npx electron-packager . DraftOverlay --platform=win32 --arch=x64 --asar --out="$WORK/out" --overwrite --ignore='^/out'

cd "$WORK/out"
rm -f "$ROOT/build/DraftOverlay-win-x64.zip"
zip -qr "$ROOT/build/DraftOverlay-win-x64.zip" DraftOverlay-win32-x64
echo "Listo: $ROOT/build/DraftOverlay-win-x64.zip"
