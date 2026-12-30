#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export EXPO_NO_TELEMETRY=1 COCOAPODS_DISABLE_STATS=true
if ! xcodebuild -version >/dev/null; then echo "Installa Xcode e aprilo una volta prima di continuare."; exit 1; fi
if ! command -v node >/dev/null || ! command -v pod >/dev/null; then
  if ! command -v brew >/dev/null; then echo "Servono Node.js 22 e CocoaPods. Installali e ripeti."; exit 1; fi
  command -v node >/dev/null || brew install node@22
  command -v node >/dev/null || export PATH="$(brew --prefix node@22)/bin:$PATH"
  command -v pod >/dev/null || brew install cocoapods
fi
npm ci
cd ios
printf 'export NODE_BINARY="%s"\n' "$(command -v node)" > .xcode.env.local
pod install
open FormulaPad.xcworkspace
