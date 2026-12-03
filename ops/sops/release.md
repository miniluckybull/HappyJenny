# 发布与回滚 SOP

## 适用

任何改动的上线：文案、样式、游戏包、服务器脚本。

## 前置条件

- [ ] CI 绿（`npm run check` + `npm run build` + `npm run verify`）
- [ ] 本地 / staging 冒烟通过
- [ ] 知道这次改动的回滚点（`--status` 能看到上一版）
- [ ] `DEPLOY_FREEZE` 不存在
- [ ] 高风险改动（支付、账号、数据、Caddy、DNS）已由人确认

## 发布

```bash
# 1. 本地演练（可选，但推荐）
SIMULATE=1 REMOTE_DIR=/tmp/hj-deploy SKIP_BUILD=1 ./deploy/deploy.sh --release

# 2. 看当前版本
./deploy/deploy.sh hk-happyjenny 8095 --status

# 3. 正式发布
MODE=system REMOTE_DIR=/opt/happyjenny CHECK_HOST=127.0.0.1 ALLOW_NET= \
  ./deploy/deploy.sh hk-happyjenny 8095
```

脚本会自动：构建 → 上传 `releases/<id>` → 切 `current` → 写 systemd 单元 → 重启 → 8 入口冒烟 → 失败自动回滚 → 清理旧版本。

## 发布后 5 分钟

- [ ] `https://happyjenny.ardorbot.com/` 打开正常
- [ ] 五个游戏入口都能进
- [ ] 赞助页正常
- [ ] `--status` 的 `current` 指向新版本
- [ ] 无 5xx / 静态资源 404 尖峰
- [ ] 关键指标无异常下跌（有埋点后）

## 回滚

```bash
./deploy/deploy.sh hk-happyjenny 8095 --rollback
```

- 回滚后必须再冒烟；失败则升级为事故（见 `incident.md`）。
- 回滚不是失败，犹豫才是。

## 冻结

```bash
./deploy/deploy.sh hk-happyjenny 8095 --freeze
./deploy/deploy.sh hk-happyjenny 8095 --unfreeze
```

冻结只拦 `--release`；事故处理期间默认冻结。

## 高风险改动（必须人确认）

- Caddy / DNS / 证书 / 防火墙
- 支付、收款码、赞助文案
- 隐私采集口径
- 删除数据、仓库、release
- 批量替换游戏包

## 证据

发布记录写入任务卡：版本 ID、commit、冒烟结果、观察 5 分钟结论、回滚点。`RELEASE` 文件里有 id / commit / dirty / built_at。

## 常见失败

| 现象 | 先做什么 |
| --- | --- |
| 某入口 404 | 看 `dist` 是否漏文件；回滚 |
| 502 / 服务没起 | `systemctl status happyjenny`；看 node 路径；回滚 |
| 白屏但 200 | 看浏览器 console；检查资源 hash；回滚 |
| 证书错误 | 不要动 DNS；先确认 Caddy 日志 |
| 发布卡住 | `--freeze`，人工查；不要重复发布 |