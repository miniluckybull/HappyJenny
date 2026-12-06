import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync, mkdirSync } from "node:fs";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const DIST = join(ROOT, "dist");
const SHOTS = join(ROOT, "verification-shots");
if (!existsSync(join(DIST, "index.html"))) throw new Error("Run npm run build first");
mkdirSync(SHOTS, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".png": "image/png", ".webp": "image/webp", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".wasm": "application/wasm",
  ".mp3": "audio/mpeg", ".ttf": "font/ttf", ".svg": "image/svg+xml",
};
const feedbackEvents = [];
const server = createServer(async (req, res) => {
  if (req.method === "POST" && req.url === "/api/e") {
    let body = "";
    for await (const chunk of req) body += chunk;
    try {
      const event = JSON.parse(body);
      if (event.e === "game_feedback") feedbackEvents.push(event);
    } catch { /* analytics requests are irrelevant to this browser fixture */ }
    res.writeHead(204, { "cache-control": "no-store" }).end();
    return;
  }
  try {
    let raw = decodeURIComponent((req.url || "/").split("?")[0]);
    if (raw === "/space-adventure" || raw === "/sponsor" || raw === "/privacy") raw = "/index.html";
    if (raw.endsWith("/")) raw += "index.html";
    const file = resolve(DIST, "." + raw);
    if (file !== DIST && !file.startsWith(DIST + sep)) { res.writeHead(403).end(); return; }
    const data = await readFile(file);
    res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
const origin = `http://127.0.0.1:${server.address().port}`;
// 浏览器发现顺序: CHROMIUM_PATH 显式覆盖 → CI 用 Playwright 自管浏览器 → /usr/bin/chromium (Linux) → Playwright 自管浏览器。
// macOS/Windows 首次使用先运行: npx playwright install chromium
const executablePath = process.env.CHROMIUM_PATH
  || (!process.env.CI && existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : chromium.executablePath());
if (!existsSync(executablePath)) {
  throw new Error(`Chromium not found at ${executablePath}. Run "npx playwright install chromium" or set CHROMIUM_PATH.`);
}
const browser = await chromium.launch({
  executablePath,
  args: ["--no-sandbox", "--disable-gpu-sandbox", "--use-gl=swiftshader"],
});
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const errors = [];
// 离线回归期间，浏览器会为“离线时被跳过的分析请求/缓存探测”记录网络错误；
// 这是预期噪声，只在这段窗口内忽略，不影响真实在线错误。
let offlineWindow = false;
let feedbackFailureWindow = false;
const attachChecks = (page, label) => {
  page.on("pageerror", (error) => errors.push(`${label}: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (offlineWindow && text.includes("ERR_INTERNET_DISCONNECTED")) return;
    if (feedbackFailureWindow && text.includes("500")) return;
    errors.push(`${label}: ${text}`);
  });
  page.on("response", (response) => {
    if (response.status() < 400) return;
    if (feedbackFailureWindow && response.status() === 500 && new URL(response.url()).pathname === "/api/e") return;
    errors.push(`${label}: ${response.status()} ${response.url()}`);
  });
};
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const openLauncher = async (page) => {
  await page.goto(origin, { waitUntil: "networkidle" });
  await page.locator(".game-list").waitFor();
};

try {
  const page = await context.newPage();
  attachChecks(page, "platform");
  await openLauncher(page);
  assert((await page.title()).includes("HappyJenny"), "Platform title missing");
  assert(await page.locator("[data-game]").count() === 5, "Expected five game entries");
  assert(await page.locator('a[href="./games/new-life/index.html"]').count() === 1, "New Life explicit index entry missing");
  assert(await page.locator('a[href="./games/sound-island/index.html"]').count() === 1, "Sound Island explicit index entry missing");
  assert(await page.getByRole("heading", { name: "今天玩什么？", exact: true }).isVisible(), "Simplified launcher heading missing");

  const covers = page.locator(".game-entry img");
  for (let index = 0; index < await covers.count(); index += 1) {
    await covers.nth(index).scrollIntoViewIfNeeded();
    await covers.nth(index).evaluate((image) => image.complete ? undefined : new Promise((resolveLoad) => image.addEventListener("load", resolveLoad, { once: true })));
    assert(await covers.nth(index).evaluate((image) => image.naturalWidth > 0), `Broken cover image ${index}`);
  }
  const metrics = await page.evaluate(() => ({
    resources: performance.getEntriesByType("resource").length,
    manifest: document.querySelector("link[rel='manifest']")?.getAttribute("href"),
  }));
  assert(metrics.manifest === "./manifest.webmanifest", "PWA manifest missing");
  assert(await page.locator("[data-game-card]").count() === 5, "Expected five enriched game cards");
  assert(await page.locator(".game-description").count() === 5, "Every game needs a full introduction");
  assert(await page.locator(".game-highlights").count() === 5, "Every game needs concrete highlights");
  assert(await page.locator(".site-header").evaluate((element) => getComputedStyle(element).position) === "sticky", "Sponsor header should remain visible while scrolling");
  await page.locator("[data-game='new-life']").focus();
  const playFocusOffset = await page.locator("[data-game='new-life']").evaluate((element) => Number.parseFloat(getComputedStyle(element).outlineOffset));
  assert(playFocusOffset < 0, "Main game link focus ring must draw inside the rounded, clipped card");

  // 玩家评价：必填校验、真实提交、成功反馈、本机评分回执；建议正文不写入 localStorage。
  const feedbackMessage = "希望增加双人合作模式，再多一些可以探索的世界。";
  await page.locator("[data-feedback='new-life']").click();
  let feedbackForm = page.locator("#feedback-new-life");
  await feedbackForm.getByRole("button", { name: "提交评价" }).click();
  assert((await feedbackForm.getByRole("alert").innerText()).includes("先给这款游戏打个分"), "Empty rating validation missing");
  await feedbackForm.getByRole("radio", { name: "5 星", exact: true }).check();
  await feedbackForm.getByRole("button", { name: "玩法与关卡", exact: true }).click();
  await page.locator("#message-new-life").fill(feedbackMessage);
  const feedbackResponse = page.waitForResponse((response) => response.url().endsWith("/api/e") && response.request().method() === "POST");
  await feedbackForm.getByRole("button", { name: "提交评价" }).click();
  assert((await feedbackResponse).status() === 204, "Feedback submission failed");
  await page.getByText("谢谢，你的建议已送到！", { exact: true }).waitFor();
  await page.waitForFunction(() => document.activeElement?.classList.contains("feedback-success"));
  assert(feedbackEvents.length === 1, "Feedback request was not captured");
  assert(feedbackEvents[0].g === "new-life" && feedbackEvents[0].rating === 5, "Feedback game or rating mismatch");
  assert(JSON.stringify(feedbackEvents[0].topics) === JSON.stringify(["gameplay"]), "Feedback topic mismatch");
  assert(feedbackEvents[0].message === feedbackMessage, "Feedback message mismatch");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(250);
  await page.screenshot({ path: join(SHOTS, "platform-feedback-1440.png"), fullPage: true });
  await page.getByRole("button", { name: "完成", exact: true }).click();
  await page.waitForFunction(() => document.activeElement?.getAttribute("data-feedback") === "new-life");
  await page.reload({ waitUntil: "networkidle" });
  assert((await page.locator("[data-feedback='new-life']").innerText()).includes("已评价 5 星"), "Feedback receipt did not survive reload");
  const receiptStorage = await page.evaluate(() => JSON.parse(localStorage.getItem("happyjenny-feedback-receipts-v1") || "{}"));
  assert(receiptStorage["new-life"]?.rating === 5, "Saved feedback rating mismatch");
  assert(Object.keys(receiptStorage["new-life"] || {}).sort().join(",") === "rating,submittedAt", "Receipt must only contain rating and submittedAt");
  assert(!JSON.stringify(receiptStorage).includes(feedbackMessage), "Receipt should exclude comment text");

  // 服务端失败不能显示成功，也不能清空玩家已经写好的建议。
  await page.locator("[data-feedback='space-adventure']").click();
  feedbackForm = page.locator("#feedback-space-adventure");
  await feedbackForm.getByRole("radio", { name: "4 星", exact: true }).check();
  const retryMessage = "这条建议在提交失败后应该保留。";
  await page.locator("#message-space-adventure").fill(retryMessage);
  await page.route("**/api/e", async (route) => {
    const event = route.request().postDataJSON();
    if (event.e === "game_feedback") {
      await new Promise((resolveDelay) => setTimeout(resolveDelay, 250));
      await route.fulfill({ status: 500, body: "" });
      return;
    }
    await route.continue();
  });
  feedbackFailureWindow = true;
  const failedFeedback = page.waitForResponse((response) => response.url().endsWith("/api/e") && response.request().method() === "POST");
  await feedbackForm.getByRole("button", { name: "提交评价" }).click();
  assert(await page.locator("[data-feedback='space-adventure']").isDisabled(), "External feedback trigger should lock during submission");
  assert(await feedbackForm.getByRole("button", { name: "收起评价" }).isDisabled(), "Close button should lock during submission");
  assert((await failedFeedback).status() === 500, "Feedback failure fixture was not reached");
  await page.getByText("暂时没送出去，请稍后重试。你填写的内容还在。", { exact: true }).waitFor();
  assert(await page.locator("#message-space-adventure").inputValue() === retryMessage, "Failed feedback lost its message");
  assert(feedbackEvents.length === 1, "Failed feedback should not reach the success fixture");
  feedbackFailureWindow = false;
  await page.unroute("**/api/e");
  assert(await page.locator("[data-feedback='space-adventure']").isEnabled(), "Feedback trigger should unlock after failure");
  await feedbackForm.getByRole("button", { name: "收起评价" }).click();
  await page.waitForFunction(() => document.activeElement?.getAttribute("data-feedback") === "space-adventure");

  for (const width of [1440, 1024, 768, 375]) {
    await page.setViewportSize({ width, height: width === 375 ? 812 : 1000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(120);
    assert(!await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), `${width}px horizontal overflow`);
    assert(await page.evaluate(() => getComputedStyle(document.body).backgroundColor) === "rgb(245, 251, 255)", `${width}px light storybook background missing`);
    const entries = await page.locator("[data-game]").evaluateAll((elements) => elements.map((element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, right: rect.right, height: rect.height };
    }));
    assert(entries.every((entry) => entry.left >= 0 && entry.right <= width && entry.height >= 100), `${width}px game entries clipped or too small`);
    if (width === 1440 || width === 768 || width === 375) {
      await page.screenshot({ path: join(SHOTS, `platform-${width}.png`), fullPage: true });
    }
    if (width === 375) {
      await page.locator("[data-feedback='new-life']").click();
      feedbackForm = page.locator("#feedback-new-life");
      await feedbackForm.waitFor();
      assert(!await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), "Feedback 375px horizontal overflow");
      assert(await page.locator("[data-sponsor]").isVisible(), "Sticky sponsor entry hidden on mobile");
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(250);
      await page.screenshot({ path: join(SHOTS, "platform-feedback-375.png"), fullPage: true });
      await feedbackForm.getByRole("button", { name: "收起评价" }).click();
      await page.evaluate(() => window.scrollTo(0, 900));
      await page.waitForTimeout(120);
      const stickySponsor = await page.locator("[data-sponsor]").boundingBox();
      assert(stickySponsor && stickySponsor.y >= 0 && stickySponsor.y + stickySponsor.height <= 812, "Sponsor entry does not stick while scrolling mobile games");
      await page.evaluate(() => window.scrollTo(0, 0));
    }
  }

  // 自愿赞助页：入口、三档卡片、收款码、声明、移动端布局
  await page.setViewportSize({ width: 1440, height: 1000 });
  assert(await page.locator("[data-sponsor]").count() === 1, "Sponsor entry missing on launcher");
  await page.locator("[data-sponsor]").click();
  await page.waitForURL("**/sponsor");
  await page.locator(".tier-grid").waitFor();
  assert(await page.locator(".tier-card").count() === 3, "Expected three sponsor tiers");
  assert((await page.locator(".sponsor-main h1").innerText()).includes("棒冰"), "Sponsor heading missing");
  const qrImages = page.locator(".qr-frame img");
  assert(await qrImages.count() === 3, "Expected one fixed-amount QR code per tier");
  const expectedTiers = [
    { amount: "2", name: "棒冰", src: "/images/sponsor-wechat-2.webp" },
    { amount: "8", name: "奶茶", src: "/images/sponsor-wechat-8.webp" },
    { amount: "18", name: "咖啡", src: "/images/sponsor-wechat-18.webp" },
  ];
  for (const tier of expectedTiers) {
    const card = page.locator(`[data-amount="${tier.amount}"]`);
    assert(await card.count() === 1, `Missing ${tier.amount} yuan sponsor card`);
    assert((await card.locator(".tier-price").innerText()).includes(tier.amount), `${tier.name} price mismatch`);
    const image = card.locator(".qr-frame img");
    assert(await image.getAttribute("src") === tier.src, `${tier.name} QR mapping mismatch`);
    assert((await image.getAttribute("alt"))?.includes(`固定金额 ${tier.amount} 元`), `${tier.name} QR alt amount mismatch`);
    await image.scrollIntoViewIfNeeded();
    assert(await image.evaluate((element) => element.complete && element.naturalWidth > 0), `${tier.name} QR image broken`);
  }
  assert(await page.getByText("金额已设好，无需手动输入", { exact: true }).count() === 3, "Fixed QR guidance missing");
  assert(!await page.getByText("金额随意", { exact: false }).count(), "Legacy manual-amount copy should be removed");
  assert(await page.getByRole("heading", { name: "自愿赞助声明" }).isVisible(), "Sponsor pledge missing");
  for (const width of [1440, 1024, 768, 375]) {
    await page.setViewportSize({ width, height: width === 375 ? 812 : 1000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(180);
    assert(!await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), `Sponsor ${width}px horizontal overflow`);
    assert(await page.evaluate(() => getComputedStyle(document.body).backgroundColor) === "rgb(245, 251, 255)", `Sponsor ${width}px light background missing`);
    if (width === 1440 || width === 768 || width === 375) {
      await page.screenshot({ path: join(SHOTS, `sponsor-${width}.png`), fullPage: true });
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("link", { name: "返回乐园" }).click();
  await page.waitForSelector(".game-list");

  // 隐私说明：路由、承诺文案、移动端布局、返回
  await page.goto(`${origin}/privacy`, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "隐私说明" }).waitFor();
  assert(await page.getByText("不识别你是谁").isVisible(), "Privacy promise missing");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(120);
  assert(!await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), "Privacy 375px horizontal overflow");
  await page.screenshot({ path: join(SHOTS, "privacy-375.png"), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("link", { name: "返回乐园" }).click();
  await page.waitForSelector(".game-list");

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.locator("[data-game='new-life']").click();
  await page.waitForURL("**/games/new-life/index.html");
  await page.waitForFunction(() => window.__GAME_READY__ === true, null, { timeout: 30000 });
  assert(await page.getByLabel("自定义角色昵称").isVisible(), "New Life nickname input missing");
  await page.getByLabel("自定义角色昵称").fill("平台测试");
  assert((await page.locator("body").innerText()).includes("平台测试"), "New Life nickname did not update");
  await page.screenshot({ path: join(SHOTS, "new-life.png") });

  await openLauncher(page);
  await page.locator("[data-game='space-adventure']").click();
  await page.waitForURL("**/space-adventure");
  await page.waitForFunction(() => window.__GAME_READY__ === true, null, { timeout: 30000 });
  assert(await page.locator(".title-screen").isVisible(), "Space adventure did not open through platform navigation");
  assert(await page.locator("canvas#game-canvas").isVisible(), "Space adventure canvas missing");
  await page.screenshot({ path: join(SHOTS, "space-adventure.png") });
  await page.getByRole("link", { name: "游戏平台" }).click();
  await page.waitForSelector(".platform-page");
  assert(!await page.evaluate(() => document.body.classList.contains("space-game-active")), "Game body state leaked into platform");

  await page.locator("[data-game='exam-game']").click();
  await page.waitForFunction(() => window.location.pathname === "/game/");
  await page.waitForSelector("canvas#game-canvas", { timeout: 30000 });
  assert((await page.locator("body").innerText()).includes("疯狂的小九九"), "Exam game did not render");
  await page.screenshot({ path: join(SHOTS, "exam-game.png") });

  await openLauncher(page);
  await page.locator("[data-game='planet-game']").click();
  await page.waitForFunction(() => window.location.pathname === "/planet-game/");
  assert((await page.locator("body").innerText()).includes("乘法小星球"), "Planet game did not render");
  await page.getByText("口诀乐园", { exact: true }).waitFor({ state: "visible", timeout: 30000 });
  await page.screenshot({ path: join(SHOTS, "planet-game.png") });

  await openLauncher(page);
  const soundApiRequests = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/api/") && path !== "/api/e") soundApiRequests.push(request.url());
  });
  await page.locator("[data-game='sound-island']").click();
  await page.waitForURL("**/games/sound-island/index.html");
  await page.locator("#game-title").waitFor();
  assert(await page.locator(".title-mascot").evaluate((image) => image.complete && image.naturalWidth > 0), "Sound Island scoped mascot failed");
  assert(await page.locator(".title-map").evaluate((element) => getComputedStyle(element).backgroundImage.includes("/games/sound-island/")), "Sound Island scoped map failed");
  await page.screenshot({ path: join(SHOTS, "sound-island-title.png") });
  await page.evaluate(() => navigator.serviceWorker.ready.then((registration) => {
    if (!registration.scope.endsWith("/games/sound-island/")) throw new Error(`Unexpected Sound Island SW scope: ${registration.scope}`);
  }));
  const audioAudit = await page.evaluate(async () => {
    const letters = "abcdefghijklmnopqrstuvwxyz".split("");
    let bytes = 0;
    for (const letter of letters) {
      const response = await fetch(`/games/sound-island/assets/phonemes/${letter}.mp3`);
      if (!response.ok) throw new Error(`Phoneme ${letter}: HTTP ${response.status()}`);
      const data = await response.arrayBuffer();
      if (data.byteLength < 1000) throw new Error(`Phoneme ${letter}: empty audio`);
      bytes += data.byteLength;
    }
    return { count: letters.length, bytes };
  });
  assert(audioAudit.count === 26, "Not all phoneme audio files were audited");

  await page.getByRole("button", { name: /开始今天的 5 分钟/ }).click();
  await page.locator("#task-heading").waitFor();
  await page.getByRole("button", { name: "关闭声音" }).click();
  await page.getByTestId("pause-button").click();
  await page.getByRole("button", { name: "继续游戏" }).click();
  await page.getByRole("button", { name: "选择字母 n", exact: true }).click();
  await page.getByRole("button", { name: "选择字母 s", exact: true }).click();
  assert(await page.locator(".letter-tile.hinted").count() === 1, "Two mistakes should reveal one stable hint");
  await page.getByRole("button", { name: "选择字母 m", exact: true }).click();
  await page.getByTestId("next-task").click();
  await page.getByRole("button", { name: "选择字母 a", exact: true }).click();
  await page.getByTestId("next-task").click();
  for (const word of ["map", "mat", "pin", "sun"]) {
    for (const letter of word) {
      await page.getByRole("button", { name: `选择字母 ${letter}`, exact: true }).click();
    }
    await page.getByTestId("blend-button").click();
    await page.getByTestId("next-task").waitFor();
    await page.getByTestId("next-task").click();
  }
  await page.locator("#result-heading").waitFor();
  assert((await page.locator("body").innerText()).includes("完成 6 个挑战"), "Sound Island full session did not finish");
  await page.screenshot({ path: join(SHOTS, "sound-island-result.png") });
  await page.waitForFunction(() => {
    const raw = localStorage.getItem("sound-island-progress-v1");
    if (!raw) return false;
    const progress = JSON.parse(raw);
    return progress.sessions === 1 && progress.stars === 6 && progress.totalMappings === 14;
  });

  await page.reload({ waitUntil: "networkidle" });
  await page.locator("#game-title").waitFor();
  assert((await page.locator("body").innerText()).includes("已收集 6 颗星星"), "Sound Island local progress did not survive reload");
  await page.getByRole("button", { name: "家长观察" }).click();
  assert(await page.getByText("学习记录已保存在本机", { exact: true }).isVisible(), "Static local-save status missing");
  assert(await page.getByText("同一浏览器自动接续；静态版本不上传学习记录。", { exact: true }).isVisible(), "Static privacy copy missing");
  assert(/1\s*组/.test(await page.locator(".parent-metrics").innerText()), "Parent dashboard session count incorrect");
  await page.getByRole("button", { name: "返回小岛" }).click();

  for (const width of [375, 430]) {
    await page.setViewportSize({ width, height: 812 });
    await page.waitForTimeout(120);
    assert(!await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), `Sound Island ${width}px horizontal overflow`);
    const smallTargets = await page.evaluate(() => [...document.querySelectorAll("button, a")].filter((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return style.visibility !== "hidden" && style.display !== "none" && rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44);
    }).map((element) => ({ text: element.textContent, width: element.getBoundingClientRect().width, height: element.getBoundingClientRect().height })));
    assert(smallTargets.length === 0, `Sound Island ${width}px targets below 44px: ${JSON.stringify(smallTargets)}`);
  }
  await page.screenshot({ path: join(SHOTS, "sound-island-mobile.png"), fullPage: true });
  await page.reload({ waitUntil: "networkidle" });
  await page.locator("#game-title").waitFor();
  await context.setOffline(true);
  offlineWindow = true;
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator("#game-title").waitFor();
  await context.setOffline(false);
  await page.waitForTimeout(300);
  offlineWindow = false;
  const cacheKeys = await page.evaluate(() => caches.keys());
  assert(cacheKeys.some((key) => key.startsWith("sound-island-")), "Sound Island offline cache missing");
  assert(cacheKeys.includes("happyjenny-assets-v2-storybook"), "Storybook asset cache is not active");
  assert(cacheKeys.some((key) => key.startsWith("happyjenny-")), "Sound Island SW deleted the platform cache");
  assert(soundApiRequests.length === 0, `Static Sound Island called unavailable APIs: ${soundApiRequests.join(", ")}`);
  await page.close();

  const touchContext = await browser.newContext({
    viewport: { width: 1024, height: 768 },
    deviceScaleFactor: 1,
    hasTouch: true,
    isMobile: true,
  });
  const touchPage = await touchContext.newPage();
  attachChecks(touchPage, "tablet");
  await touchPage.goto(`${origin}/space-adventure?verify=1`, { waitUntil: "networkidle" });
  await touchPage.waitForFunction(() => window.__GAME_READY__ === true && window.__chopperTest, null, { timeout: 30000 });
  assert(await touchPage.evaluate(() => window.__chopperTest.snapshot().quality === "low"), "Touch device did not default to low quality");
  await touchPage.getByRole("button", { name: "开始星际冒险", exact: true }).click();
  await touchPage.evaluate(() => window.__chopperTest.land("earth"));
  await touchPage.waitForFunction(() => window.__gameProbe?.().mode === "surface");
  await touchPage.locator(".mobile-dpad").waitFor({ state: "visible" });
  const directionSizes = await touchPage.locator(".hold-button").evaluateAll((buttons) => buttons.map((button) => {
    const rect = button.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
  }));
  assert(directionSizes.length === 4 && directionSizes.every((size) => size.width >= 58 && size.height >= 58), "Tablet direction buttons are not large enough");

  const forward = await touchPage.getByRole("button", { name: "前进", exact: true }).boundingBox();
  const right = await touchPage.getByRole("button", { name: "右移", exact: true }).boundingBox();
  assert(forward && right, "Tablet direction buttons missing");
  const point = (box, id) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2, id });
  const before = await touchPage.evaluate(() => window.__gameProbe());
  const cdp = await touchContext.newCDPSession(touchPage);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point(forward, 1), point(right, 2)] });
  await touchPage.waitForTimeout(700);
  assert(await touchPage.locator(".hold-button.pressed").count() === 2, "Two simultaneous touches did not stay pressed");
  const moved = await touchPage.evaluate(() => window.__gameProbe());
  assert(Math.hypot(moved.x - before.x, moved.z - before.z) > 0.1, "Multi-touch direction buttons did not move Chopper");

  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: 510, y: 350, id: 1 }, { x: 550, y: 350, id: 2 }],
  });
  await touchPage.waitForTimeout(250);
  assert(await touchPage.locator(".hold-button.pressed").count() === 2, "Sliding outside released pointer-captured buttons");
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await touchPage.waitForTimeout(120);
  assert(await touchPage.locator(".hold-button.pressed").count() === 0, "Touch release left a direction button pressed");
  const stopped = await touchPage.evaluate(() => window.__gameProbe());
  await touchPage.waitForTimeout(450);
  const later = await touchPage.evaluate(() => window.__gameProbe());
  assert(Math.hypot(later.x - stopped.x, later.z - stopped.z) < 0.02, "Chopper kept moving after all touches ended");
  await touchPage.screenshot({ path: join(SHOTS, "space-adventure-tablet.png") });
  await touchContext.close();

  assert(errors.length === 0, errors.join("\n"));
  console.log(`PLATFORM VERIFY OK: five enriched cards + clicked entries, feedback validation/submission/receipt, sticky sponsor (desktop/mobile), sponsor page (3 tiers + QR + pledge), SPA return, 375/768/1024/1440 layouts, Sound Island full session + ${audioAudit.count} audio files + offline reload, tablet multi-touch + pointer capture + release stop, zero console/HTTP errors. Root resources: ${metrics.resources}.`);
} catch (error) {
  if (errors.length) console.error(`Browser diagnostics:\n${errors.join("\n")}`);
  throw error;
} finally {
  await browser.close();
  server.close();
}
