# HappyJenny 部署说明

## 当前线上（双实例）

### 1. 局域网实例（已可玩）

- 服务器: yq@192.168.0.191（Ubuntu 22.04）
- 目录: /home/yq/happyjenny
- 服务: systemd 用户服务 `happyjenny`（Linger=yes，重启自动拉起）
- 地址: **http://192.168.0.191:8095/**
- 访问控制: 仅放行 192.168.0.0/24 与回环（与内网门户策略一致）

### 2. 公网实例（阿里云港节点 ✅ 2026-11-27 迁移上线）

- 服务器: hk-happyjenny = root@47.243.239.7（阿里云轻量应用服务器，中国香港，Ubuntu 24.04，2C8G/200Mbps 峰值，到期 2028-11-27）
- 目录: /opt/happyjenny，Node v18.19.1（apt）
- 服务: systemd 系统服务 `happyjenny`（enabled），端口 8095（仅本机，防火墙只放行 22/80/443）
- 边缘: apt Caddy 2.6.2，**分站配置**：主 `/etc/caddy/Caddyfile` 仅 `import /etc/caddy/sites/*.caddy`；happyjenny 站点在 `sites/happyjenny.caddy`，dsh.rangubot.com 在 `sites/dsh.caddy`（另一会话迁移）。各站点只改自己的文件，禁止覆盖主文件或他人文件；服务器留有 `/etc/caddy/README-MERGE.txt` 说明
- 证书: Caddy 自动续期（Let's Encrypt，2026-11-27 已切换；迁移时曾从硅谷桥接证书实现零停机预验证，桥接文件留存 `/etc/caddy/certs/happyjenny.*` 备用）
- 网络调优: BBR + fq（`/etc/sysctl.d/99-bbr.conf`）。港机默认国际路由白天丢包约 20%，CUBIC 下单连接仅 74KB/s，BBR 后 913KB/s（3MB 资源 3.4s），4 并发合计约 5.6MB/s
- 线上地址: **https://happyjenny.ardorbot.com/**（免 ICP 备案）
- DNS: 阿里云 DNS A 记录 happyjenny → 47.243.239.7（TTL 600，2026-11-27 切换）
- 回滚: 硅谷 inji-server 的 happyjenny 服务与 Caddy 块仍保留；回滚 = DNS A 记录改回 170.106.66.64（注意硅谷证书桥接后不再自动续期，回滚窗口受证书有效期约束）
- 当前 release 以 `--status` 为准；2026-12-05 游戏介绍与评价版 `20261205-115418`（commit `095f904`），改名版 `20261203-084550`（commit `2ee70aa`）及更早回滚点按保留策略维护
- 自愿赞助页: `/sponsor`（🍦2元棒冰 / 🧋8元奶茶 / ☕18元咖啡），首页吸顶头部持续显示入口。每档卡片直接展示对应固定金额微信码：`public/images/sponsor-wechat-{2,8,18}.webp`，扫码自动带出金额，无需手输。设计说明见 `docs/plans/2026-11-26-sponsor-page-design.md`。
- 历史: 2026-11-26 首发于腾讯云硅谷（170.106.66.64），大陆晚高峰实测约 87KB/s、3MB 资源加载 35–60s，故迁港。

验证：

```bash
dig +short happyjenny.ardorbot.com        # 应返回 47.243.239.7
curl -sI https://happyjenny.ardorbot.com  # 应为 200
./deploy/check-live.sh                    # 全入口 HTTPS 冒烟
```

## 版本化发布（2026-12 起）

远程布局：

```
/opt/happyjenny/
  releases/20261203-141200/
    dist/
    server.mjs
    RELEASE              # id / commit / dirty / built_at
  releases/20261202-093000/
  current -> releases/20261203-141200
  DEPLOY_FREEZE          # 可选；存在时拒绝发布
```

systemd 的 `WorkingDirectory` 与 `ExecStart` 指向 `<REMOTE_DIR>/current`。一次发布 = 上传新 release → 切 `current` 软链 → 重启 → 8 个入口冒烟；任何入口非 200 自动切回上一版。默认保留最近 5 个版本（`KEEP_RELEASES`）。

### 发布

```bash
# 公网（系统服务 + 关闭 IP 白名单，访问控制交给防火墙/Caddy）
MODE=system REMOTE_DIR=/opt/happyjenny CHECK_HOST=127.0.0.1 ALLOW_NET= \
  ./deploy/deploy.sh hk-happyjenny 8095

# 局域网（用户服务）
./deploy/deploy.sh yq 8095
```

首次在旧布局上运行时，脚本会把现有 `dist/` 与 `server.mjs` 复制成 `releases/legacy-<id>` 作为回滚点，再发布新版本；根目录旧文件不删除，确认稳定后可手工清理。

### 回滚、状态、冻结

```bash
./deploy/deploy.sh hk-happyjenny 8095 --rollback   # 切到上一个版本并冒烟
./deploy/deploy.sh hk-happyjenny 8095 --status     # 当前版本 + 历史版本
./deploy/deploy.sh hk-happyjenny 8095 --freeze     # 禁止发布（建 DEPLOY_FREEZE）
./deploy/deploy.sh hk-happyjenny 8095 --unfreeze   # 解冻
```

冻结只拦截 `--release`，不影响 `--rollback` 和手工运维。

### 环境变量

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `REMOTE_DIR` | `/home/yq/happyjenny` | 远程根目录 |
| `CHECK_HOST` | `192.168.0.191` | 非 system 模式的验证主机 |
| `MODE` | `user` | `user` 用户服务 / `system` 系统服务 |
| `ALLOW_NET` | 内网白名单 | 公网部署设为空串关闭 |
| `KEEP_RELEASES` | `5` | 保留版本数 |
| `RELEASE_ID` | UTC 时间戳 | 自定义版本号 |
| `SKIP_BUILD` | `0` | `1` 跳过 `npm run build` |
| `SERVICE_NAME` | `happyjenny` | systemd 服务名（staging 用 `happyjenny-staging`） |
| `BIND_HOST` | `0.0.0.0` | 监听地址（staging 用 `127.0.0.1`） |
| `PUBLIC_URL` | 正式站 | 成功提示里打印的地址 |

### 本地演练（不碰线上）

```bash
SIMULATE=1 REMOTE_DIR=/tmp/hj-deploy SKIP_BUILD=1 ./deploy/deploy.sh --release
SIMULATE=1 REMOTE_DIR=/tmp/hj-deploy ./deploy/deploy.sh --status
SIMULATE=1 REMOTE_DIR=/tmp/hj-deploy ./deploy/deploy.sh --rollback
```

模拟模式不需要 ssh，会在本地起一个 server 对 8 个入口做真实冒烟，并写入 `unit.preview` 供检查；systemd 操作自动跳过。发布前建议先跑一遍。

### GitHub Actions 部署（不依赖当前网络）

工作流：`.github/workflows/deploy.yml`，仅 `workflow_dispatch` 手动触发。

```bash
gh workflow run deploy.yml -R miniluckybull/HappyJenny -f environment=production
gh run watch -R miniluckybull/HappyJenny
```

- Secrets：`DEPLOY_SSH_KEY`（专用 ed25519 私钥）、`DEPLOY_KNOWN_HOSTS`。
- 一次性把公钥加入服务器 `/root/.ssh/authorized_keys`；撤销 = 删公钥 + 删 secret。
- runner 从 GitHub 出网，办公网络封 22 也能部署。
- 生产 / staging 都走 `deploy.sh`，冒烟失败自动回滚。
- 首跑已通过：[prod 47127373343](https://github.com/miniluckybull/HappyJenny/actions/runs/47127373343) / [staging 47127580915](https://github.com/miniluckybull/HappyJenny/actions/runs/47127580915)。
- 这是 root 级 deploy key，泄露时立即删公钥并轮换 secret。

### Staging（公网 + SSH 隧道）

公网地址（Basic Auth + `noindex`）：

**https://staging.happyjenny.ardorbot.com/**

- 用户名 `happyjenny`；密码见 `ops/private/staging-access.md`（已 gitignore，不要提交）。
- 服务 `happyjenny-staging`，目录 `/opt/happyjenny-staging`，绑定 `127.0.0.1:8096`；Caddy 反代 + Basic Auth。
- 当前 release `20261203-085456`（改名版）；首次 `20261203-060259`；`./deploy/staging.sh --status` 查看当前。

发布 / 回滚：

```bash
./deploy/staging.sh
./deploy/staging.sh --status
./deploy/staging.sh --rollback
```

本机预览（绕过 Basic Auth）：

```bash
ssh -N -L 8096:127.0.0.1:8096 hk-happyjenny
# 浏览器打开 http://127.0.0.1:8096/
```

Caddy 模板见 `deploy/caddy-staging.example`；实际配置在服务器 `/etc/caddy/sites/happyjenny-staging.caddy`。修改后：

```bash
ssh hk-happyjenny 'caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile && systemctl reload caddy'
```

### 脚本流程

1. 检查 `DEPLOY_FREEZE`
2. `npm run build`（可 `SKIP_BUILD=1` 跳过）
3. 初始化 `releases/`，必要时迁移旧布局
4. rsync `dist/` + `server.mjs` 到 `releases/<id>/`，写 `RELEASE` 元数据
5. 切 `current` 软链，写入 systemd 单元（指向 `current`），重启
6. 对 `/`、`/space-adventure`、`/games/new-life/index.html`、`/games/sound-island/index.html`、`/game/`、`/planet-game/`、`/manifest.webmanifest`、`/sw.js` 冒烟
7. 失败：切回上一版 → 重启 → 再次冒烟 → 非零退出
8. 成功：清理超出 `KEEP_RELEASES` 的旧版本

## 匿名埋点

- 端点：`POST /api/e`（同源、无 cookie、无用户 ID、尊重 DNT）。
- 数据：`/opt/happyjenny/var/metrics/YYYY-MM-DD.ndjson`（UTC 日期；`u` 为日盐哈希，不存原始 IP）。
- 游戏评价：`game_feedback` 事件包含游戏 ID、1–5 星 `rating`、最多三项 `topics` 与最多 500 字的 `message`。评价由玩家主动提交，不公开展示；同源校验、4KB 请求上限和限流同样适用。
- 日报会按游戏汇总评价数、平均评分与高频改进方向，并列出最多 20 条最新建议；Markdown / JSON 输出都不会包含 `u` 访客哈希。
- 日报：

```bash
ssh hk-happyjenny 'cat /opt/happyjenny/var/metrics/2026-12-03.ndjson' \
  | node scripts/metrics-rollup.mjs --date 2026-12-03
```

- 本地测试：

```bash
METRICS_DIR=/tmp/hj-metrics PORT=18096 HOST=127.0.0.1 STATIC_ROOT=dist \
  node deploy/server.mjs
```

- 隐私说明页：`/privacy`。
- 完成事件覆盖：声音小岛、星际冒险；其余三款暂以 `game_start` 为口径。
- `var/` 已在 `.gitignore`，不要提交；原始事件保留 180 天，服务启动时及运行期间每 24 小时自动清理。内部日报可保留评分汇总与必要的建议摘录，应按运营资料保护，不公开展示。

## 服务器组件

- `server.mjs`: 零依赖 Node 静态服务器。SPA 回退、gzip 内存缓存、`/assets/` 长缓存、html/sw/manifest 不缓存、路径穿越防护、IP 白名单（`ALLOW_NET`）。
- `happyjenny.service`: systemd 单元模板（`@DIR@`/`@NODE@`/`@PORT@`/`@ALLOW@` 由部署脚本替换）。
- `nginx-happyjenny.conf.example`: nginx 备选方案。
- `check-live.sh`: 线上 HTTPS 全入口冒烟。

## Caddy 管理（公网边缘，港机）

```bash
ssh hk-happyjenny
# 只改本站点文件: /etc/caddy/sites/happyjenny.caddy（dsh 在 sites/dsh.caddy，互不覆盖）
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
systemctl reload caddy
# 主 Caddyfile 只有 import 行；约定见 /etc/caddy/README-MERGE.txt
```

## 回滚 / 下线

- **单次发布回滚**：`./deploy/deploy.sh hk-happyjenny 8095 --rollback`（仍不行就查 `--status`，手工切 `current`）。
- **区域回滚（港 → 硅谷）**：DNS A 记录改回 `170.106.66.64`；硅谷服务仍在，但证书桥接后不再自动续期。
- **下线**：

```bash
ssh hk-happyjenny 'systemctl disable --now happyjenny'
# 并从 Caddy 移除 happyjenny 站点文件后 reload（保留 dsh）；文件保留在 /opt/happyjenny
```