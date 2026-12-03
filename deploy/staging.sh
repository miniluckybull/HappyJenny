#!/usr/bin/env bash
# HappyJenny staging：部署到 HK 机 127.0.0.1:8096，通过 SSH 隧道预览。
# 用法:
#   ./deploy/staging.sh             发布当前工作树
#   ./deploy/staging.sh --status    查看 staging 版本
#   ./deploy/staging.sh --rollback  回滚 staging
#
# 预览:
#   ssh -N -L 8096:127.0.0.1:8096 hk-happyjenny
#   打开 http://127.0.0.1:8096/
set -euo pipefail
cd "$(dirname "$0")/.."

SERVICE_NAME=happyjenny-staging \
REMOTE_DIR=/opt/happyjenny-staging \
BIND_HOST=127.0.0.1 \
MODE=system \
CHECK_HOST=127.0.0.1 \
ALLOW_NET= \
PUBLIC_URL="http://127.0.0.1:8096/（先开 SSH 隧道）" \
  ./deploy/deploy.sh hk-happyjenny 8096 "$@"