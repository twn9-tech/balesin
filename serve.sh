#!/usr/bin/env bash
# Jalankan Balesin secara lokal (butuh python3).
set -euo pipefail

PORT="${1:-8080}"
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

cd "$DIR"
echo "Balesin tersedia di: http://127.0.0.1:${PORT}/"
echo "Tekan Ctrl+C untuk berhenti."

if command -v termux-open-url >/dev/null 2>&1; then
  (sleep 1 && termux-open-url "http://127.0.0.1:${PORT}/") >/dev/null 2>&1 || true
fi

exec python3 -m http.server "$PORT" --bind 127.0.0.1
