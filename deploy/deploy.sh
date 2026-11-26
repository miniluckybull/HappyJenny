#!/usr/bin/env bash
# 部署 HappyJenny 到远程服务器。
# 用法: ./deploy/deploy.sh [ssh-host] [port]
# 环境变量:
#   REMOTE_DIR  远程目录 (默认 /home/yq/happyjenny)
#   CHECK_HOST  部署后 curl 验证用的主机 (默认 192.168.0.191)
#   MODE        user = systemd 用户服务(无需 sudo, 默认); system = 系统服务(需免密 sudo)
#   ALLOW_NET   访问白名单前缀(逗号分隔); 公网部署设为空串关闭白名单
set -euo pipefail
SSH_HOST="${1:-yq}"
PORT="${2:-8095}"
REMOTE_DIR="${REMOTE_DIR:-/home/yq/happyjenny}"
CHECK_HOST="${CHECK_HOST:-192.168.0.191}"
MODE="${MODE:-user}"
ALLOW_NET="${ALLOW_NET-192.168.0.,127.0.0.1,::1,::ffff:127.0.0.1,::ffff:192.168.0.}"
cd "$(dirname "$0")/.."

echo "==> 构建生产包"
npm run build

echo "==> 上传到 $SSH_HOST:$REMOTE_DIR"
ssh "$SSH_HOST" "mkdir -p '$REMOTE_DIR'"
rsync -az --delete dist/ "$SSH_HOST:$REMOTE_DIR/dist/"
rsync -az deploy/server.mjs "$SSH_HOST:$REMOTE_DIR/server.mjs"

echo "==> 安装/重启 systemd 服务 ($MODE, 端口 $PORT)"
NODE_BIN=$(ssh "$SSH_HOST" "command -v node")
UNIT=$(sed -e "s|@DIR@|$REMOTE_DIR|g" -e "s|@NODE@|$NODE_BIN|g" -e "s|@PORT@|$PORT|g" -e "s|@ALLOW@|$ALLOW_NET|g" deploy/happyjenny.service)
if [ "$MODE" = system ]; then
  printf '%s\n' "$UNIT" | ssh "$SSH_HOST" "sudo tee /etc/systemd/system/happyjenny.service >/dev/null && sudo systemctl daemon-reload && sudo systemctl enable happyjenny >/dev/null 2>&1 && sudo systemctl restart happyjenny"
else
  printf '%s\n' "$UNIT" | ssh "$SSH_HOST" "mkdir -p ~/.config/systemd/user && cat > ~/.config/systemd/user/happyjenny.service && systemctl --user daemon-reload && (systemctl --user enable happyjenny 2>/dev/null || true) && systemctl --user restart happyjenny"
fi

sleep 1
echo "==> 验证入口"
FAIL=0
for p in / /space-adventure /games/new-life/index.html /games/sound-island/index.html /game/ /planet-game/ /manifest.webmanifest /sw.js; do
  if [ "$MODE" = system ]; then
    # 系统服务模式端口通常不对公网开放(安全组)，在服务器本机验证
    code=$(ssh "$SSH_HOST" "curl -s -o /dev/null -w '%{http_code}' --connect-timeout 8 http://127.0.0.1:$PORT$p")
  else
    code=$(curl -s -o /dev/null -w '%{http_code}' --connect-timeout 8 "http://$CHECK_HOST:$PORT$p")
  fi
  echo "  $code $p"
  [ "$code" = 200 ] || FAIL=1
done
[ "$FAIL" = 0 ] || { echo "DEPLOY CHECK FAILED"; exit 1; }
if [ "$MODE" = system ]; then
  echo "==> 部署成功(本机验证通过，公网经 Caddy 反代): https://happyjenny.ardorbot.com/"
else
  echo "==> 部署成功: http://$CHECK_HOST:$PORT/"
fi
