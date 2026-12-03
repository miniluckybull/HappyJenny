#!/usr/bin/env node
/*
 * HappyJenny 匿名事件日报。
 * 用法:
 *   ssh hk-happyjenny 'cat /opt/happyjenny/var/metrics/2026-12-03.ndjson' \
 *     | node scripts/metrics-rollup.mjs --date 2026-12-03
 *   node scripts/metrics-rollup.mjs --file var/metrics/2026-12-03.ndjson --json
 */
import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const arg = (name, fallback = "") => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const date = arg("date", new Date().toISOString().slice(0, 10));
const file = arg("file");
const asJson = args.includes("--json");

let raw = "";
try {
  raw = file ? readFileSync(file, "utf8") : readFileSync(0, "utf8");
} catch (error) {
  console.error(`读取失败: ${error.message}`);
  process.exit(1);
}

const events = raw.split(/\r?\n/).filter(Boolean).flatMap((line) => {
  try {
    const event = JSON.parse(line);
    if (event.ts && !event.ts.startsWith(date)) return [];
    return [event];
  } catch {
    return [];
  }
});

const total = (name) => events.filter((event) => event.e === name).length;
const pct = (part, whole) => whole > 0 ? `${(part / whole * 100).toFixed(1)}%` : "—";
const bump = (map, key, field) => {
  if (!key) return;
  const row = map.get(key) ?? { pv: 0, click: 0, start: 0, complete: 0 };
  row[field] += 1;
  map.set(key, row);
};

const games = new Map();
const sources = new Map();
const paths = new Map();
const referrers = new Map();
const hours = new Map();
const visitors = new Set();

for (const event of events) {
  if (event.u) visitors.add(event.u);
  const field = event.e === "game_click" ? "click"
    : event.e === "game_start" ? "start"
      : event.e === "game_complete" ? "complete"
        : "pv";
  if (event.g) bump(games, event.g, field);
  if (event.e === "pv") {
    bump(paths, event.p || "/", "pv");
    bump(sources, event.c || "direct", "pv");
    if (event.r) bump(referrers, event.r, "pv");
  } else {
    bump(sources, event.c || "direct", field);
  }
  if (event.ts) bump(hours, event.ts.slice(11, 13), "pv");
}

const summary = {
  date,
  visitors: visitors.size,
  totals: {
    pv: total("pv"),
    game_click: total("game_click"),
    game_start: total("game_start"),
    game_complete: total("game_complete"),
    sponsor_view: total("sponsor_view"),
    sponsor_click: total("sponsor_click"),
    share: total("share"),
  },
  games: Object.fromEntries([...games].sort((a, b) => b[1].complete - a[1].complete || b[1].start - a[1].start)),
  sources: Object.fromEntries([...sources].sort((a, b) => b[1].pv - a[1].pv)),
  paths: Object.fromEntries([...paths].sort((a, b) => b[1].pv - a[1].pv).slice(0, 12)),
  referrers: Object.fromEntries([...referrers].sort((a, b) => b[1].pv - a[1].pv).slice(0, 8)),
  hours: Object.fromEntries([...hours].sort((a, b) => a[0].localeCompare(b[0]))),
};

if (asJson) {
  console.log(JSON.stringify(summary, null, 2));
  process.exit(0);
}

const { totals } = summary;
console.log(`# HappyJenny 日报 · ${date}\n`);
if (events.length === 0) {
  console.log("无数据。检查埋点是否上报、日期是否为 UTC。");
  process.exit(0);
}

console.log(`- 页面访问：${totals.pv}`);
console.log(`- 近似访客（日盐去重）：${summary.visitors}`);
console.log(`- 点击游戏：${totals.game_click}`);
console.log(`- 游戏加载：${totals.game_start}`);
console.log(`- 完成一局：${totals.game_complete}`);
console.log(`- 赞助页浏览 / 点击：${totals.sponsor_view} / ${totals.sponsor_click}`);
if (totals.share) console.log(`- 分享：${totals.share}`);

console.log("\n## 漏斗\n");
console.log(`pv → 点击：${pct(totals.game_click, totals.pv)}（${totals.game_click}/${totals.pv}）`);
console.log(`点击 → 加载：${pct(totals.game_start, totals.game_click)}（${totals.game_start}/${totals.game_click}）`);
console.log(`加载 → 完成：${pct(totals.game_complete, totals.game_start)}（${totals.game_complete}/${totals.game_start}）`);

if (games.size) {
  console.log("\n## 游戏\n");
  console.log("| 游戏 | 点击 | 加载 | 完成 | 完成率 |");
  console.log("| --- | --- | --- | --- | --- |");
  for (const [id, row] of Object.entries(summary.games)) {
    console.log(`| ${id} | ${row.click} | ${row.start} | ${row.complete} | ${pct(row.complete, row.start)} |`);
  }
}

if (sources.size) {
  console.log("\n## 来源\n");
  console.log("| c | pv | 点击 | 加载 | 完成 |");
  console.log("| --- | --- | --- | --- | --- |");
  for (const [id, row] of Object.entries(summary.sources)) {
    console.log(`| ${id} | ${row.pv} | ${row.click} | ${row.start} | ${row.complete} |`);
  }
}

if (paths.size) {
  console.log("\n## 路径 Top\n");
  console.log("| path | pv |");
  console.log("| --- | --- |");
  for (const [path, row] of Object.entries(summary.paths)) {
    console.log(`| ${path} | ${row.pv} |`);
  }
}

console.log("\n> 完成事件当前覆盖：声音小岛、星际冒险；其余三款先看加载与点击。`u` 为日盐哈希，不输出。");