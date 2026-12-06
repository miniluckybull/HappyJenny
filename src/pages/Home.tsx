import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { ArrowUpRight, MessageSquare, Play, ShieldCheck, Sparkles, Star } from "lucide-react";
import { trackGameClick, trackSponsorClick } from "../lib/analytics";
import {
  readFeedbackReceipts,
  saveFeedbackReceipt,
  type FeedbackReceipt,
  type FeedbackReceipts,
} from "../lib/feedback";
import GameFeedback from "../components/GameFeedback";

interface GameInfo {
  id: string;
  title: string;
  description: string;
  tag: string;
  image: string;
  href: string;
  internal?: boolean;
  accent: string;
  highlights: string[];
  age: string;
  session: string;
  controls: string;
}

const GAMES: GameInfo[] = [
  {
    id: "new-life",
    title: "你的新生活",
    description: "先设计自己的角色，从脸型、发型到服装，有 95 种造型选择。换好衣服、写下昵称，再去三个世界跳跃冒险，把“装扮”和“闯关”连成一段完整故事。",
    tag: "换装跳跃",
    image: "./images/new-life-preview.png",
    href: "./games/new-life/index.html",
    accent: "#bc3f76",
    highlights: ["95 种造型自由搭配", "3 个跳跃世界", "装扮与进度本机保存"],
    age: "6 岁+",
    session: "15–30 分钟",
    controls: "触屏 · 键鼠",
  },
  {
    id: "space-adventure",
    title: "星际大冒险",
    description: "驾驶飞船穿过太阳系，自由选择八大行星着陆。沿途收集 24 张知识卡，也能前往 8 座幻想营地扫描、探索，把天文知识变成一场真正可以驾驶的旅行。",
    tag: "天文科普",
    image: "./images/space-adventure-preview.png",
    href: "/space-adventure",
    internal: true,
    accent: "#6558c7",
    highlights: ["八大行星自由探索", "24 张知识卡", "8 座幻想营地"],
    age: "8 岁+",
    session: "20–40 分钟",
    controls: "触屏 · 键盘",
  },
  {
    id: "exam-game",
    title: "疯狂的小九九",
    description: "在幻想校园里回答乘法题，用答题触发夸张的卡通魔法反馈。不是冷冰冰地判断对错，而是让九九乘法练习变成一段有角色、有场景的轻量冒险。",
    tag: "乘法练习",
    image: "./images/exam-game-preview.png",
    href: "./game/",
    accent: "#b85c12",
    highlights: ["幻想校园场景", "九九乘法练习", "卡通魔法反馈"],
    age: "7–9 岁",
    session: "5–15 分钟",
    controls: "鼠标 · 键盘",
  },
  {
    id: "sound-island",
    title: "妞宝声音小岛",
    description: "先听完整单词，再把声音一个个拆开，找到对应的字母并滑读成词。每组只需 5 分钟，覆盖单音与 CVC 单词练习，让“听到声音”慢慢变成“读出单词”。",
    tag: "自然拼读",
    image: "./images/sound-island-preview.webp",
    href: "./games/sound-island/index.html",
    accent: "#147d6c",
    highlights: ["单音与 CVC 单词", "听音 · 拆音 · 滑读", "每组 5 分钟"],
    age: "4–8 岁",
    session: "5 分钟一组",
    controls: "触屏 · 鼠标",
  },
  {
    id: "planet-game",
    title: "乘法小星球",
    description: "从 1–9 的口诀点读开始，再用分级闯关和一分钟快算巩固熟练度。答错的题会留下来复习，既可以跟读熟悉口诀，也可以挑战自己的口算速度。",
    tag: "口算闯关",
    image: "./images/multiplication-planet-home.png",
    href: "./planet-game/",
    accent: "#68770c",
    highlights: ["1–9 口诀点读", "分级闯关与快算", "错题集中复习"],
    age: "6–9 岁",
    session: "5–15 分钟",
    controls: "触屏 · 鼠标",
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

function PlaygroundBuddy() {
  return (
    <svg className="playground-buddy" viewBox="0 0 280 210" fill="none" aria-hidden="true" focusable="false">
      <path d="M32 62h23l-11.5-20L32 62Z" fill="#e96b62" />
      <path d="m229 39 5 12 13 1-10 8 3 13-11-7-11 7 3-13-10-8 13-1 5-12Z" fill="#ffd85e" />
      <path d="M26 157c0-12 10-22 22-22 4-12 15-20 28-20 16 0 29 11 32 26 13 0 24 9 24 21H26v-5Z" fill="#fff" />
      <path d="M190 166c0-9 7-16 16-16 3-9 11-15 21-15 12 0 22 8 24 19 10 0 17 6 17 15H190v-3Z" fill="#fff" />
      <ellipse cx="145" cy="111" rx="104" ry="34" transform="rotate(-16 145 111)" stroke="#77c9e5" strokeWidth="11" />
      <circle cx="145" cy="105" r="65" fill="#ffd85e" />
      <circle cx="124" cy="91" r="6" fill="#29385c" />
      <circle cx="166" cy="91" r="6" fill="#29385c" />
      <circle cx="122" cy="89" r="2" fill="#fff" />
      <circle cx="164" cy="89" r="2" fill="#fff" />
      <path d="M124 119c11 15 31 15 42 0" stroke="#29385c" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="108" cy="108" rx="10" ry="6" fill="#f49a91" />
      <ellipse cx="182" cy="108" rx="10" ry="6" fill="#f49a91" />
      <path d="M47 135c42 39 142 25 190-25" stroke="#4a9fd8" strokeWidth="11" strokeLinecap="round" />
      <circle cx="48" cy="135" r="9" fill="#4a9fd8" />
      <circle cx="237" cy="110" r="9" fill="#4a9fd8" />
    </svg>
  );
}

function GameCard({ game, index, search, receipt, onSubmitted }: {
  game: GameInfo;
  index: number;
  search: string;
  receipt?: FeedbackReceipt;
  onSubmitted: (game: string, rating: number) => void;
}) {
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const feedbackTriggerRef = useRef<HTMLButtonElement>(null);

  const closeFeedback = () => {
    if (feedbackSubmitting) return;
    setFeedbackOpen(false);
    window.requestAnimationFrame(() => feedbackTriggerRef.current?.focus());
  };

  return (
    <article
      className={`game-card${feedbackOpen ? " feedback-open" : ""}`}
      data-game-card={game.id}
      style={{ "--game-accent": game.accent } as CSSProperties}
    >
      <GameLink game={game} search={search}>
        <span className={`game-cover${game.id === "planet-game" ? " portrait-shot" : ""}`}>
          <img
            src={game.image}
            alt={`${game.title}游戏画面`}
            loading={index < 2 ? "eager" : "lazy"}
          />
          <span className="game-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
        </span>
        <span className="game-copy">
          <span className="game-kicker">{game.tag}</span>
          <strong>{game.title}</strong>
          <span className="game-description">{game.description}</span>
          <span className="game-highlights" aria-label="游戏特色">
            {game.highlights.map((highlight) => <span key={highlight}>{highlight}</span>)}
          </span>
        </span>
        <span className="game-meta" aria-label="游戏信息">
          <span><small>推荐年龄</small>{game.age}</span>
          <span><small>体验时长</small>{game.session}</span>
          <span><small>操作方式</small>{game.controls}</span>
        </span>
        <ArrowUpRight className="game-arrow" size={26} aria-hidden="true" />
      </GameLink>
      <div className="game-footer">
        <span className="game-free">免费 · 无广告 · 打开即玩</span>
        <button
          ref={feedbackTriggerRef}
          type="button"
          className="feedback-trigger"
          data-feedback={game.id}
          aria-expanded={feedbackOpen}
          aria-controls={`feedback-${game.id}`}
          disabled={feedbackSubmitting}
          onClick={() => { if (feedbackOpen) closeFeedback(); else setFeedbackOpen(true); }}
        >
          {receipt ? <Star size={16} fill="currentColor" aria-hidden="true" /> : <MessageSquare size={17} aria-hidden="true" />}
          {feedbackSubmitting ? "正在提交评价…" : receipt ? `已评价 ${receipt.rating} 星 · 补充建议` : "评价 / 提建议"}
        </button>
      </div>
      {feedbackOpen && (
        <GameFeedback
          gameId={game.id}
          gameTitle={game.title}
          initialRating={receipt?.rating}
          onSubmitted={(rating) => onSubmitted(game.id, rating)}
          onSubmittingChange={setFeedbackSubmitting}
          onClose={closeFeedback}
        />
      )}
    </article>
  );
}

export default function Home() {
  const { search } = useLocation();
  const [receipts, setReceipts] = useState<FeedbackReceipts>(() => readFeedbackReceipts());

  const handleSubmitted = (game: string, rating: number) => {
    const receipt = saveFeedbackReceipt(game, rating);
    setReceipts((current) => ({ ...current, [game]: receipt }));
  };

  return (
    <div className="platform-page">
      <header className="site-header page-shell">
        <a className="brand" href="./" aria-label="HappyJenny 游戏平台首页">
          <PlanetMark />
          <span><strong>HappyJenny</strong><small>妞宝的游戏乐园</small></span>
        </a>
        <Link className="sponsor-entry" to={withCampaign("/sponsor", search)} data-sponsor="treat" aria-label="自愿赞助：请作者吃根棒冰" onClick={() => trackSponsorClick("entry")}>
          <span className="sponsor-emoji" aria-hidden="true">🍦</span>
          <span className="sponsor-label-full">请作者吃根棒冰</span>
          <span className="sponsor-label-short">请吃棒冰</span>
          <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </header>

      <main className="launcher page-shell" aria-labelledby="launcher-title">
        <div className="launcher-heading">
          <div className="hero-copy">
            <span className="section-label"><Sparkles size={16} aria-hidden="true" />欢迎来到妞宝的游戏乐园</span>
            <h1 id="launcher-title">今天玩什么？</h1>
            <p>挑一个喜欢的小世界，带着好奇心出发。<br />可以换装、探索、读单词，也能挑战九九乘法！</p>
            <div className="hero-promises" aria-label="平台承诺">
              <span><Sparkles size={15} aria-hidden="true" />全部免费</span>
              <span><ShieldCheck size={15} aria-hidden="true" />没有广告</span>
              <span><Play size={14} fill="currentColor" aria-hidden="true" />打开就玩</span>
            </div>
          </div>
          <div className="hero-art">
            <PlaygroundBuddy />
            <span>今天也要玩得开心！</span>
          </div>
        </div>
        <div className="game-list">
          {GAMES.map((game, index) => (
            <GameCard
              game={game}
              index={index}
              key={game.id}
              search={search}
              receipt={receipts[game.id]}
              onSubmitted={handleSubmitted}
            />
          ))}
        </div>
      </main>

      <footer className="platform-note page-shell">
        <p>游戏进度保存在当前浏览器，评价仅作为匿名建议发送给作者。 · <Link to="/privacy">隐私说明</Link></p>
      </footer>
    </div>
  );
}
