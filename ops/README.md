# HappyJenny 运营工作区

这里是 agent 与人的共同事实源。每个 agent 开工前按顺序读：`north-star.md` → `brand.md` → `audience.md` → `backlog.md` → 对应 SOP。

## 文件

| 文件 | 用途 | 更新人 |
| --- | --- | --- |
| `north-star.md` | 北极星、漏斗、事件口径、隐私 | 分析 |
| `brand.md` | 语气、视觉、禁用词、IP 红线 | 制作人 + 你 |
| `audience.md` | 家长画像、场景、阻力、关键词 | 调研 |
| `backlog.md` | 唯一任务账本 | 制作人 |
| `decisions.md` | 决策记录（为什么做/不做） | 制作人 |
| `sops/release.md` | 发布与回滚 | 开发 |
| `sops/content.md` | 内容生产与三审 | 内容 |
| `sops/incident.md` | 故障响应 | 全体 |
| `sops/research.md` | 每周调研 | 调研 |
| `content/` | 内容包与素材 | 制作 |

## 规则

- **`backlog.md` 是唯一任务源**；IM、口头、临时消息都不算任务，必须落卡。
- **没有证据 = 没完成**；证据放任务卡或 `content/<id>/`。
- **决策只追加**；改变旧决策时新增一条，写清替代关系。
- **一个任务一个 session**；超过 2 小时强制重开。
- **builder 不验收自己的产出**；verifier 另开 session。

## 人的三个节点

| 时间 | 时长 | 动作 |
| --- | --- | --- |
| 周一 09:30 | 30 min | 看调研 + 数据，选 1–3 个押注 |
| 周三 15:00 | 30 min | 内容终审（事实 / 合规 / 品牌） |
| 周五 16:30 | 30 min | 复盘：指标、事故、成本、下周计划 |

## 当前阶段

Phase 0：版本化发布已上线（`--status`）；匿名埋点与 `/privacy` 已上线；CI 首跑通过；staging 公网可访问（Basic Auth）+ SSH 隧道；内容 001 图文完成；显示名已上线（`20261203-084550`）；staging 已同步（`20261203-085456`）；GitHub Actions 部署通道配置中（D-011）；Hub 用现有 Mac（D-009）。