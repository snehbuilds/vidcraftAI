#!/usr/bin/env bash
set -e

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
ROOT="$( cd "$DIR/.." && pwd )"
cd "$ROOT"

echo "=========================================================="
echo "🧪 VidCraft macOS Studio — Automated Diagnostic & Self-Test"
echo "=========================================================="

FAILED=0

pass() {
  echo "  ✅ $1"
}

fail() {
  echo "  ❌ $1"
  FAILED=$((FAILED + 1))
}

# 1. System Dependencies
echo ""
echo "[1/6] Checking System & Hardware Toolchains..."
command -v node >/dev/null 2>&1 && pass "Node.js $(node -v) found" || fail "Node.js missing"
command -v ffmpeg >/dev/null 2>&1 && pass "FFmpeg found" || fail "FFmpeg missing"
command -v ffprobe >/dev/null 2>&1 && pass "FFprobe found" || fail "FFprobe missing"
source "$HOME/.cargo/env" 2>/dev/null || true
command -v cargo >/dev/null 2>&1 && pass "Rust/Cargo $(cargo -V) found" || fail "Cargo missing"

# Check Apple Silicon VideoToolbox
if ffmpeg -encoders 2>/dev/null | grep -q "h264_videotoolbox"; then
  pass "Apple Silicon VideoToolbox (h264_videotoolbox) hardware encoder active"
else
  fail "h264_videotoolbox encoder not available"
fi

# 2. Rust Workspace Compilation
echo ""
echo "[2/6] Verifying Rust Workspace Compilation..."
if cargo check --workspace --quiet 2>/dev/null; then
  pass "All Cargo workspace crates compile cleanly"
else
  fail "Cargo check failed"
fi

# 3. Python AI Sidecar Status
echo ""
echo "[3/6] Verifying Python AI Sidecar..."
SIDECAR_HEALTH=$(curl -s http://127.0.0.1:8765/health 2>/dev/null || true)
if echo "$SIDECAR_HEALTH" | grep -q "healthy"; then
  pass "Python AI Sidecar daemon running on :8765"
else
  echo "  ⚠️ Sidecar not running on :8765. Attempting to start in background..."
  ./services/python-sidecar/run.sh >/dev/null 2>&1 &
  sleep 3
  SIDECAR_HEALTH=$(curl -s http://127.0.0.1:8765/health 2>/dev/null || true)
  if echo "$SIDECAR_HEALTH" | grep -q "healthy"; then
    pass "Python AI Sidecar daemon successfully booted on :8765"
  else
    fail "Could not connect to Python AI Sidecar"
  fi
fi

# 4. Multi-TTS Synthesis & Lip-Sync RMS Extraction
echo ""
echo "[4/6] Testing Voice Studio Pipeline (Bengali Synthesis + RMS + Whisper)..."
SYNTH_RES=$(curl -s -X POST http://127.0.0.1:8765/pipeline/voice-studio \
  -H "Content-Type: application/json" \
  -d '{"text":"স্বাগত ভিডিও এআই স্টুডিওতে।","provider":"edge_tts","voice":"bn-BD-NabanitaNeural","language":"bn","fps":30}' 2>/dev/null || true)

if echo "$SYNTH_RES" | grep -q "success"; then
  FRAMES=$(echo "$SYNTH_RES" | grep -o '"rms_frame_count":[0-9]*' | cut -d: -f2)
  pass "Voice Studio pipeline operational ($FRAMES RMS frames generated)"
else
  fail "Voice Studio synthesis failed: $SYNTH_RES"
fi

# 5. Visual Engines & Headless Chrome CDP Streamer
echo ""
echo "[5/6] Inspecting Visual Engines via Headless Chrome CDP..."
node tools/capture_universal.mjs check --dir templates/canvas-cdp/tech-reel >/dev/null 2>&1 \
  && pass "Tech Reel (11 shots, 9:16) verified" \
  || fail "Tech Reel CDP boot failed"

node tools/capture_universal.mjs check --dir templates/canvas-cdp/night-file-3d >/dev/null 2>&1 \
  && pass "Night File 3D (Three.js SDF, 9:16) verified" \
  || fail "Night File 3D CDP boot failed"

node tools/capture_universal.mjs check --dir templates/canvas-cdp/shadow-puppet >/dev/null 2>&1 \
  && pass "Bengali Shadow Puppet (dual aspect) verified" \
  || fail "Shadow Puppet CDP boot failed"

# 6. Model Context Protocol (MCP) Server
echo ""
echo "[6/6] Verifying Stdio JSON-RPC MCP Server (videoai-mcp)..."
MCP_BIN="$ROOT/target/debug/videoai-mcp"
if [ ! -f "$MCP_BIN" ]; then
  cargo build --bin videoai-mcp --quiet
fi

MCP_LIST=$(echo '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}' | "$MCP_BIN" 2>/dev/null || true)
if echo "$MCP_LIST" | grep -q "quick_promo_reel"; then
  pass "videoai-mcp stdio protocol verified (tools/list returned successfully)"
else
  fail "videoai-mcp failed to return tools list"
fi

echo ""
echo "=========================================================="
if [ $FAILED -eq 0 ]; then
  echo "🎉 ALL TESTS PASSED! VidCraft macOS Studio is production-ready."
  exit 0
else
  echo "❌ $FAILED TEST(S) FAILED. Inspect logs above."
  exit 1
fi
