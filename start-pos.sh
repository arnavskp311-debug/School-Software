#!/usr/bin/env bash

# Hotel Annpurna 100% Offline LAN POS Server
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "======================================================="
echo "   HOTEL ANNPURNA - 100% OFFLINE LAN POS SYSTEM"
echo "======================================================="
echo ""

if ! command -v node &> /dev/null; then
    echo "[ERROR] Node.js is not installed or not in PATH."
    exit 1
fi

if [ ! -d ".next" ]; then
    echo "[.next folder not found] Running initial production build..."
    npm run build
fi

echo "[Launching POS Server on 0.0.0.0:3000...]"
echo "POS Terminal:  http://localhost:3000/admin (PIN: 1234)"
echo ""

(
    sleep 2
    if command -v xdg-open &> /dev/null; then
        xdg-open "http://localhost:3000/admin"
    elif command -v open &> /dev/null; then
        open "http://localhost:3000/admin"
    fi
) &

npm run start
