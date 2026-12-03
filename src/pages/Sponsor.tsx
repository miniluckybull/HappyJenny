import { useEffect, type CSSProperties } from "react";
import { Link } from "react-router";
import { ArrowLeft } from "lucide-react";
import { trackSponsorClick, trackSponsorView } from "../lib/analytics";
import "../sponsor.css";

interface Tier {
  emoji: string;
  name: string;
  price: number;
  line: string;
}

const TIERS: Tier[] = [
  { emoji: "🍦", name: "棒冰", price: 2, line: "一口清凉，写代码的手不抖了。" },
  { emoji: "🧋", name: "奶茶", price: 8, line: "珍珠加倍，灵感续航一整晚。" },
  { emoji: "☕", name: "咖啡", price: 18, line: "燃料满格，新游戏加速赶来。" },
];

const QR_CODES = [
  { src: "/images/sponsor-wechat.png", label: "微信赞赏" },
];

const PLEDGE = [
  "所有游戏与内容永久免费，无广告、无有害信息。",
  "赞助是自愿赠与，不是购买：不解锁任何功能、关卡或内容。",
  "棒冰 / 奶茶 / 咖啡是虚拟心意，非实物商品，不提供实物回报。",
  "小朋友请勿自行赞助；想支持的话，请爸爸妈妈来操作。",
  "赞助将用于服务器带宽与新游戏开发。",
];

function PlanetMark() {
  return <span className="planet-mark" aria-hidden="true"><i /><b /></span>;
}

export default function Sponsor() {
  useEffect(() => {
    trackSponsorView();
    const previous = document.title;
    document.title = "请作者吃根棒冰 · HappyJenny";
    return () => { document.title = previous; };
  }, []);

  return (
    <div className="platform-page sponsor-page">
      <header className="site-header page-shell">
        <a className="brand" href="/" aria-label="HappyJenny 游戏平台首页">
          <PlanetMark />
          <span><strong>HappyJenny</strong><small>妞宝的游戏乐园</small></span>
        </a>
        <Link className="sponsor-back" to="/"><ArrowLeft size={16} aria-hidden="true" />返回乐园</Link>
      </header>

      <main className="sponsor-main page-shell" aria-labelledby="sponsor-title">
        <span className="section-label">SUPPLY STATION · 补给站</span>
        <h1 id="sponsor-title">请作者吃根<span className="accent">棒冰</span></h1>
        <p className="sponsor-lede">
          HappyJenny 永远免费、无广告、无有害信息。如果你喜欢这座乐园，
          欢迎自愿请开发者吃点小零食——这是心意，不是购买。
        </p>

        <section className="tier-grid" aria-label="赞助档位">
          {TIERS.map((tier, index) => (
            <article className="tier-card" key={tier.name} style={{ "--tier-i": index } as CSSProperties}>
              <span className="tier-emoji" aria-hidden="true">{tier.emoji}</span>
              <h3>{tier.name}</h3>
              <p className="tier-price"><small>¥</small>{tier.price}</p>
              <p className="tier-line">{tier.line}</p>
            </article>
          ))}
        </section>
        <p className="tier-note">档位只是心意参考，扫码后金额随意，多少都是鼓励。</p>

        <section className="qr-zone" aria-labelledby="qr-title">
          <h2 id="qr-title">扫码请客</h2>
          <div className="qr-grid">
            {QR_CODES.map((qr) => (
              <figure className="qr-card" key={qr.label}>
                <span className="qr-frame">
                  <img src={qr.src} alt={`${qr.label}收款码`} loading="lazy" onClick={() => trackSponsorClick("wechat")} />
                </span>
                <figcaption>{qr.label} · 长按识别</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="pledge" aria-labelledby="pledge-title">
          <h2 id="pledge-title">自愿赞助声明</h2>
          <ol>
            {PLEDGE.map((item) => <li key={item}>{item}</li>)}
          </ol>
        </section>
      </main>

      <footer className="platform-note page-shell">
        <p>HappyJenny · 永远免费，永远无广告。 · <Link to="/privacy">隐私说明</Link></p>
      </footer>
    </div>
  );
}
