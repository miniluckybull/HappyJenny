#!/usr/bin/env bash
# 生成昨天的匿名日报（UTC 日期）。
# 用法: ./scripts/daily-report.sh [YYYY-MM-DD]
set -euo pipefail
cd "$(dirname "$0")/.."

DAY="${1:-}"
if [ -z "$DAY" ]; then
  # macOS 用 -v；Linux 回退到 -d。
  DAY=$(date -u -v-1d +%F 2>/dev/null || date -u -d 'yesterday' +%F)
fi

ssh hk-happyjenny "cat /opt/happyjenny/var/metrics/$DAY.ndjson" \
  | node scripts/metrics-rollup.mjs --date "$DAY"