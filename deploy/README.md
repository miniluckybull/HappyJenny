# HappyJenny 部署说明

## 当前线上（双实例）

### 1. 局域网实例（已可玩）

- 服务器: yq@192.168.0.191（Ubuntu 22.04）
- 目录: /home/yq/happyjenny（dist/ + server.mjs）
- 服务: systemd 用户服务 `happyjenny`（Linger=yes，重启自动拉起）
- 地址: **http://192.168.0.191:8095/**
- 访问控制: 仅放行 192.168.0.0/24 与回环（与内网门户策略一致）

### 2. 公网实例（已上线 ✅ 2026-11-26）

- 服务器: inji-server = root@170.106.66.64（Debian 12，腾讯云）
- 目录: /opt/happyjenny（dist/ + server.mjs）
- 服务: systemd 系统服务 `happyjenny`（enabled，重启自动拉起），端口 8095
- 8095 被腾讯云安全组拦截（仅放行 22/80/443），公网流量统一走现有 Caddy 边缘
- Caddy（docker: slimlight-caddy）已追加站点块: `happyjenny.ardorbot.com → reverse_proxy 172.17.0.1:8095`
- 配置备份: /opt/slimlight/Caddyfile.bak-happyjenny-*；既有站点（inji/b/p.ardorbot.com、dsh.rangubot.com）已验证不受影响
- 线上地址: **https://happyjenny.ardorbot.com/**（Let's Encrypt 证书，Caddy 自动续期；服务器为腾讯云硅谷节点，免 ICP 备案）
- DNS: 阿里云 DNS A 记录 happyjenny → 170.106.66.64（已添加）
- 已知体验问题: 中国大陆 → 硅谷带宽实测约 87 KB/s，《星际大冒险》3MB 飞船资源首次加载约 35–60 秒；Service Worker 缓存后二次访问快。局域网实例不受影响。如需提速可考虑港节点服务器或 CDN。
- 自愿赞助页: `/sponsor`（🍦2元棒冰 / 🧋8元奶茶 / ☕18元咖啡，个人收款码），首页游戏列表下方有入口。收款码图片: `public/images/sponsor-wechat.png` / `sponsor-alipay.png`。设计说明见 `docs/plans/2026-11-26-sponsor-page-design.md`。
- 待办（港机迁移）: 采购腾讯云港节点（优选精品BGP）后仅迁移 happyjenny：新机部署 → SMOKE_RESOLVE 预验证 → 阿里云 DNS A 记录切港机 IP（先调低 TTL）。硅谷机器保留其他站点（inji/b/p.ardorbot.com、dsh.rangubot.com），可回滚。

验证：

```bash
dig +short happyjenny.ardorbot.com        # 应返回 170.106.66.64
curl -sI https://happyjenny.ardorbot.com  # 应为 200
./deploy/check-live.sh                    # 全入口 HTTPS 冒烟
```

## 从开发机一键部署

```bash
npm ci   # 首次

# 局域网实例
./deploy/deploy.sh yq 8095

# 公网实例（系统服务 + 关闭 IP 白名单，访问控制交给安全组/Caddy）
MODE=system REMOTE_DIR=/opt/happyjenny CHECK_HOST=127.0.0.1 ALLOW_NET= ./deploy/deploy.sh inji-server 8095
```

脚本流程: 生产构建 → rsync dist 与 server.mjs → 安装/重启 systemd 服务 → curl 验证全部入口。
环境变量: `REMOTE_DIR` / `CHECK_HOST` / `MODE`(user|system) / `ALLOW_NET`(白名单前缀，空串关闭)。
MODE=system 时部署脚本自动在服务器本机（127.0.0.1）执行 curl 验证，因为 8095 不对公网开放；公网可达性由 Caddy 反代保证，用 check-live.sh 验证 HTTPS。

## 服务器组件

- `server.mjs`: 零依赖 Node 静态服务器。SPA 回退、gzip 内存缓存、`/assets/` 长缓存、html/sw/manifest 不缓存、路径穿越防护、IP 白名单（`ALLOW_NET`）。
- `happyjenny.service`: systemd 单元模板（@DIR@/@NODE@/@PORT@/@ALLOW@ 由部署脚本替换）。
- `nginx-happyjenny.conf.example`: nginx 备选方案。
- `check-live.sh`: 线上 HTTPS 全入口冒烟。

## Caddy 管理（公网边缘）

```bash
ssh inji-server
docker exec slimlight-caddy caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
docker exec slimlight-caddy caddy reload  --config /etc/caddy/Caddyfile --adapter caddyfile
# 回滚: cp /opt/slimlight/Caddyfile.bak-happyjenny-<时间戳> /opt/slimlight/Caddyfile 后 reload
```

## 回滚/下线

```bash
# 局域网
ssh yq 'systemctl --user disable --now happyjenny; rm ~/.config/systemd/user/happyjenny.service; systemctl --user daemon-reload'
# 公网
ssh inji-server 'systemctl disable --now happyjenny'
# 并从 Caddyfile 移除 happyjenny 块后 reload；文件保留在 /opt/happyjenny
```
