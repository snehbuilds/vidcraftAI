#!/usr/bin/env bash
set -e

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
ROOT="$( cd "$DIR/.." && pwd )"
cd "$ROOT"

echo "=========================================================="
echo "📦 Building VidCraft macOS .app & .dmg Bundle"
echo "=========================================================="

DIST_DIR="$ROOT/dist"
APP_NAME="VidCraft"
APP_BUNDLE="$DIST_DIR/$APP_NAME.app"
DMG_NAME="VidCraft-1.0.0-macOS-arm64.dmg"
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
    <string>VidCraft</string>
    <key>CFBundleExecutable</key>
    <string>VidCraft</string>
    <key>CFBundleIconFile</key>
    <string>AppIcon</string>
    <key>CFBundleIdentifier</key>
    <string>com.vidcraft.studio</string>
    <key>CFBundleInfoDictionaryVersion</key>
    <string>6.0</string>
    <key>CFBundleName</key>
    <string>VidCraft</string>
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

# 6. Copy Studio Resources and Assets into Bundle
echo "📂 Bundling VidCraft React UI, icon, templates, tools, and Stickman Studio into Resources..."
mkdir -p "$RESOURCES/frontend" "$RESOURCES/templates" "$RESOURCES/tools" "$RESOURCES/services" "$RESOURCES/assets" "$RESOURCES/Stickman-Studio"

if [ -d "$ROOT/frontend/dist" ]; then
  cp -r "$ROOT/frontend/dist/"* "$RESOURCES/frontend/"
else
  cp -r "$ROOT/frontend/"* "$RESOURCES/frontend/"
fi
cp -r "$ROOT/templates/"* "$RESOURCES/templates/"
cp -r "$ROOT/tools/"* "$RESOURCES/tools/"
cp -r "$ROOT/services/"* "$RESOURCES/services/"
cp -r "$ROOT/assets/"* "$RESOURCES/assets/"
cp "$ROOT/assets/AppIcon.icns" "$RESOURCES/AppIcon.icns"
cp "$ROOT/videoai-mcp.json" "$RESOURCES/"
rsync -a --exclude='.git' --exclude='__pycache__' "$ROOT/Stickman-Studio/" "$RESOURCES/Stickman-Studio/" || cp -r "$ROOT/Stickman-Studio/src" "$RESOURCES/Stickman-Studio/"

# 7. Compile Native macOS Cocoa Executable
echo "🔨 Compiling native Apple Silicon Cocoa Mach-O binary..."
clang -O2 -fobjc-arc -framework Cocoa -framework WebKit "$ROOT/src-native/main.m" -o "$MACOS/VidCraft"

chmod +x "$MACOS/VidCraft"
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
