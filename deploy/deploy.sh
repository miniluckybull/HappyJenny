#!/usr/bin/env bash
# HappyJenny 版本化部署：releases/<id> + current 软链 + 冒烟 + 失败自动回滚。
#
# 用法:
#   ./deploy/deploy.sh [ssh-host] [port]                 发布新版本（默认）
#   ./deploy/deploy.sh [ssh-host] [port] --rollback      回滚到上一个版本
#   ./deploy/deploy.sh [ssh-host] [port] --status        查看版本
#   ./deploy/deploy.sh [ssh-host] [port] --freeze        冻结部署
#   ./deploy/deploy.sh [ssh-host] [port] --unfreeze      解冻
#
# 环境变量:
#   REMOTE_DIR     远程根目录（默认 /home/yq/happyjenny）
#   CHECK_HOST     非 system 模式的验证主机（默认 192.168.0.191）
#   MODE           user（默认）| system
#   ALLOW_NET      访问白名单（公网部署设为空串）
#   KEEP_RELEASES  保留版本数（默认 5）
#   RELEASE_ID     自定义版本号
#   SKIP_BUILD=1   跳过 npm run build
#   SIMULATE=1     本地模拟：不需要 ssh，REMOTE_DIR 用本地临时目录
#   SIM_PORT       模拟端口（默认 18095）
#   SERVICE_NAME   systemd 服务名（默认 happyjenny；staging 用 happyjenny-staging）
#   BIND_HOST      监听地址（默认 0.0.0.0；staging 用 127.0.0.1）
#   PUBLIC_URL     部署成功时打印的地址（默认正式站）
#
# 例:
#   MODE=system REMOTE_DIR=/opt/happyjenny CHECK_HOST=127.0.0.1 ALLOW_NET= \
#     ./deploy/deploy.sh hk-happyjenny 8095
#   SIMULATE=1 REMOTE_DIR=/tmp/hj-deploy ./deploy/deploy.sh --release
set -euo pipefail

cd "$(dirname "$0")/.."

ACTION=release
SIMULATE="${SIMULATE:-0}"
POSITIONAL=()
for arg in "$@"; do
  case "$arg" in
    --release) ACTION=release ;;
    --rollback) ACTION=rollback ;;
    --status) ACTION=status ;;
    --freeze) ACTION=freeze ;;
    --unfreeze) ACTION=unfreeze ;;
    -h|--help) awk 'NR>1 && /^#/ {sub(/^# ?/,""); print; next} NR>1 {exit}' "$0"; exit 0 ;;
    --*) echo "未知参数: $arg" >&2; exit 2 ;;
    *) POSITIONAL+=("$arg") ;;
  esac
done

SSH_HOST="yq"
PORT="8095"
if [ "${#POSITIONAL[@]}" -gt 0 ]; then SSH_HOST="${POSITIONAL[0]}"; fi
if [ "${#POSITIONAL[@]}" -gt 1 ]; then PORT="${POSITIONAL[1]}"; fi

REMOTE_DIR="${REMOTE_DIR:-/home/yq/happyjenny}"
CHECK_HOST="${CHECK_HOST:-192.168.0.191}"
MODE="${MODE:-user}"
ALLOW_NET="${ALLOW_NET-192.168.0.,127.0.0.1,::1,::ffff:127.0.0.1,::ffff:192.168.0.}"
KEEP_RELEASES="${KEEP_RELEASES:-5}"
SERVICE_NAME="${SERVICE_NAME:-happyjenny}"
BIND_HOST="${BIND_HOST:-0.0.0.0}"
PUBLIC_URL="${PUBLIC_URL:-https://happyjenny.ardorbot.com/}"
RELEASES="$REMOTE_DIR/releases"
SIM_PORT="${SIM_PORT:-18095}"
# 复用一条 SSH 连接，减少认证次数（也降低 fail2ban / 云安全误封的概率）。
SSH_CTL="${TMPDIR:-/tmp}/hj-ssh-$$-%r@%h:%p"
SSH_OPTS=(-o ControlMaster=auto -o "ControlPath=$SSH_CTL" -o ControlPersist=5m)
SSH_OPTS_STR="-o ControlMaster=auto -o ControlPath=$SSH_CTL -o ControlPersist=5m"

log() { printf '==> %s\n' "$*"; }
die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

ssh_run() { ssh "${SSH_OPTS[@]}" "$@"; }

# 在远程（或本地模拟）执行一段 bash 脚本；脚本通过 $1/$2... 取参数。
remote_script() {
  if [ "$SIMULATE" = 1 ]; then
    bash -s "$@"
  else
    ssh_run "$SSH_HOST" 'bash -s' "$@"
  fi
}

push_dist() {
  local dest="$1"
  if [ "$SIMULATE" = 1 ]; then
    mkdir -p "$dest/dist"
    rsync -a --delete dist/ "$dest/dist/"
  else
    rsync -az --delete -e "ssh $SSH_OPTS_STR" dist/ "$SSH_HOST:$dest/dist/"
  fi
}

push_server() {
  local dest="$1"
  if [ "$SIMULATE" = 1 ]; then
    cp deploy/server.mjs "$dest/server.mjs"
  else
    rsync -az -e "ssh $SSH_OPTS_STR" deploy/server.mjs "$SSH_HOST:$dest/server.mjs"
  fi
}

write_unit() {
  local node_bin unit
  node_bin=$(remote_script <<'REMOTE'
command -v node
REMOTE
)
  unit=$(sed -e "s|@DIR@|$REMOTE_DIR/current|g" \
             -e "s|@NODE@|$node_bin|g" \
             -e "s|@PORT@|$PORT|g" \
             -e "s|@ALLOW@|$ALLOW_NET|g" \
             -e "s|@METRICS@|$REMOTE_DIR/var/metrics|g" \
             -e "s|@HOST@|$BIND_HOST|g" deploy/happyjenny.service)
  if [ "$SIMULATE" = 1 ]; then
    printf '%s\n' "$unit" > "$REMOTE_DIR/unit.preview"
    return 0
  fi
  if [ "$MODE" = system ]; then
    printf '%s\n' "$unit" | ssh_run "$SSH_HOST" "sudo tee /etc/systemd/system/$SERVICE_NAME.service >/dev/null && sudo systemctl daemon-reload && sudo systemctl enable $SERVICE_NAME >/dev/null 2>&1"
  else
    printf '%s\n' "$unit" | ssh_run "$SSH_HOST" "mkdir -p ~/.config/systemd/user && cat > ~/.config/systemd/user/$SERVICE_NAME.service && systemctl --user daemon-reload && (systemctl --user enable $SERVICE_NAME 2>/dev/null || true)"
  fi
}

SIM_PID=""
sim_start() {
  PORT="$SIM_PORT" HOST=127.0.0.1 ALLOW_NET= METRICS_DIR="$REMOTE_DIR/var/metrics" node "$REMOTE_DIR/current/server.mjs" \
    >"${TMPDIR:-/tmp}/happyjenny-sim.log" 2>&1 &
  SIM_PID=$!
  sleep 1
  if ! kill -0 "$SIM_PID" 2>/dev/null; then
    cat "${TMPDIR:-/tmp}/happyjenny-sim.log" >&2 || true
    die "模拟服务器启动失败"
  fi
}
sim_stop() {
  if [ -n "${SIM_PID:-}" ]; then
    kill "$SIM_PID" 2>/dev/null || true
    wait "$SIM_PID" 2>/dev/null || true
    SIM_PID=""
  fi
}
if [ "$SIMULATE" = 1 ]; then trap sim_stop EXIT; fi

restart_service() {
  if [ "$SIMULATE" = 1 ]; then
    sim_stop
    sim_start
  elif [ "$MODE" = system ]; then
    ssh_run "$SSH_HOST" "sudo systemctl restart $SERVICE_NAME"
  else
    ssh_run "$SSH_HOST" "systemctl --user restart $SERVICE_NAME"
  fi
}

smoke() {
  local fail=0 p code
  for p in / /space-adventure /games/new-life/index.html /games/sound-island/index.html /game/ /planet-game/ /manifest.webmanifest /sw.js; do
    if [ "$SIMULATE" = 1 ]; then
      code=$(curl -s -o /dev/null -w '%{http_code}' --connect-timeout 5 "http://127.0.0.1:$SIM_PORT$p" || true)
    elif [ "$MODE" = system ]; then
      code=$(ssh_run "$SSH_HOST" "curl -s -o /dev/null -w '%{http_code}' --connect-timeout 8 http://127.0.0.1:$PORT$p" || true)
    else
      code=$(curl -s -o /dev/null -w '%{http_code}' --connect-timeout 8 "http://$CHECK_HOST:$PORT$p" || true)
    fi
    printf '  %s %s\n' "${code:-000}" "$p"
    [ "$code" = 200 ] || fail=1
  done
  return "$fail"
}

prune() {
  remote_script "$REMOTE_DIR" "$KEEP_RELEASES" <<'REMOTE'
set -euo pipefail
ROOT="$1"; KEEP="$2"
CUR=$(readlink "$ROOT/current" 2>/dev/null || true)
if [ -n "$CUR" ]; then CUR_NAME=$(basename "$CUR"); else CUR_NAME=""; fi
cd "$ROOT/releases"
ls -1dt */ 2>/dev/null | sed 's#/$##' | tail -n +$((KEEP + 1)) | while read -r d; do
  if [ "$d" != "$CUR_NAME" ]; then rm -rf -- "$d"; fi
done
REMOTE
}

release() {
  log "检查部署冻结"
  if remote_script "$REMOTE_DIR" <<'REMOTE'
test -e "$1/DEPLOY_FREEZE"
REMOTE
  then
    die "部署已冻结（$REMOTE_DIR/DEPLOY_FREEZE）；先执行 --unfreeze"
  fi

  if [ "${SKIP_BUILD:-0}" != 1 ]; then
    log "构建生产包"
    npm run build
  else
    log "跳过构建（SKIP_BUILD=1）"
  fi

  local rel_id rel_dir old commit dirty
  rel_id="${RELEASE_ID:-$(date -u +%Y%m%d-%H%M%S)}"
  rel_dir="$RELEASES/$rel_id"
  log "版本: $rel_id"

  log "初始化目录（首次会迁移旧布局）"
  remote_script "$REMOTE_DIR" "$rel_id" <<'REMOTE'
set -euo pipefail
ROOT="$1"; ID="$2"
mkdir -p "$ROOT/releases"
if [ ! -L "$ROOT/current" ] && [ -d "$ROOT/dist" ]; then
  LEGACY="$ROOT/releases/legacy-$ID"
  mkdir -p "$LEGACY"
  cp -a "$ROOT/dist" "$LEGACY/dist"
  if [ -f "$ROOT/server.mjs" ]; then cp -a "$ROOT/server.mjs" "$LEGACY/server.mjs"; fi
  ln -sfn "$LEGACY" "$ROOT/current"
  echo "已迁移旧布局到 $LEGACY"
fi
REMOTE

  log "上传到 $rel_dir"
  remote_script "$REMOTE_DIR" "$rel_id" <<'REMOTE'
set -euo pipefail
mkdir -p "$1/releases/$2"
REMOTE
  push_dist "$rel_dir"
  push_server "$rel_dir"

  commit=$(git rev-parse --short HEAD 2>/dev/null || echo unknown)
  dirty=$(git status --porcelain --untracked-files=no 2>/dev/null | wc -l | tr -d ' ')
  remote_script "$rel_dir" "$rel_id" "$commit" "$dirty" "$(date -u +%FT%TZ)" <<'REMOTE'
set -euo pipefail
DIR="$1"; ID="$2"; COMMIT="$3"; DIRTY="$4"; BUILT="$5"
printf 'id=%s\ncommit=%s\ndirty=%s\nbuilt_at=%s\n' "$ID" "$COMMIT" "$DIRTY" "$BUILT" > "$DIR/RELEASE"
REMOTE

  log "切换 current"
  old=$(remote_script "$REMOTE_DIR" "$rel_dir" <<'REMOTE'
set -euo pipefail
ROOT="$1"; NEW="$2"
OLD=$(readlink "$ROOT/current" 2>/dev/null || true)
ln -sfn "$NEW" "$ROOT/current"
printf '%s' "$OLD"
REMOTE
)

  log "写入 systemd 单元并重启（$MODE，端口 $PORT）"
  write_unit
  restart_service
  sleep 1

  if smoke; then
    prune
    log "部署成功: $PUBLIC_URL"
    return 0
  fi

  if [ -n "$old" ]; then
    log "冒烟失败，回滚到 $old"
    remote_script "$REMOTE_DIR" "$old" <<'REMOTE'
set -euo pipefail
ln -sfn "$2" "$1/current"
REMOTE
    restart_service
    sleep 1
    smoke || true
  fi
  die "发布失败：已切回上一版本，请检查日志"
}

rollback() {
  local prev
  log "查找上一个版本"
  prev=$(remote_script "$REMOTE_DIR" <<'REMOTE'
set -euo pipefail
ROOT="$1"
CUR=$(readlink "$ROOT/current" 2>/dev/null || true)
ls -1dt "$ROOT/releases"/*/ 2>/dev/null | sed 's#/$##' | while read -r d; do
  if [ "$d" != "$CUR" ]; then printf '%s\n' "$d"; break; fi
done
REMOTE
)
  [ -n "$prev" ] || die "没有可回滚的版本"
  log "回滚到 $prev"
  remote_script "$REMOTE_DIR" "$prev" <<'REMOTE'
set -euo pipefail
ln -sfn "$2" "$1/current"
REMOTE
  restart_service
  sleep 1
  smoke || die "回滚后冒烟失败，需要人工介入"
  log "回滚完成"
}

status() {
  remote_script "$REMOTE_DIR" <<'REMOTE'
set -euo pipefail
ROOT="$1"
CUR=$(readlink "$ROOT/current" 2>/dev/null || echo none)
printf 'root: %s\ncurrent: %s\n' "$ROOT" "$CUR"
if [ -d "$ROOT/releases" ]; then
  printf 'releases:\n'
  ls -1dt "$ROOT/releases"/*/ 2>/dev/null | sed 's#/$##' | while read -r d; do
    if [ "$d" = "$CUR" ]; then printf '  * %s\n' "$(basename "$d")"; else printf '    %s\n' "$(basename "$d")"; fi
  done
fi
REMOTE
}

freeze() {
  remote_script "$REMOTE_DIR" <<'REMOTE'
set -euo pipefail
mkdir -p "$1"
touch "$1/DEPLOY_FREEZE"
REMOTE
  log "已冻结: $REMOTE_DIR/DEPLOY_FREEZE"
}

unfreeze() {
  remote_script "$REMOTE_DIR" <<'REMOTE'
set -euo pipefail
rm -f "$1/DEPLOY_FREEZE"
REMOTE
  log "已解冻: $REMOTE_DIR"
}

case "$ACTION" in
  release) release ;;
  rollback) rollback ;;
  status) status ;;
  freeze) freeze ;;
  unfreeze) unfreeze ;;
esac