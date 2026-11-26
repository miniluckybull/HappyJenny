# 妞宝声音小岛

面向英语启蒙的 responsive 音形对应游戏。核心练习是“听整词 → 拆音 → 选择字母 → 反向滑读”，不是单纯字母名记忆或跟读。

## 玩法

- 每组 6 题，约 5 分钟：2 个单音练习 + 4 个 CVC 单词。
- 声音格按音素数量组织；字母选择错误不会扣星，连续错误会触发提示。
- 单词填满后必须完成逐个读音和滑读，才进入成功页。
- 支持暂停、重开、重听、静音、键盘焦点和减少动态效果偏好。
- 家长观察页展示音形练习次数、一次对应成功率、复习优先级和方法说明。

## 两种运行模式

### HappyJenny 静态游戏包

在仓库根目录运行：

```bash
npm ci
npm --prefix apps/sound-island ci
npm run build:sound-island
npm run build
```

`build:sound-island` 使用以下公开构建配置：

- `VITE_BASE_PATH=/games/sound-island/`
- `VITE_CLOUD_SYNC=false`

产物由 `scripts/sync-sound-island.mjs` 复制到 `public/games/sound-island/`。此模式不请求后端，学习记录只保存在当前浏览器；26 个字母音、字体、图片、PWA 和子作用域 Service Worker 都使用游戏子目录路径。

### 独立全栈服务

在本目录运行：

```bash
npm ci
cp .env.example .env
# 填写 APP_ID、APP_SECRET 和 DATABASE_URL，不要提交 .env
npm run db:push
npm run dev
```

生产构建与启动：

```bash
npm run build
npm start
```

独立模式默认启用云端学习记录同步。前端仍先写本机存档，再通过随机学习者标识同步到 MySQL；不使用姓名、账号、录音或照片。更换浏览器或设备不会自动接续身份。

## 检查

```bash
npm run lint
npm run check
npm run test
npm run build:static
```

## 结构

- `src/game/`：词库、组题与掌握度逻辑、音频、页面组件、进度同步。
- `src/config.ts`：子目录资源地址与云同步开关。
- `api/`：学习档案 tRPC API。
- `db/`：Drizzle 学习档案表。
- `contracts/`：前后端共享的学习记录校验与类型。
- `public/`：PWA、字体、字母音和原创美术资产。

## 数据与音频

字母音使用本地 MP3；整词朗读使用浏览器英文语音合成，不支持时安静降级，视觉练习仍可完成。静态版与独立服务端的学习记录能力不同，家长页会按构建模式显示对应说明。

美术与第三方资产来源见 `CREDITS.md`。
