import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { ArrowUpRight } from "lucide-react";
import { trackGameClick, trackSponsorClick } from "../lib/analytics";

interface GameInfo {
  id: string;
  title: string;
  description: string;
  tag: string;
  image: string;
  href: string;
  internal?: boolean;
}

const GAMES: GameInfo[] = [
  {
    id: "new-life",
    title: "你的新生活",
    description: "捏脸换装，再去三个世界跳跃冒险。",
    tag: "换装跳跃",
    image: "./images/new-life-preview.png",
    href: "./games/new-life/index.html",
  },
  {
    id: "space-adventure",
    title: "乔巴的星际大冒险",
    description: "驾驶飞船游太阳系，边探索边学天文。",
    tag: "天文科普",
    image: "./images/space-adventure-preview.png",
    href: "/space-adventure",
    internal: true,
  },
  {
    id: "exam-game",
    title: "试卷炸学校",
    description: "在幻想校园里答乘法题，触发卡通魔法。",
    tag: "乘法练习",
    image: "./images/exam-game-preview.png",
    href: "./game/",
  },
  {
    id: "sound-island",
    title: "妞宝声音小岛",
    description: "听整词、拆声音，练习字母与发音对应。",
    tag: "自然拼读",
    image: "./images/sound-island-preview.webp",
    href: "./games/sound-island/index.html",
  },
  {
    id: "planet-game",
    title: "乘法小星球",
    description: "口诀点读、分级闯关和错题复习。",
    tag: "口算闯关",
    image: "./images/multiplication-planet-home.png",
    href: "./planet-game/",
  },
];

function withCampaign(href: string, search: string) {
  const campaign = new URLSearchParams(search).get("c");
  if (!campaign) return href;
  const separator = href.includes("?") ? "&" : "?";
  return `${href}${separator}c=${encodeURIComponent(campaign)}`;
}

function GameLink({ game, search, children }: { game: GameInfo; search: string; children: ReactNode }) {
  const href = withCampaign(game.href, search);
  const props = {
    className: "game-entry",
    "aria-label": `开始${game.title}`,
    "data-game": game.id,
    onClick: () => trackGameClick(game.id),
  };
  if (game.internal) return <Link {...props} to={href}>{children}</Link>;
  return <a {...props} href={href}>{children}</a>;
}

function PlanetMark() {
  return <span className="planet-mark" aria-hidden="true"><i /><b /></span>;
}

export default function Home() {
  const { search } = useLocation();
  return (
    <div className="platform-page">
      <header className="site-header page-shell">
        <a className="brand" href="./" aria-label="HappyJenny 游戏平台首页">
          <PlanetMark />
          <span><strong>HappyJenny</strong><small>妞宝的游戏乐园</small></span>
        </a>
      </header>

      <main className="launcher page-shell" aria-labelledby="launcher-title">
        <h1 id="launcher-title">今天玩什么？</h1>
        <div className="game-list">
          {GAMES.map((game) => (
            <GameLink game={game} key={game.id} search={search}>
              <img
                className={game.id === "planet-game" ? "portrait-shot" : ""}
                src={game.image}
                alt={`${game.title}游戏画面`}
                loading="eager"
              />
              <span className="game-copy">
                <strong>{game.title}</strong>
                <span>{game.description}</span>
              </span>
              <span className="game-tag">{game.tag}</span>
              <ArrowUpRight className="game-arrow" size={24} aria-hidden="true" />
            </GameLink>
          ))}
        </div>
        <Link className="sponsor-entry" to={withCampaign("/sponsor", search)} data-sponsor="treat" aria-label="打开自愿赞助页" onClick={() => trackSponsorClick("entry")}>
          <span className="sponsor-emoji" aria-hidden="true">🍦</span>
          <span className="game-copy">
            <strong>请作者吃根棒冰</strong>
            <span>自愿赞助，让乐园一直免费、无广告。</span>
          </span>
          <span className="game-tag">自愿赞助</span>
          <ArrowUpRight className="game-arrow" size={24} aria-hidden="true" />
        </Link>
      </main>

      <footer className="platform-note page-shell">
        <p>游戏进度只保存在当前浏览器。 · <Link to="/privacy">隐私说明</Link></p>
      </footer>
    </div>
  );
}
