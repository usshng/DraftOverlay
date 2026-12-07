#!/bin/bash
# Compila DraftOverlay.app en ./build. Requiere las herramientas de Xcode.
set -euo pipefail
cd "$(dirname "$0")"

APP="build/DraftOverlay.app"
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

swiftc -O -swift-version 5 -target arm64-apple-macosx13.0 \
  Sources/main.swift -o "$APP/Contents/MacOS/DraftOverlay"
cp Info.plist "$APP/Contents/Info.plist"
cp -R ui "$APP/Contents/Resources/ui"
find "$APP" -name '._*' -delete

echo "Listo: $APP"
