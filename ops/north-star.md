# 北极星与指标口径

## 北极星

**每周完成一局的次数（Weekly Game Completions，WGC）**

- 定义：一周内 `game_complete` 事件总数。
- 一次“完成”= 完成一局 / 一关 / 一轮，由游戏在结束时上报；同一会话完成多次计多次。
- 为什么不是 PV：儿童站 PV 受家长误点、刷新、自动播放污染。
- 为什么不是 UV：跨设备追踪既不可靠，也违反我们“少采集”的原则。

## 漏斗

```
访问 → 点游戏 → 游戏加载 → 完成一局 → 次日/7日回访 → 赞助页 → 扫码
```

| 阶段 | 事件 | 口径 |
| --- | --- | --- |
| 访问 | `pv` | 页面加载成功，按 path 聚合 |
| 点游戏 | `game_click` | 首页点击游戏入口 |
| 加载 | `game_start` | 游戏初始化完成 |
| 完成 | `game_complete` | 完成一局 / 一关 / 一轮 |
| 回访 | `pv` | 次日 / 7 日内再次出现（日盐近似） |
| 赞助页 | `sponsor_view` | 进入 `/sponsor` |
| 扫码 | `sponsor_click` | 点击收款码区域（无法追踪是否支付） |

辅助指标：

- 开始率 = `game_start` / `game_click`
- 完成率 = `game_complete` / `game_start`
- 7 日回访率 = 第 7 天近似设备数 / 首日近似设备数（只看趋势，不当精确值）
- 赞助点击率 = `sponsor_click` / `sponsor_view`

## 事件

| 事件 | 触发 | 附加字段 |
| --- | --- | --- |
| `pv` | 页面加载 | `p` path, `r` referrer host, `c` campaign |
| `game_click` | 首页点游戏 | `g` game |
| `game_start` | 游戏初始化完成 | `g` game |
| `game_complete` | 完成一局 / 一关 | `g` game, `l` level |
| `sponsor_view` | 进入赞助页 | `c` |
| `sponsor_click` | 点击扫码区 | `tier` |
| `share` | 复制链接 / 分享 | `ch` channel |

服务端附加字段：`ts`（UTC 时间）、`u`（日盐哈希，仅用于当天去重，不对报告输出）。

示例：

```json
{"ts":"2026-12-03T12:00:00Z","e":"game_complete","g":"new-life","l":1,"c":"xhs-001","p":"/games/new-life/index.html","u":"a1b2c3d4e5f6"}
```

口径差异：

- 静态游戏页（new-life / exam / planet / sound-island）：`game_start` = 游戏页加载完成。
- SPA 星际冒险：`game_start` = 用户点击开始。
- `game_complete` 当前覆盖 sound-island（结果页）与 space-adventure（胜利）；其余三款暂不报完成，只看加载与点击。

实现：

- 端点 `POST /api/e`；落盘 `/opt/happyjenny/var/metrics/YYYY-MM-DD.ndjson`。
- 日报：`ssh hk-happyjenny 'cat /opt/happyjenny/var/metrics/2026-12-03.ndjson' | npm run metrics -- --date 2026-12-03`。

## 隐私（儿童产品，宁少勿多）

- 无 cookie、无 localStorage 用户 ID、无账号、无广告 SDK。
- IP 只取“日盐 SHA-256 前 12 位”，仅用于当天近似 UV；盐每日 00:00 UTC 轮换，不做跨天关联。
- 不采集姓名、手机号、精确位置、设备广告 ID、通讯录。
- 尊重 DNT；原始事件保留 180 天，之后只留聚合。
- 页面隐私说明必须与实际采集一致；改动采集先改文案。

## 归因

- 每条内容一个 `c=`：`xhs-001`、`sph-001`、`dy-001`、`wx-001`、`qr-001`。
- 没有 `c` 的流量归 `direct`，只看趋势，不硬归因。
- 扫码支付无法追踪；不要对外宣称“内容带来了多少赞助”。

## 报表节奏

| 频率 | 内容 |
| --- | --- |
| 每日 08:30 | 昨日 WGC、访问、完成率、异常、站点健康 |
| 每周一 | 上周 vs 上上周，只报 3 个变化 + 1 个建议 |
| 每月 | 渠道、内容、游戏三条线，成本与结论 |

## 基线

从 2026-12-03 起采集；14 天后（2026-12-17）出第一份基线报告。报告写清：样本天数、总 WGC、完成率、top 3 来源。不要用行业均值拍目标。

## 防作弊

- 指标只认生产埋点，不接受 agent 自报。
- 每周随机抽 1 天，用原始 NDJSON 复核 rollup。
- 尖峰先排查机器人 / 刷新 / 平台推荐，再归因内容。
- 不用“PV 增长”替代“完成局数”汇报。