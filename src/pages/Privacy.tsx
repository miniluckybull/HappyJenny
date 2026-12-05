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
        <p className="privacy-meta">最后更新：2026-12-05</p>
        <p className="privacy-lede">我们统计“有多少人玩了哪款游戏”，也会在你主动提交后收到游戏建议；不识别你是谁。</p>

        <h2>我们采集什么</h2>
        <ul>
          <li>匿名事件：页面访问、点击游戏、游戏加载 / 完成、赞助页浏览 / 点击、分享。</li>
          <li>统计事件里只有：页面路径、游戏名、来源渠道参数（<code>c</code>）、来源站点域名、时间。</li>
          <li>主动提交的评价：游戏名、1–5 星评分、你选择的改进方向和填写的建议。评价不会自动发送，也不会关联账号。</li>
          <li>你的 IP 只用于当天去重与防止滥用：做不可逆哈希后截断，次日换盐，不能跨天追踪。</li>
          <li>不要求提供：姓名、手机号、邮箱、精确位置、账号、通讯录、设备广告 ID。</li>
        </ul>

        <h2>游戏评价与建议</h2>
        <p>评价只用于作者了解体验与安排改进，不公开展示，也不生成公开评分排行榜。提交后，本机只保存评分和提交时间，用来显示“已评价”；建议正文只发送到本站服务器，不持久保存在浏览器中。请勿在建议里填写姓名、联系方式或其他个人信息。</p>

        <h2>我们不做什么</h2>
        <ul>
          <li>不使用 cookie，不在浏览器里存用户 ID。</li>
          <li>不接入第三方统计或广告 SDK，不做用户画像，不出售或共享数据。</li>
          <li>不在页面里放第三方社交插件或追踪像素。</li>
        </ul>

        <h2>数据保留</h2>
        <p>原始匿名事件与主动提交的评价保留 180 天，之后删除。内部改进日报会保留评分汇总及必要的建议摘录，供版本改进对照；这些内容不公开展示，也不用于用户画像。</p>

        <h2>儿童与家庭</h2>
        <p>本站面向家庭使用，不要求提供儿童个人信息，也没有账号或公开社交功能。未成年人请在家长指导下使用和提交建议；赞助请由家长操作。</p>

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