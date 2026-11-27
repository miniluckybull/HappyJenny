# HappyJenny 部署说明

## 当前线上（双实例）

### 1. 局域网实例（已可玩）

- 服务器: yq@192.168.0.191（Ubuntu 22.04）
- 目录: /home/yq/happyjenny（dist/ + server.mjs）
- 服务: systemd 用户服务 `happyjenny`（Linger=yes，重启自动拉起）
- 地址: **http://192.168.0.191:8095/**
- 访问控制: 仅放行 192.168.0.0/24 与回环（与内网门户策略一致）

### 2. 公网实例（阿里云港节点 ✅ 2026-11-27 迁移上线）

- 服务器: hk-happyjenny = root@47.243.239.7（阿里云轻量应用服务器，中国香港，Ubuntu 24.04，2C8G/200Mbps 峰值，到期 2028-11-27）
- 目录: /opt/happyjenny（dist/ + server.mjs），Node v18.19.1（apt）
- 服务: systemd 系统服务 `happyjenny`（enabled），端口 8095（仅本机，防火墙只放行 22/80/443）
- 边缘: apt Caddy 2.6.2，**分站配置**：主 `/etc/caddy/Caddyfile` 仅 `import /etc/caddy/sites/*.caddy`；happyjenny 站点在 `sites/happyjenny.caddy`，dsh.rangubot.com 在 `sites/dsh.caddy`（另一会话迁移）。各站点只改自己的文件，禁止覆盖主文件或他人文件；服务器留有 `/etc/caddy/README-MERGE.txt` 说明
- 证书: Caddy 自动续期（Let's Encrypt，2026-11-27 已切换；迁移时曾从硅谷桥接证书实现零停机预验证，桥接文件留存 `/etc/caddy/certs/happyjenny.*` 备用）
- 网络调优: BBR + fq（`/etc/sysctl.d/99-bbr.conf`）。港机默认国际路由白天丢包约 20%，CUBIC 下单连接仅 74KB/s，BBR 后 913KB/s（3MB 资源 3.4s），4 并发合计约 5.6MB/s
- 线上地址: **https://happyjenny.ardorbot.com/**（免 ICP 备案）
- DNS: 阿里云 DNS A 记录 happyjenny → 47.243.239.7（TTL 600，2026-11-27 切换）
- 回滚: 硅谷 inji-server 的 happyjenny 服务与 Caddy 块仍保留；回滚 = DNS A 记录改回 170.106.66.64（注意硅谷证书桥接后不再自动续期，回滚窗口受证书有效期约束）
- 自愿赞助页: `/sponsor`（🍦2元棒冰 / 🧋8元奶茶 / ☕18元咖啡，微信个人收款码），首页游戏列表下方有入口。收款码图片: `public/images/sponsor-wechat.png`。设计说明见 `docs/plans/2026-11-26-sponsor-page-design.md`。
- 历史: 2026-11-26 首发于腾讯云硅谷（170.106.66.64），大陆晚高峰实测约 87KB/s、3MB 资源加载 35–60s，故迁港。

验证：

```bash
dig +short happyjenny.ardorbot.com        # 应返回 47.243.239.7
curl -sI https://happyjenny.ardorbot.com  # 应为 200
./deploy/check-live.sh                    # 全入口 HTTPS 冒烟
```

## 从开发机一键部署

```bash
npm ci   # 首次

# 局域网实例
./deploy/deploy.sh yq 8095

# 公网实例（系统服务 + 关闭 IP 白名单，访问控制交给防火墙/Caddy）
MODE=system REMOTE_DIR=/opt/happyjenny CHECK_HOST=127.0.0.1 ALLOW_NET= ./deploy/deploy.sh hk-happyjenny 8095
```

脚本流程: 生产构建 → rsync dist 与 server.mjs → 安装/重启 systemd 服务 → curl 验证全部入口。
环境变量: `REMOTE_DIR` / `CHECK_HOST` / `MODE`(user|system) / `ALLOW_NET`(白名单前缀，空串关闭)。
MODE=system 时部署脚本自动在服务器本机（127.0.0.1）执行 curl 验证，因为 8095 不对公网开放；公网可达性由 Caddy 反代保证，用 check-live.sh 验证 HTTPS。

## 服务器组件

- `server.mjs`: 零依赖 Node 静态服务器。SPA 回退、gzip 内存缓存、`/assets/` 长缓存、html/sw/manifest 不缓存、路径穿越防护、IP 白名单（`ALLOW_NET`）。
- `happyjenny.service`: systemd 单元模板（@DIR@/@NODE@/@PORT@/@ALLOW@ 由部署脚本替换）。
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

## 回滚/下线

```bash
# 局域网
ssh yq 'systemctl --user disable --now happyjenny; rm ~/.config/systemd/user/happyjenny.service; systemctl --user daemon-reload'
# 公网回滚到硅谷（DNS A 记录改回 170.106.66.64 即可，硅谷服务仍在）
# 公网下线
ssh hk-happyjenny 'systemctl disable --now happyjenny'
# 并从 Caddyfile 移除 happyjenny 块后 reload（保留 dsh 块）；文件保留在 /opt/happyjenny
```
