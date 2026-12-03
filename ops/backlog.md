# 任务账本

> 唯一任务源。状态：`todo` / `doing` / `review` / `done` / `blocked`。
> `done` 必须附证据；`blocked` 必须写清等谁 / 等什么。每周五清理一次。

## 本周三个押注

1. **首份真实日报**：埋点已上线，先攒 14 天基线（每日 WGC）。
2. **内容包 001**：可以开始脚本与录屏，发布仍由人点。
3. **staging**：仍未做，内容量上来前补。

## 任务

| ID | 任务 | 类型 | 状态 | 优先级 | 负责人 | 验收 / 证据 |
| --- | --- | --- | --- | --- | --- | --- |
| OPS-001 | 建立 `ops/` 文档与 4 个 SOP | 运维 | done | P0 | 制作人 | 本目录；`sops/` 4 份 |
| OPS-002 | 版本化发布 + 一键回滚 + 冻结 | 运维 | done | P0 | 开发 | 2026-12-03 首次发布 `20261203-053052`；legacy 回滚点保留；线上 8 入口 200 |
| OPS-003 | GitHub Actions CI（check/build/verify） | 运维 | done | P0 | 开发 | `.github/workflows/ci.yml`；本地 `npm run verify` 通过；待推送后看首跑 |
| OPS-004 | 埋点 MVP（`/api/e` + NDJSON + 日报） | 数据 | done | P0 | 开发 | 线上 `/api/e` 204；pv/click/start/complete 已落盘；`c=` 贯穿；rollup 通过 |
| OPS-005 | staging 环境 + Basic Auth | 运维 | todo | P0 | 开发 | 需批准改 DNS / Caddy |
| OPS-006 | Hub 常开（现有 Mac，D-009） | 运维 | doing | P1 | 你 | 现有 Mac 跑 14 天稳定性观察；`dsh web` + launchd |
| OPS-007 | 发布 / 内容 / 故障 SOP | 运维 | done | P0 | 制作人 | `sops/*.md` |
| OPS-008 | 隐私说明页（与埋点一致） | 合规 | done | P0 | 开发 | `/privacy` 线上 200；verify 断言通过；页脚入口 |
| OPS-009 | 周报自动化（WGC + 异常） | 数据 | todo | P1 | 分析 | 依赖首日数据 |
| OPS-010 | 昨日匿名日报 rollup | 数据 | done | P0 | 开发 | `scripts/metrics-rollup.mjs`；`npm run metrics`；线上实测通过 |
| OPS-011 | 线上埋点验证（首日数据） | 数据 | done | P0 | 开发 | 2026-12-03：6 条测试事件（已清理）；端点 204、`u` 日盐哈希、`c=` 正常 |
| OPS-012 | 14 天基线报告（WGC / 漏斗 / 来源） | 数据 | todo | P0 | 分析 | 2026-12-17 出第一份 |
| RISK-001 | 乔巴 IP：对外用“太空探险”，暂不改名 | 合规 | doing | P0 | 内容 | D-008；每条内容三审；不做付费投放 |
| RISK-002 | “试卷炸学校”对外别名 | 合规 | doing | P0 | 内容 | 平台文案统一用别名 |
| CONTENT-001 | 录屏 / 剪辑管线（Playwright + ffmpeg） | 内容 | todo | P1 | 制作 | 3 条样片；9:16 1080p |
| CONTENT-002 | 前四周 12 条内容 | 内容 | todo | P1 | 内容 | 每条一个 `c=`；三审记录 |
| CONTENT-003 | 私域种子群（30–50 位家长） | 增长 | todo | P1 | 你 | 群规 + 每周反馈 1 次 |
| GROWTH-001 | 短链 / 二维码归因 | 增长 | todo | P1 | 开发 | `?c=` 已可用；扫码点击可统计 |
| GROWTH-002 | 内容记分卡（24h/72h/7d） | 数据 | todo | P2 | 分析 | 依赖 OPS-004 |

## 完成标准（通用）

- 功能：CI 绿 + `npm run verify` 绿 + 截图（390/1440）+ 线上 URL + 回滚点。
- 内容：视频 / 封面 / 文案 / 标签齐全 + 三审 + 排期 + `c=`。
- 运维：变更前有回滚路径，变更后有冒烟证据。

## 发布记录

| 日期 | release | commit | 内容 |
| --- | --- | --- | --- |
| 2026-12-03 | `20261203-053052` | `7fcc14f` | 首次版本化发布；匿名埋点 + 隐私说明；legacy 回滚点 `legacy-20261203-053052` |

## 阻塞项

| 事项 | 等谁 | 需要什么 |
| --- | --- | --- |
| staging | 你 | 同意新增子域名 / Caddy 配置 |
| 付费投放 | 合规 | 乔巴 IP 方案确定前不做 |