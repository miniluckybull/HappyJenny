/*
 * HappyJenny 匿名事件采集（静态游戏页版本）。
 * 无 cookie、无用户 ID、尊重 DNT；只上报页面、游戏、渠道和完成信号。
 */
(function () {
  "use strict";
  if (navigator.doNotTrack === "1" || window.doNotTrack === "1") return;

  var path = window.location.pathname;
  var game = path.indexOf("/games/new-life") === 0 ? "new-life"
    : path.indexOf("/games/sound-island") === 0 ? "sound-island"
      : path.indexOf("/planet-game") === 0 ? "planet-game"
        : path.indexOf("/game/") === 0 ? "exam-game"
          : path.indexOf("/space-adventure") === 0 ? "space-adventure"
            : "";
  if (!game) return;

  function param(name) {
    try { return new URLSearchParams(window.location.search).get(name) || ""; } catch (error) { return ""; }
  }
  function refHost() {
    try { return document.referrer ? new URL(document.referrer).host : ""; } catch (error) { return ""; }
  }
  function send(event, extra) {
    if (navigator.onLine === false) return;
    var payload = { e: event, p: path, g: game, c: param("c"), r: refHost() };
    if (extra) {
      for (var key in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, key)) payload[key] = extra[key];
      }
    }
    var body = JSON.stringify(payload);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon("/api/e", new Blob([body], { type: "application/json" }))) return;
    } catch (error) { /* fall through to fetch */ }
    try {
      fetch("/api/e", {
        method: "POST",
        body: body,
        headers: { "content-type": "application/json" },
        keepalive: true,
      }).catch(function () { /* analytics must never break the game */ });
    } catch (error) { /* ignore */ }
  }

  send("pv");
  send("game_start");

  // 声音小岛：结果页出现即视为完成一局（静态包没有源码钩子，用 DOM 信号）。
  if (game === "sound-island") {
    var done = false;
    var observer;
    var check = function () {
      if (done || !document.getElementById("result-heading")) return;
      done = true;
      send("game_complete", { l: 1 });
      if (observer) observer.disconnect();
    };
    observer = new MutationObserver(check);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    check();
  }
})();