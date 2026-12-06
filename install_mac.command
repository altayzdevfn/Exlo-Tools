#!/bin/bash
# Exlo Tools installer for macOS — double-click to run
set -e
SRC="$(cd "$(dirname "$0")" && pwd)"
DEST="$HOME/Library/Application Support/Adobe/CEP/extensions/ExloTools"
echo "Installing Exlo Tools..."
for v in 9 10 11 12 13; do defaults write com.adobe.CSXS.$v PlayerDebugMode 1; done
rm -rf "$DEST"; mkdir -p "$DEST"
cp -R "$SRC/CSXS" "$SRC/css" "$SRC/js" "$SRC/jsx" "$SRC/assets" "$SRC/icons" "$SRC/index.html" "$SRC/.debug" "$DEST/"
echo "Done! Restart After Effects, then open Window > Extensions > Exlo Tools."
