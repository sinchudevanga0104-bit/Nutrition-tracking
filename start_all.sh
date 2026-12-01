#!/bin/bash
# ==============================================================================
# NutriTrack AI - Unified Startup Script
# Starts FastAPI Backend Server, Cloudflare Tunnel (for Expo on phone), & Mobile App
# ==============================================================================

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$PROJECT_ROOT/backend"
MOBILE_DIR="$PROJECT_ROOT/mobile"
VENV_UVICORN="$BACKEND_DIR/venv/bin/uvicorn"

echo "=========================================================="
echo "🌱 Starting NutriTrack AI Backend & Mobile Environment..."
echo "=========================================================="

# 0. Pre-flight environment checks
if [ ! -x "$VENV_UVICORN" ]; then
  echo "❌ Error: Backend virtual environment not found at $VENV_UVICORN"
  echo "   Run: cd backend && python3.12 -m venv venv && ./venv/bin/pip install -r requirements.txt"
  exit 1
fi

if ! command -v npx &> /dev/null; then
  echo "❌ Error: Node.js / npx is not installed or not in PATH."
  exit 1
fi

if [ ! -d "$MOBILE_DIR/node_modules" ]; then
  echo "❌ Error: Mobile dependencies not installed in $MOBILE_DIR/node_modules"
  echo "   Run: cd mobile && npm install"
  exit 1
fi

if ! command -v curl &> /dev/null; then
  echo "❌ Error: curl is required for backend health checks."
  exit 1
fi

# 1. Kill any stale backend on port 8000
STALE_PID=$(lsof -ti :8000 2>/dev/null || true)
if [ -n "$STALE_PID" ]; then
  echo "Stopping stale process on port 8000 (PID: $STALE_PID)..."
  kill -9 $STALE_PID 2>/dev/null || true
  sleep 1
fi

# 2. Start FastAPI Server
echo "🚀 Launching FastAPI Backend on http://0.0.0.0:8000..."
cd "$BACKEND_DIR" || exit 1
"$VENV_UVICORN" app.main:app --host 0.0.0.0 --port 8000 --reload > "$PROJECT_ROOT/backend.log" 2>&1 &
BACKEND_PID=$!
echo "Backend running with PID $BACKEND_PID. (Logs: backend.log)"

# Cleanup on exit
TUNNEL_PID=""
cleanup() {
  [ -n "$BACKEND_PID" ] && kill "$BACKEND_PID" 2>/dev/null || true
  [ -n "$TUNNEL_PID" ] && kill "$TUNNEL_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

# Wait up to 10s for FastAPI health check
BACKEND_READY=0
for i in $(seq 1 10); do
  if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
    echo "❌ FastAPI Backend process exited unexpectedly. Last log lines:"
    tail -n 20 "$PROJECT_ROOT/backend.log"
    exit 1
  fi
  if curl -sf http://127.0.0.1:8000/ > /dev/null; then
    BACKEND_READY=1
    break
  fi
  sleep 1
done

if [ "$BACKEND_READY" -eq 1 ]; then
  echo "✅ FastAPI Backend is healthy and connected to database!"
else
  echo "❌ FastAPI Backend failed health check on http://127.0.0.1:8000/ after 10s. Check backend.log:"
  tail -n 20 "$PROJECT_ROOT/backend.log"
  exit 1
fi

# 3. Check / Start Cloudflare Tunnel for mobile device access
if command -v cloudflared &> /dev/null; then
  echo "🌐 Starting Cloudflare public tunnel for mobile device access..."
  cloudflared tunnel --url http://127.0.0.1:8000 > "$PROJECT_ROOT/tunnel.log" 2>&1 &
  TUNNEL_PID=$!

  TUNNEL_URL=""
  for i in $(seq 1 10); do
    TUNNEL_URL=$(grep -o 'https://[-a-z0-9.]*\.trycloudflare\.com' "$PROJECT_ROOT/tunnel.log" | head -n 1 || true)
    if [ -n "$TUNNEL_URL" ]; then
      break
    fi
    sleep 1
  done

  if [ -n "$TUNNEL_URL" ]; then
    echo "🔗 Cloudflare Tunnel active at: $TUNNEL_URL"
    echo "Updating mobile/src/api/client.js with active tunnel..."
    if [ "$(uname -s)" = "Darwin" ]; then
      sed -i '' "s|const TUNNEL_URL = '.*';|const TUNNEL_URL = '$TUNNEL_URL';|g" "$MOBILE_DIR/src/api/client.js"
    else
      sed -i "s|const TUNNEL_URL = '.*';|const TUNNEL_URL = '$TUNNEL_URL';|g" "$MOBILE_DIR/src/api/client.js"
    fi
  else
    echo "⚠️ Cloudflare Tunnel URL not detected within 10s; continuing with LAN/localhost fallback."
  fi
else
  echo "ℹ️ cloudflared not found; skipping public tunnel (LAN/localhost mode only)."
fi

# 4. Start Expo Mobile App
echo "📱 Starting Expo Mobile App..."
cd "$MOBILE_DIR" || exit 1
npx expo start --port 8085 --tunnel -c
