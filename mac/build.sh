#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
name="Student Developer OS"
id="local.studentdeveloper.os"
if [[ "${1:-}" == "--test" ]]; then
    name="$name QA"
    id="$id.qa"
fi
out="${MAC_BUILD_DIR:-$PWD/build}"
mkdir -p "$out"
temp="$(mktemp -d "$out/.build.XXXXXXXX")"
trap 'rm -rf "$temp"' EXIT
bundle="$temp/$name.app"
resources="$bundle/Contents/Resources"
mkdir -p "$bundle/Contents/MacOS" "$resources" "$temp/App.iconset"
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/vite build --mode mac --outDir "$resources/Web"
swiftc -target arm64-apple-macosx14.0 -O mac/WorkspaceStore.swift mac/main.swift -o "$bundle/Contents/MacOS/StudentOS"
swift mac/icon.swift "$temp/App.iconset"
iconutil -c icns "$temp/App.iconset" -o "$resources/App.icns"
cp node_modules/@fontsource-variable/inter/LICENSE "$resources/Inter-License.txt"
cat >"$bundle/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>$name</string>
<key>CFBundleDisplayName</key><string>$name</string>
<key>CFBundleIdentifier</key><string>$id</string>
<key>CFBundleExecutable</key><string>StudentOS</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleVersion</key><string>2</string>
<key>CFBundleShortVersionString</key><string>1.1.0</string>
<key>CFBundleIconFile</key><string>App.icns</string>
<key>LSMinimumSystemVersion</key><string>14.0</string>
<key>LSApplicationCategoryType</key><string>public.app-category.productivity</string>
<key>NSHighResolutionCapable</key><true/>
<key>NSPrincipalClass</key><string>NSApplication</string>
</dict></plist>
PLIST
plutil -lint "$bundle/Contents/Info.plist"
codesign -s - -f --options runtime --timestamp=none "$bundle"
codesign --verify --strict --verbose "$bundle"
if [[ -e "$out/$name.app" ]]; then mv "$out/$name.app" "$temp/old.app"; fi
mv "$bundle" "$out/"
echo "Built $out/$name.app"
