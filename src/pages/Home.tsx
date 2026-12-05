import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { ArrowUpRight, MessageSquare, Star } from "lucide-react";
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
    accent: "#ff8fbd",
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
    accent: "#8d89ff",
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
    accent: "#ffad5c",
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
    accent: "#63dbc5",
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
    accent: "#d4df47",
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
          <div>
            <span className="section-label">PLAY · CREATE · GROW</span>
            <h1 id="launcher-title">今天玩什么？</h1>
          </div>
          <p>五段不同的冒险，随时打开，随心暂停。<br />先看看玩法，再挑一个喜欢的世界出发。</p>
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
