#!/usr/bin/env bash
set -e

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
ROOT="$( cd "$DIR/.." && pwd )"
cd "$ROOT"

echo "=========================================================="
echo "📦 Building VideoAI Studio macOS .app & .dmg Bundle"
echo "=========================================================="

DIST_DIR="$ROOT/dist"
APP_NAME="VideoAI Studio"
APP_BUNDLE="$DIST_DIR/$APP_NAME.app"
DMG_NAME="VideoAI-Studio-1.0.0-macOS-arm64.dmg"
DMG_PATH="$DIST_DIR/$DMG_NAME"
STAGING_DIR="$DIST_DIR/dmg_staging"

# 1. Clean previous build
rm -rf "$APP_BUNDLE" "$STAGING_DIR" "$DMG_PATH"
mkdir -p "$DIST_DIR" "$STAGING_DIR"

# 2. Build Release Binaries if not present
if [ ! -f "$ROOT/target/release/videoai-app" ] || [ ! -f "$ROOT/target/release/videoai-mcp" ]; then
  echo "🔨 Compiling Rust release binaries..."
  source "$HOME/.cargo/env" 2>/dev/null || true
  cargo build --release --workspace
fi

# 3. Create .app Bundle Directory Structure
echo "📁 Assembling $APP_NAME.app bundle structure..."
CONTENTS="$APP_BUNDLE/Contents"
MACOS="$CONTENTS/MacOS"
RESOURCES="$CONTENTS/Resources"

mkdir -p "$MACOS" "$RESOURCES"

# 4. Copy Binaries
cp "$ROOT/target/release/videoai-app" "$MACOS/videoai-app"
cp "$ROOT/target/release/videoai-mcp" "$MACOS/videoai-mcp"

# 5. Create macOS Info.plist
cat > "$CONTENTS/Info.plist" << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleDevelopmentRegion</key>
    <string>en</string>
    <key>CFBundleDisplayName</key>
    <string>VideoAI Studio</string>
    <key>CFBundleExecutable</key>
    <string>VideoAI Studio</string>
    <key>CFBundleIconFile</key>
    <string>AppIcon</string>
    <key>CFBundleIdentifier</key>
    <string>com.videoai.studio</string>
    <key>CFBundleInfoDictionaryVersion</key>
    <string>6.0</string>
    <key>CFBundleName</key>
    <string>VideoAI Studio</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>CFBundleShortVersionString</key>
    <string>1.0.0</string>
    <key>CFBundleVersion</key>
    <string>1</string>
    <key>LSMinimumSystemVersion</key>
    <string>12.0</string>
    <key>NSHighResolutionCapable</key>
    <true/>
    <key>NSSupportsAutomaticGraphicsSwitching</key>
    <true/>
</dict>
</plist>
EOF

# 6. Copy Studio Resources into Bundle
echo "📂 Bundling Atelier v4 UI, templates, and tools into Resources..."
mkdir -p "$RESOURCES/frontend" "$RESOURCES/templates" "$RESOURCES/tools" "$RESOURCES/services"

cp -r "$ROOT/frontend/"* "$RESOURCES/frontend/"
cp -r "$ROOT/templates/"* "$RESOURCES/templates/"
cp -r "$ROOT/tools/"* "$RESOURCES/tools/"
cp -r "$ROOT/services/"* "$RESOURCES/services/"
cp "$ROOT/videoai-mcp.json" "$RESOURCES/"

# 7. Create Native Launch Executable
cat > "$MACOS/VideoAI Studio" << 'EOF'
#!/bin/bash
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
CONTENTS="$( cd "$DIR/.." && pwd )"
RESOURCES="$CONTENTS/Resources"

export VIDEOAI_WORKSPACE="$RESOURCES"
export VIDEOAI_CACHE_DIR="$HOME/Library/Caches/com.videoai.studio"
mkdir -p "$VIDEOAI_CACHE_DIR"

# 1. Start Python AI Sidecar on :8765 if not active
if ! curl -s http://127.0.0.1:8765/health >/dev/null 2>&1; then
  if [ -x "$RESOURCES/services/python-sidecar/run.sh" ]; then
    "$RESOURCES/services/python-sidecar/run.sh" > "$VIDEOAI_CACHE_DIR/sidecar.log" 2>&1 &
  fi
fi

# 2. Start Studio Web Server
STATIC_PORT=3131
npx --yes serve -l $STATIC_PORT "$RESOURCES/frontend" > "$VIDEOAI_CACHE_DIR/studio.log" 2>&1 &
SERVER_PID=$!

sleep 1

# 3. Open Native App Window via Chrome App Mode or default browser
CHROME_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
if [ -f "$CHROME_BIN" ]; then
  exec "$CHROME_BIN" --app="http://127.0.0.1:$STATIC_PORT" --window-size=1440,900
else
  open "http://127.0.0.1:$STATIC_PORT"
fi
EOF

chmod +x "$MACOS/VideoAI Studio"
chmod +x "$MACOS/videoai-app"
chmod +x "$MACOS/videoai-mcp"

# 8. Create macOS .dmg Disk Image
echo "💿 Creating Apple Disk Image (.dmg)..."
cp -r "$APP_BUNDLE" "$STAGING_DIR/"
ln -s /Applications "$STAGING_DIR/Applications"

hdiutil create \
  -volname "$APP_NAME" \
  -srcfolder "$STAGING_DIR" \
  -ov \
  -format UDZO \
  "$DMG_PATH"

rm -rf "$STAGING_DIR"

echo "=========================================================="
echo "🎉 Build Complete!"
echo "App Bundle: $APP_BUNDLE"
echo "DMG Image:  $DMG_PATH"
echo "=========================================================="
ls -lh "$DMG_PATH" "$APP_BUNDLE"
