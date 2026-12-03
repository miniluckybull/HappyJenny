# 任务账本

> 唯一任务源。状态：`todo` / `doing` / `review` / `done` / `blocked`。
> `done` 必须附证据；`blocked` 必须写清等谁 / 等什么。每周五清理一次。

## 本周三个押注

1. **改名版已上生产**；GitHub Actions 部署通道已通（prod `20261203-143030` / staging `20261203-143132`）。
2. **内容包 001**：图文已完成（故事线已确认）；等你终审后发布。
3. **首份真实日报**：埋点已上线，攒 14 天基线（每日 WGC）。

## 任务

| ID | 任务 | 类型 | 状态 | 优先级 | 负责人 | 验收 / 证据 |
| --- | --- | --- | --- | --- | --- | --- |
| OPS-001 | 建立 `ops/` 文档与 4 个 SOP | 运维 | done | P0 | 制作人 | 本目录；`sops/` 4 份 |
| OPS-002 | 版本化发布 + 一键回滚 + 冻结 | 运维 | done | P0 | 开发 | 2026-12-03 首次 `20261203-053052`，当前 `20261203-143030`；legacy 回滚点保留；线上 9 入口 200 |
| OPS-003 | GitHub Actions CI（check/build/verify） | 运维 | done | P0 | 开发 | `.github/workflows/ci.yml`；CI 首跑 [47045809169](https://github.com/miniluckybull/HappyJenny/actions/runs/47045809169) 通过（2m7s） |
| OPS-004 | 埋点 MVP（`/api/e` + NDJSON + 日报） | 数据 | done | P0 | 开发 | 线上 `/api/e` 204；pv/click/start 线上落盘；complete 本地 E2E 通过；`c=` 贯穿；rollup 通过 |
| OPS-005 | staging（公网 + SSH 隧道） | 运维 | done | P0 | 开发 | https://staging.happyjenny.ardorbot.com 401/200；证书 + noindex；服务 127.0.0.1:8096；当前 release `20261203-085456`（改名版） |
| OPS-006 | Hub 常开（现有 Mac，D-009） | 运维 | doing | P1 | 你 | 现有 Mac 跑 14 天稳定性观察；`dsh web` + launchd |
| OPS-007 | 发布 / 内容 / 故障 SOP | 运维 | done | P0 | 制作人 | `sops/*.md` |
| OPS-008 | 隐私说明页（与埋点一致） | 合规 | done | P0 | 开发 | `/privacy` 线上 200；verify 断言通过；页脚入口 |
| OPS-009 | 周报自动化（WGC + 异常） | 数据 | todo | P1 | 分析 | 依赖首日数据 |
| OPS-010 | 昨日匿名日报 rollup | 数据 | done | P0 | 开发 | `scripts/metrics-rollup.mjs`；`npm run metrics` / `npm run report`；线上实测通过 |
| OPS-011 | 线上埋点验证（首日数据） | 数据 | done | P0 | 开发 | 2026-12-03：测试事件已清理；端点 204、`u` 日盐哈希、`c=` 正常、XFF 生效 |
| OPS-012 | 14 天基线报告（WGC / 漏斗 / 来源） | 数据 | todo | P0 | 分析 | 2026-12-17 出第一份 |
| RISK-001 | 旧名乔巴已改“星际大冒险”；内部角色未换皮 | 合规 | doing | P0 | 内容 | D-010；对外不使用角色特写/旧名；不做付费投放 |
| RISK-002 | “试卷炸学校”改名“疯狂的小九九” | 合规 | done | P0 | 内容 | D-010；静态包/预览/回归断言已更新 |
| CONTENT-001 | 录屏 / 剪辑管线（Playwright + ffmpeg） | 内容 | todo | P1 | 制作 | 3 条样片；9:16 1080p |
| CONTENT-002 | 前四周 12 条内容 | 内容 | doing | P1 | 内容 | 001 图文完成；其余待做 |
| CONTENT-004 | 001 图文内容包（封面/2 卡/文案/三审） | 内容 | done | P0 | 内容 | `ops/content/001-free-no-ads/`；故事线已确认（女儿 7 岁二年级）；三审已自检 |
| PRODUCT-001 | 显示名改名（星际大冒险 / 疯狂的小九九） | 产品 | done | P0 | 开发 | 首页/标题屏/静态包/预览/回归断言；线上 `20261203-084550`（commit `2ee70aa`） |
| OPS-014 | GitHub Actions 部署通道（不依赖办公网络） | 运维 | done | P0 | 开发 | [prod 47127373343](https://github.com/miniluckybull/HappyJenny/actions/runs/47127373343) / [staging 47127580915](https://github.com/miniluckybull/HappyJenny/actions/runs/47127580915) 均 success；prod `20261203-143030` / staging `20261203-143132` |
| CONTENT-005 | 001 视频号 15s | 内容 | todo | P1 | 制作 | Playwright 录屏 + ffmpeg；`sph-001` |
| CONTENT-003 | 私域种子群（30–50 位家长） | 增长 | todo | P1 | 你 | 群规 + 每周反馈 1 次 |
| GROWTH-001 | 短链 / 二维码归因 | 增长 | todo | P1 | 开发 | `?c=` 已可用；扫码点击可统计 |
| GROWTH-002 | 内容记分卡（24h/72h/7d） | 数据 | todo | P2 | 分析 | 依赖 OPS-004 |
| GROWTH-003 | 日报一把梭（昨日 NDJSON → Markdown） | 数据 | done | P1 | 开发 | `scripts/daily-report.sh`；`npm run report` |

## 完成标准（通用）

- 功能：CI 绿 + `npm run verify` 绿 + 截图（390/1440）+ 线上 URL + 回滚点。
- 内容：视频 / 封面 / 文案 / 标签齐全 + 三审 + 排期 + `c=`。
- 运维：变更前有回滚路径，变更后有冒烟证据。

## 发布记录

| 日期 | release | commit | 内容 |
| --- | --- | --- | --- |
| 2026-12-03 | `20261203-053052` | `7fcc14f` | 首次版本化发布；匿名埋点 + 隐私说明；legacy 回滚点 `legacy-20261203-053052` |
| 2026-12-03 | `20261203-053514` | `1163fe6` | 埋点文件权限加固（目录 0700 / 文件 0600） |
| 2026-12-03 | `20261203-053820` | `c27d562` | 原始事件 180 天保留期清理 |
| 2026-12-03 | `20261203-084550` | `2ee70aa` | 显示名改“星际大冒险 / 疯狂的小九九”；新预览图；内容 001 故事确认 |
| 2026-12-03 | `20261203-143030` | `4612882` | GitHub Actions 生产首跑；同一改名版 |

## 阻塞项

| 事项 | 等谁 | 需要什么 |
| --- | --- | --- |
| 付费投放 | 合规 | 角色未换皮前不做 |