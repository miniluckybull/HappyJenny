#!/usr/bin/env bash
# 线上 HTTPS 全入口冒烟: ./deploy/check-live.sh [origin]
set -euo pipefail
ORIGIN="${1:-https://happyjenny.ardorbot.com}"
FAIL=0
for p in / /space-adventure /privacy /games/new-life/ /game/ /planet-game/ /manifest.webmanifest /sw.js; do
  code=$(curl -s -o /dev/null -w '%{http_code}' --connect-timeout 10 "$ORIGIN$p")
  echo "  $code $p"
  [ "$code" = 200 ] || FAIL=1
done
[ "$FAIL" = 0 ] && echo "LIVE OK: $ORIGIN" || { echo "LIVE CHECK FAILED"; exit 1; }
