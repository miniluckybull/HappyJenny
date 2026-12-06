# HappyJenny 自愿赞助页设计（2026-11-26）

## 背景与定位

HappyJenny 主打免费、无广告、无有害信息。商业化采用**纯自愿赞助**（赠与性质，非经营售卖）：
🍦 2元·棒冰 / 🧋 8元·奶茶 / ☕ 18元·咖啡。收款走个人收款码，先上线现有硅谷服务器，港机采购后再迁移。

合规红线（页面文案已落实）：

1. 赞助不与任何功能/内容解锁挂钩，全站永久免费。
2. 档位是虚拟心意，非实物商品；文案用"赞助/请客"，不用"购买/付费/解锁"。
3. 不使用"募捐/公益众筹"话术。
4. 儿童站：声明未成年人勿自行赞助，由家长操作。

## 页面结构

- 路由 `/sponsor`（SPA，server.mjs 无扩展名路径自动回退 index.html），React lazy 分包（JS 3.4KB + CSS 3.6KB）。
- 首页入口：游戏列表下方一行 `.sponsor-entry`（`data-sponsor="treat"`，**不带 `data-game`**，保持冒烟断言"5 个游戏"不变）。
- 页面区块：SUPPLY STATION 标签 + 标题"请作者吃根棒冰" → 三档固定金额卡片（每张内含对应白底收款码）→ 固定金额提示 → 自愿赞助声明（5 条）→ 页脚。
- 标题 `document.title` 进入时设置、离开时还原。

## 视觉

延续站点深空设计语言：ink-950 点阵星空底、电光蓝 #3834ff / 青柠 #c6d32d、Plus Jakarta Sans 展示字、细线分隔。
卡片：悬浮 emoji 徽章（错峰浮动动画）、青柠 ¥ 符号、右下角蓝色辉光、hover 上浮；声明面板用 decimal-leading-zero 编号。
动效遵守全局 `prefers-reduced-motion`。移动端 ≤600px 卡片单列、收款码双列自适应。

## 收款码（2026-12-06 更新）

- `public/images/sponsor-wechat-2.webp`：棒冰，固定 ¥2。
- `public/images/sponsor-wechat-8.webp`：奶茶，固定 ¥8。
- `public/images/sponsor-wechat-18.webp`：咖啡，固定 ¥18。
- `Sponsor.tsx` 的 `TIERS` 统一维护 `price`、`qr` 和档位 ID；每张卡片直接展示自己的二维码，不再共用收款码或要求扫码后手动输入金额。
- 桌面三列，平板每行一档（左金额、右二维码），手机逐档纵排。浏览器回归逐档校验金额、图片路径、替代文本、图片加载和 1440 / 1024 / 768 / 375 布局。

## 验证

- `scripts/verify-platform.mjs`：新增赞助页断言（入口、3 卡片、收款码加载、声明、1440/375 无溢出、返回乐园），静态服务器 SPA 回退加入 `/sponsor`。
- 上线后 `deploy/check-live.sh` + 工作区 `smoke-remote.mjs` 远程冒烟。

## 部署与迁移

- 现在：`MODE=system REMOTE_DIR=/opt/happyjenny CHECK_HOST=127.0.0.1 ALLOW_NET= ./deploy/deploy.sh inji-server 8095`（硅谷，Caddy 反代不变）。
- 待办：港机（优选精品BGP）采购后仅迁移 happyjenny——新机部署 → `SMOKE_RESOLVE` 预验证 → 阿里云 DNS A 记录切港机 IP（先调低 TTL）；硅谷保留其他站点，可回滚。
