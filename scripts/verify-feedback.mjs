#!/usr/bin/env node
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { access, mkdtemp, readFile, rm, utimes, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const metricsDir = await mkdtemp(join(tmpdir(), "happyjenny-feedback-"));
const staleFile = join(metricsDir, "2000-01-01.ndjson");
await writeFile(staleFile, '{"e":"game_feedback"}\n');
await utimes(staleFile, new Date(0), new Date(0));
const portServer = createServer();
await new Promise((resolveListen) => portServer.listen(0, "127.0.0.1", resolveListen));
const port = portServer.address().port;
await new Promise((resolveClose) => portServer.close(resolveClose));
const origin = `http://127.0.0.1:${port}`;
let child;

try {
  child = spawn(process.execPath, [join(ROOT, "deploy/server.mjs")], {
    cwd: ROOT,
    env: {
      ...process.env,
      HOST: "127.0.0.1",
      PORT: String(port),
      ALLOW_NET: "",
      STATIC_ROOT: resolve(ROOT, "dist"),
      METRICS_DIR: metricsDir,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let diagnostics = "";
  child.stdout.on("data", (chunk) => { diagnostics += chunk; });
  child.stderr.on("data", (chunk) => { diagnostics += chunk; });
  await Promise.race([
    new Promise((resolveReady, rejectReady) => {
      child.stdout.on("data", (chunk) => {
        if (String(chunk).includes("happyjenny serving")) resolveReady();
      });
      child.once("error", rejectReady);
      child.once("exit", (code) => rejectReady(new Error(`Feedback server exited early (${code}): ${diagnostics}`)));
    }),
    new Promise((_, rejectTimeout) => {
      const timer = setTimeout(() => rejectTimeout(new Error("Feedback server startup timed out")), 5000);
      timer.unref();
    }),
  ]);
  await assert.rejects(access(staleFile), "Expired raw metrics should be pruned at startup; the server also schedules a daily prune");

  const post = async (payload, requestOrigin = origin) => {
    const response = await fetch(`${origin}/api/e`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: requestOrigin },
      body: JSON.stringify(payload),
    });
    await response.arrayBuffer();
    return response.status;
  };

  const message = "希望增加双人合作关卡，声音再轻一点。";
  const valid = {
    e: "game_feedback",
    g: "new-life",
    rating: 5,
    topics: ["gameplay", "visual-audio"],
    message,
  };
  assert.equal(await post(valid), 204, "Valid feedback should be stored");

  const invalid = [
    { e: "game_feedback", g: "new-life", message: "" },
    { e: "game_feedback", g: "new-life", message: "只有正文，没有评分" },
    { e: "game_feedback", g: "new-life", topics: ["gameplay"] },
    { ...valid, rating: "5" },
    { ...valid, rating: true },
    { ...valid, rating: [5] },
    { ...valid, rating: 0 },
    { ...valid, rating: 6 },
    { ...valid, rating: 2.5 },
    { ...valid, g: "unknown-game" },
    { ...valid, topics: ["not-a-topic"] },
    { ...valid, topics: ["gameplay", "controls", "learning", "new-content"] },
    { ...valid, message: "好".repeat(501) },
    { ...valid, message: { text: "not text" } },
  ];
  for (const payload of invalid) assert.equal(await post(payload), 400, `Invalid feedback should be rejected: ${JSON.stringify(payload)}`);
  assert.equal(await post(valid, "https://example.com"), 403, "Cross-origin feedback should be rejected");

  const day = new Date().toISOString().slice(0, 10);
  const eventFile = join(metricsDir, `${day}.ndjson`);
  const records = (await readFile(eventFile, "utf8")).trim().split("\n").map(JSON.parse);
  assert.equal(records.length, 1, "Only the valid feedback should be persisted");
  assert.equal(records[0].message, message, "Unicode feedback should survive unchanged");
  assert.equal(records[0].rating, 5);
  assert.deepEqual(records[0].topics, ["gameplay", "visual-audio"]);
  assert.ok(records[0].u, "The stored event should retain its anonymous daily hash");

  const report = execFileSync(process.execPath, [join(ROOT, "scripts/metrics-rollup.mjs"), "--file", eventFile, "--date", day], { encoding: "utf8" });
  assert.ok(report.includes("玩家评价与改进需求"));
  assert.ok(report.includes(message));
  assert.ok(!report.includes(records[0].u), "Text report must not expose visitor hashes");

  const jsonRaw = execFileSync(process.execPath, [join(ROOT, "scripts/metrics-rollup.mjs"), "--file", eventFile, "--date", day, "--json"], { encoding: "utf8" });
  assert.ok(!jsonRaw.includes(records[0].u), "The complete JSON report must not expose visitor hashes");
  const json = JSON.parse(jsonRaw);
  assert.equal(json.totals.game_feedback, 1);
  assert.equal(json.feedbackByGame["new-life"].averageRating, 5);
  assert.equal(json.feedbackByGame["new-life"].topics.gameplay, 1);
  assert.equal(json.feedback[0].message, message);

  // Mixed fixture locks the historical source-PV definition and verifies that feedback does not inflate it.
  const ts = `${day}T01:02:03.000Z`;
  const mixedFile = join(metricsDir, "mixed.ndjson");
  const mixedEvents = [
    { e: "pv", p: "/", c: "camp", ts, u: "mixed-pv-hash" },
    { e: "sponsor_view", c: "camp", ts, u: "mixed-sponsor-hash" },
    { e: "sponsor_click", c: "camp", ts, u: "mixed-click-hash" },
    { e: "share", c: "camp", ts, u: "mixed-share-hash" },
    { ...valid, c: "camp", ts, u: "mixed-feedback-hash", message: "first\rsecond<img src=x>![alt](https://example.com/x.png)\\|end" },
  ];
  await writeFile(mixedFile, `${mixedEvents.map((event) => JSON.stringify(event)).join("\n")}\n`);
  const mixedJsonRaw = execFileSync(process.execPath, [join(ROOT, "scripts/metrics-rollup.mjs"), "--file", mixedFile, "--date", day, "--json"], { encoding: "utf8" });
  const mixedJson = JSON.parse(mixedJsonRaw);
  assert.equal(mixedJson.sources.camp.pv, 4, "Historical PV + sponsor + share source counting must remain unchanged");
  assert.equal(mixedJson.totals.game_feedback, 1);
  for (const hash of mixedEvents.map((event) => event.u)) assert.ok(!mixedJsonRaw.includes(hash), `JSON leaked ${hash}`);

  const mixedReport = execFileSync(process.execPath, [join(ROOT, "scripts/metrics-rollup.mjs"), "--file", mixedFile, "--date", day], { encoding: "utf8" });
  assert.ok(mixedReport.includes("&lt;img src=x&gt;"), "Report should escape raw HTML");
  assert.ok(!mixedReport.includes("<img src=x>"));
  assert.ok(!mixedReport.includes("![alt]"), "Report should neutralize Markdown images");
  assert.ok(!mixedReport.includes("first\rsecond"), "Report should normalize isolated carriage returns");

  console.log("FEEDBACK VERIFY OK: strict rating, validation, same-origin, retention cleanup, Unicode persistence, legacy metrics, safe report and full hash redaction.");
} finally {
  if (child && child.exitCode === null) {
    const exited = once(child, "exit");
    child.kill("SIGTERM");
    await exited;
  }
  await rm(metricsDir, { recursive: true, force: true });
}
