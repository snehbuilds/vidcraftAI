#!/usr/bin/env bash
set -e

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"

echo "=========================================================="
echo "🎬 Launching VideoAI macOS Studio (Atelier v4 + Sidecar)"
echo "=========================================================="

# 1. Start Python AI Sidecar daemon if not running
if ! curl -s http://127.0.0.1:8765/health >/dev/null 2>&1; then
  echo "🚀 Starting Python AI Sidecar on :8765..."
  ./services/python-sidecar/run.sh &
  sleep 2
fi

# 2. Check sidecar health
if curl -s http://127.0.0.1:8765/health >/dev/null 2>&1; then
  echo "✅ Python AI Sidecar online on http://127.0.0.1:8765"
else
  echo "⚠️ Python Sidecar starting in background..."
fi

# 3. Serve Frontend Studio & Open in Browser / Tauri
PORT=3000
echo "🌐 Starting VideoAI Studio Frontend on http://127.0.0.1:$PORT..."
echo ""
echo "Press Ctrl+C to terminate studio."
if [ -d "frontend/dist" ]; then
  npx --yes serve -l $PORT frontend/dist
else
  npx --yes serve -l $PORT frontend
fi
