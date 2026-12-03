/*
 * HappyJenny 匿名事件采集（平台 SPA 版本）。
 * 无 cookie、无用户 ID、尊重 DNT；事件发送失败不影响页面。
 */
type EventProps = Record<string, string | number | undefined>;

function doNotTrack(): boolean {
  const nav = navigator as Navigator & { msDoNotTrack?: string };
  const dnt = nav.doNotTrack || (window as Window & { doNotTrack?: string }).doNotTrack || nav.msDoNotTrack;
  return dnt === "1" || dnt === "yes";
}

function campaign(): string {
  try { return new URLSearchParams(window.location.search).get("c") ?? ""; } catch { return ""; }
}

function referrerHost(): string {
  try { return document.referrer ? new URL(document.referrer).host : ""; } catch { return ""; }
}

function send(event: string, props: EventProps = {}): void {
  if (typeof window === "undefined" || doNotTrack() || navigator.onLine === false) return;
  const payload = {
    e: event,
    p: window.location.pathname,
    r: referrerHost(),
    ...props,
    c: campaign(),
  };
  const body = JSON.stringify(payload);
  try {
    if (navigator.sendBeacon?.("/api/e", new Blob([body], { type: "application/json" }))) return;
  } catch { /* fall through to fetch */ }
  try {
    void fetch("/api/e", {
      method: "POST",
      body,
      headers: { "content-type": "application/json" },
      keepalive: true,
    }).catch(() => { /* analytics must never break the page */ });
  } catch { /* ignore */ }
}

let lastLocation = "";

export function trackPageView(pathname: string, search = ""): void {
  const key = `${pathname}${search}`;
  if (key === lastLocation) return;
  lastLocation = key;
  send("pv");
}

export function trackGameClick(game: string): void {
  send("game_click", { g: game });
}

export function trackGameStart(game: string): void {
  send("game_start", { g: game });
}

export function trackGameComplete(game: string, level?: number): void {
  send("game_complete", { g: game, l: level });
}

export function trackSponsorView(): void {
  send("sponsor_view");
}

export function trackSponsorClick(tier: string): void {
  send("sponsor_click", { tier });
}