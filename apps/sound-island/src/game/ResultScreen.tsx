import type { LearningProgress } from "@contracts/progress";
import { ArrowRight, BarChart3, Home, RotateCcw, Star } from "lucide-react";
import { PHONEMES } from "./content";
import type { SessionResult } from "./types";
import { assetUrl } from "@/config";

type ResultScreenProps = {
  result: SessionResult;
  progress: LearningProgress;
  onPlayAgain: () => void;
  onHome: () => void;
  onParent: () => void;
};

export function ResultScreen({ result, progress, onPlayAgain, onHome, onParent }: ResultScreenProps) {
  const sounds = [...new Set(result.tasks.flatMap((task) => task.mappings.map((mapping) => mapping.grapheme)))];
  const words = result.tasks.filter((task) => task.display.includes(" ") === false && task.display.length > 1);

  return (
    <main className="result-screen">
      <div className="result-map" aria-hidden="true" />
      <section className="result-panel" aria-labelledby="result-heading">
        <div className="result-stars" aria-label={`获得 ${result.tasks.length} 颗星星`}>
          {result.tasks.map((task, index) => (
            <Star key={task.taskId} size={index === 2 || index === 3 ? 31 : 25} fill="currentColor" style={{ transform: `rotate(${(index - 2.5) * 7}deg)` }} />
          ))}
        </div>
        <p className="result-kicker">今天的小岛更亮了</p>
        <h1 id="result-heading">每一个声音，<br />都找到了字母朋友。</h1>
        <p className="result-summary">完成 {result.tasks.length} 个挑战，收集 {result.tasks.length} 颗新星。妞宝一共已经收集 {progress.stars} 颗星星。</p>

        <div className="result-learning">
          <div>
            <h2>今天连上的声音</h2>
            <div className="sound-chip-list">
              {sounds.map((sound) => <span key={sound}><strong>{sound}</strong> {PHONEMES[sound]}</span>)}
            </div>
          </div>
          <div>
            <h2>拼出来的单词</h2>
            <div className="word-chip-list">
              {words.map((task) => <span key={task.taskId}>{task.display}</span>)}
            </div>
          </div>
        </div>

        <button className="next-button result-primary" onClick={onPlayAgain}>
          <RotateCcw size={21} /> 再玩一组 <ArrowRight size={21} />
        </button>
        <div className="result-secondary-actions">
          <button onClick={onHome}><Home size={19} /> 回小岛</button>
          <button onClick={onParent}><BarChart3 size={19} /> 看看学习观察</button>
        </div>
      </section>
      <img className="result-mascot" src={assetUrl("assets/sound-guide.png")} alt="小听为妞宝鼓掌" />
    </main>
  );
}
