# HappyJenny 妞宝的游戏乐园

面向儿童与家庭的浏览器游戏平台。以晴空、纸张和绘本插画为视觉语言，汇集五款游戏，支持电脑、手机和平板，无需单独下载安装。

## 游戏入口

| 游戏 | 平台入口 | 主要内容 |
| --- | --- | --- |
| 你的新生活 | `/games/new-life/index.html` | 95 种造型选择、自定义昵称、3D 换装与三段平台跳跃关卡 |
| 星际大冒险 | `/space-adventure` | 太阳系航行、八大行星探索、24 张知识卡与 8 座幻想营地 |
| 疯狂的小九九 | `/game/` | 幻想校园场景、乘法练习与安全的卡通魔法反馈 |
| 妞宝声音小岛 | `/games/sound-island/index.html` | 单音与 CVC 单词练习、拆音、字母对应和滑读 |
| 乘法小星球 | `/planet-game/` | 口诀点读、分级闯关、一分钟快算与错题复习 |

《你的新生活》和《星际大冒险》均支持平板触控。星际冒险支持多指方向按钮、按住滑出仍持续输入、松手停止、页面失焦清理，以及触控设备新存档默认流畅画质。

首页会展示每款游戏的完整玩法介绍、三项特色、推荐年龄、体验时长和操作方式。每款游戏都可展开“评价 / 提建议”，匿名提交 1–5 星、最多三个改进方向和 500 字以内的建议；反馈不公开展示，由服务端按游戏汇总到日报。自愿赞助入口位于吸顶头部，游戏数量增加后仍保持可见。

## 项目结构

- `src/pages/Home.tsx`：五款游戏的完整介绍、游戏入口与吸顶赞助入口。
- `src/components/GameFeedback.tsx`：逐游戏展开的评分与改进建议表单。
- `src/lib/feedback.ts`：评价提交、本机评分回执与错误处理。
- `src/pages/SpaceAdventure.tsx`：星际冒险页面，独立懒加载。
- `src/game/`：星际冒险及共享游戏模块。
- `src/index.css`、`src/space-adventure.css`：平台与星际冒险样式。
- `apps/sound-island/`：《妞宝声音小岛》完整 React / TypeScript 源项目。
- `scripts/sync-sound-island.mjs`：校验并同步声音小岛静态生产包。

其余游戏以已验证的生产静态包接入：

- `public/games/new-life/`：《你的新生活》生产包。
- `public/games/sound-island/`：《妞宝声音小岛》平台静态版。
- `public/game/`：《疯狂的小九九》独立入口。
- `public/planet-game/`：《乘法小星球》独立入口与图片。
- `public/legacy/`：早期游戏共用的静态脚本、样式和资源。

**维护注意：**`public/` 中的压缩脚本不是原始页面源码。修改《你的新生活》《疯狂的小九九》或《乘法小星球》的核心玩法时，应恢复对应源项目并重新构建，再整体替换静态包。声音小岛可直接在 `apps/sound-island/` 中维护。

## 本地运行

需要 Node.js 20 或兼容版本。

```bash
npm ci
npm run dev
```

类型检查、生产构建与本地预览：

```bash
npm run check
npm run build
npm run preview
```

重新构建声音小岛并构建完整平台：

```bash
npm --prefix apps/sound-island ci
npm run check:sound-island
npm run build:all
```

声音小岛的平台构建使用 `VITE_BASE_PATH=/games/sound-island/` 和 `VITE_CLOUD_SYNC=false`，不会请求云端学习记录 API。原项目中的 Hono、tRPC、Drizzle 与 MySQL 代码保留用于独立全栈部署；平台静态版只保存本机记录，不需要数据库或本地环境密钥。

平台按域名根目录部署。`/space-adventure` 是 React 内部路由，静态托管服务需要提供 SPA 回退；其他游戏通过各自的 `index.html` 独立启动。

## 浏览器回归

先完成生产构建，再运行（macOS/Windows 首次需 `npx playwright install chromium`）：

```bash
npm run verify
```

可通过 `CHROMIUM_PATH` 指定本机 Chromium：

```bash
CHROMIUM_PATH=/usr/bin/chromium npm run verify
```

回归先启动真实 `deploy/server.mjs`，验证评价参数校验、中文落盘、同源限制、评分汇总和日报哈希脱敏；随后覆盖五个首页入口的真实点击、评价提交与本机回执、游戏启动、平台返回、375 / 768 / 1024 / 1440 宽度布局、声音小岛完整六题流程与本机存档、26 个字母音频、离线刷新，以及平板多指触控和松手停止。测试截图写入已被 Git 忽略的 `verification-shots/`。

## PWA 与存档

- 平台与声音小岛各有独立作用域的 manifest 和 Service Worker；激活时只清理自己的旧缓存。
- 各游戏的装扮、闯关、学习和设置记录使用浏览器 `localStorage`，只保存在当前浏览器，不跨设备同步。
- 清除浏览器数据会删除本机记录。平台没有账号、充值或真实个人信息收集流程。

## 星际冒险操作

- 太空：`W` 加速，`S` 刹车，`A` / `D` 转向，`E` 着陆；也可点击星球自动导航。
- 地表与洞穴：`WASD` 移动，`Q` 扫描，`E` 互动，`L` 返回太空，`Esc` 暂停。
- 手机和平板：使用屏幕方向、扫描和互动按钮，拖动画面调整视角。

行星大小与距离经过游戏化压缩，洞穴营地包含明确标注的冒险想象；本项目为非官方同人科普游戏。

## 技术与资源

- React、TypeScript、Vite、React Router、Three.js。
- 飞船资源及加载代码位于 `public/assets/shuttle/`，使用时请保持目录完整。
- 随附 Three.js MIT 许可文本：`public/assets/shuttle/THREE-LICENSE.txt`。
- 首页展示字使用本地 Andika Bold；字体与 SIL OFL 许可位于 `public/fonts/`，不请求第三方字体服务。
- 仓库不提交 `node_modules`、`dist`、测试截图或本地环境文件。未经授权，不将本仓库内容视为官方授权 IP 或默认开源许可。
