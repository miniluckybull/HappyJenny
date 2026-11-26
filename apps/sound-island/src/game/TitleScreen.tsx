import type { LearningProgress } from "@contracts/progress";
import { BarChart3, Headphones, MousePointerClick, Play, Star, Volume2, VolumeX, Waves } from "lucide-react";
import { isMastered } from "./engine";
import { LEARNING_SEQUENCE } from "./content";
import { assetUrl } from "@/config";

type TitleScreenProps = {
  progress: LearningProgress;
  muted: boolean;
  onToggleMute: () => void;
  onStart: () => void;
  onParent: () => void;
};

export function TitleScreen({ progress, muted, onToggleMute, onStart, onParent }: TitleScreenProps) {
  const mastered = LEARNING_SEQUENCE.filter((item) => isMastered(progress, item)).length;

  return (
    <main className="title-screen">
      <div className="title-map" aria-hidden="true" />
      <header className="title-topbar">
        <div className="brand-lockup" aria-label="妞宝声音小岛">
          <span className="brand-mark"><Waves size={22} strokeWidth={2.4} /></span>
          <span>妞宝声音小岛</span>
        </div>
        <div className="topbar-actions">
          <button className="icon-button paper-button" onClick={onToggleMute} aria-label={muted ? "打开声音" : "关闭声音"}>
            {muted ? <VolumeX size={21} /> : <Volume2 size={21} />}
          </button>
          <button className="parent-button paper-button" onClick={onParent}>
            <BarChart3 size={20} />
            <span>家长观察</span>
          </button>
        </div>
      </header>

      <section className="title-content" aria-labelledby="game-title">
        <div className="title-copy">
          <p className="title-kicker">听音 · 找字母 · 拼出来</p>
          <h1 id="game-title">让每个声音，<br /><span>找到它的字母。</span></h1>
          <p className="title-intro">和小听一起收集声音贝壳。没有倒计时，也不扣星，听清楚再试一试。</p>

          <button className="primary-start" onClick={onStart}>
            <span className="start-icon"><Play size={25} fill="currentColor" /></span>
            <span>
              <strong>{progress.sessions > 0 ? "再玩 5 分钟" : "开始今天的 5 分钟"}</strong>
              <small>6 个轻松小挑战</small>
            </span>
          </button>

          <div className="title-session-note">
            <span><Star size={17} fill="currentColor" /> 已收集 {progress.stars} 颗星星</span>
            <span>{mastered} 个音形连接已稳固</span>
          </div>

          <div className="title-learning-path" aria-label="游戏学习方法">
            <div><Headphones size={22} /><span><strong>先听</strong><small>听整词</small></span></div>
            <span className="path-line" aria-hidden="true" />
            <div><MousePointerClick size={22} /><span><strong>再连</strong><small>找字母</small></span></div>
            <span className="path-line" aria-hidden="true" />
            <div><Waves size={22} /><span><strong>后拼</strong><small>拼单词</small></span></div>
          </div>
        </div>
      </section>

      <img className="title-mascot" src={assetUrl("assets/sound-guide.png")} alt="声音向导小听" />
      <p className="title-footnote">根据妞宝的表现自动安排复习 · 发音优先，无背景乐干扰</p>
    </main>
  );
}
