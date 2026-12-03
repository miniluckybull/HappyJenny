import { useEffect } from "react";
import { Link } from "react-router";
import "../privacy.css";

function PlanetMark() {
  return <span className="planet-mark" aria-hidden="true"><i /><b /></span>;
}

export default function Privacy() {
  useEffect(() => {
    const previous = document.title;
    document.title = "隐私说明 · HappyJenny";
    return () => { document.title = previous; };
  }, []);

  return (
    <div className="platform-page privacy-page">
      <header className="site-header page-shell">
        <a className="brand" href="/" aria-label="HappyJenny 游戏平台首页">
          <PlanetMark />
          <span><strong>HappyJenny</strong><small>妞宝的游戏乐园</small></span>
        </a>
        <Link className="button button-primary" to="/">返回乐园</Link>
      </header>

      <main className="privacy-main page-shell" aria-labelledby="privacy-title">
        <span className="section-label">PRIVACY · 隐私</span>
        <h1 id="privacy-title">隐私说明</h1>
        <p className="privacy-meta">最后更新：2026-12-03</p>
        <p className="privacy-lede">我们只统计“有多少人玩了哪款游戏”，不识别你是谁。</p>

        <h2>我们采集什么</h2>
        <ul>
          <li>匿名事件：页面访问、点击游戏、游戏加载 / 完成、赞助页浏览 / 点击、分享。</li>
          <li>事件里只有：页面路径、游戏名、来源渠道参数（<code>c</code>）、来源站点域名、时间。</li>
          <li>你的 IP 只用于当天去重：做不可逆哈希后截断，次日换盐，不能跨天追踪。</li>
          <li>不采集：姓名、手机号、邮箱、精确位置、账号、通讯录、设备广告 ID。</li>
        </ul>

        <h2>我们不做什么</h2>
        <ul>
          <li>不使用 cookie，不在浏览器里存用户 ID。</li>
          <li>不接入第三方统计或广告 SDK，不做用户画像，不出售或共享数据。</li>
          <li>不在页面里放第三方社交插件或追踪像素。</li>
        </ul>

        <h2>数据保留</h2>
        <p>原始匿名事件保留 180 天，之后只保留聚合统计。聚合结果只用于回答“哪款游戏被玩、哪条内容带来访问”。</p>

        <h2>儿童与家庭</h2>
        <p>本站面向家庭使用，不收集儿童个人信息，也没有账号、评论或社交功能。未成年人请在家长指导下使用；赞助请由家长操作。</p>

        <h2>赞助</h2>
        <p>赞助是自愿赠与，不绑定任何功能或内容。扫码支付由微信处理，我们看不到你的支付信息。</p>

        <h2>联系</h2>
        <p>对隐私有疑问，可通过 <a href="https://github.com/miniluckybull/HappyJenny/issues" target="_blank" rel="noreferrer">GitHub Issues</a> 反馈。</p>
      </main>

      <footer className="platform-note page-shell">
        <p>HappyJenny · 永远免费，永远无广告。</p>
      </footer>
    </div>
  );
}