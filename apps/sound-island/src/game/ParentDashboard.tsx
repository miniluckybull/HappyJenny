import { useState } from "react";
import type { LearningProgress } from "@contracts/progress";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Cloud,
  CloudOff,
  Headphones,
  Lightbulb,
  LoaderCircle,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Waves,
} from "lucide-react";
import { LEARNING_SEQUENCE, PHONEMES } from "./content";
import { accuracyFor, isMastered } from "./engine";
import type { SyncState } from "./types";
import { CLOUD_SYNC_ENABLED } from "@/config";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type ParentDashboardProps = {
  progress: LearningProgress;
  syncState: SyncState;
  onBack: () => void;
  onStart: () => void;
  onReset: () => void;
};

const syncLabels: Record<SyncState, string> = {
  loading: "正在读取学习档案",
  syncing: "正在保存学习记录",
  saved: "学习记录已保存",
  local: CLOUD_SYNC_ENABLED ? "已保存在本机，联网后再同步" : "学习记录已保存在本机",
};

export function ParentDashboard({ progress, syncState, onBack, onStart, onReset }: ParentDashboardProps) {
  const [tab, setTab] = useState<"observe" | "method">("observe");
  const [confirmReset, setConfirmReset] = useState(false);
  const mastered = LEARNING_SEQUENCE.filter((item) => isMastered(progress, item)).length;
  const accuracy = progress.totalMappings
    ? Math.round((progress.firstTryMappings / progress.totalMappings) * 100)
    : 0;
  const introduced = LEARNING_SEQUENCE.filter((item) => progress.graphemes[item]?.seen);
  const review = [...introduced]
    .sort((a, b) => {
      const aNeedsPractice = progress.graphemes[a].seen < 4 ? -0.5 : 0;
      const bNeedsPractice = progress.graphemes[b].seen < 4 ? -0.5 : 0;
      return accuracyFor(progress, a) + aNeedsPractice - accuracyFor(progress, b) - bNeedsPractice;
    })
    .slice(0, 3);

  return (
    <main className="parent-screen">
      <header className="parent-topbar">
        <button className="back-button" onClick={onBack}><ArrowLeft size={20} /> 返回小岛</button>
        <div className="brand-lockup"><span className="brand-mark"><Waves size={21} /></span><span>妞宝声音小岛</span></div>
        <button className="reset-link" onClick={() => setConfirmReset(true)}><RotateCcw size={17} /> 重置记录</button>
      </header>

      <div className="parent-container">
        <section className="parent-heading">
          <div>
            <p>家长观察</p>
            <h1>看见连接，<br />不只是看见对错。</h1>
          </div>
          <p>这里记录“听到声音能否找到字母”的表现。一次对应成功率只用于安排复习，不作为给孩子贴标签的分数。</p>
        </section>

        <div className={`sync-banner ${syncState === "local" ? "offline" : ""}`}>
          {syncState === "loading" || syncState === "syncing" ? <LoaderCircle size={18} className="spin" /> : syncState === "saved" ? <Cloud size={18} /> : <CloudOff size={18} />}
          <span>{syncLabels[syncState]}</span>
          <small>{CLOUD_SYNC_ENABLED ? "同一浏览器自动接续；换设备不会自动同步身份。" : "同一浏览器自动接续；静态版本不上传学习记录。"}</small>
        </div>

        <section className="parent-metrics" aria-label="学习概览">
          <div><span>完成小组</span><strong>{progress.sessions}<small>组</small></strong><p>每组约 5 分钟</p></div>
          <div><span>音形连接</span><strong>{mastered}<small>个稳固</small></strong><p>至少练 4 次且较稳定</p></div>
          <div><span>一次对应成功</span><strong>{progress.totalMappings ? `${accuracy}%` : "—"}</strong><p>共 {progress.totalMappings} 次主动对应</p></div>
          <div><span>收集星星</span><strong>{progress.stars}<small>颗</small></strong><p>完成即获得，不扣星</p></div>
        </section>

        <div className="parent-tabs" role="tablist" aria-label="家长页面内容">
          <button role="tab" aria-selected={tab === "observe"} className={tab === "observe" ? "active" : ""} onClick={() => setTab("observe")}><Sparkles size={19} /> 学习观察</button>
          <button role="tab" aria-selected={tab === "method"} className={tab === "method" ? "active" : ""} onClick={() => setTab("method")}><BookOpen size={19} /> 方法与陪练</button>
        </div>

        {tab === "observe" ? (
          <div className="observe-layout">
            <section className="review-section">
              <div className="section-heading"><div><p>接下来</p><h2>优先复习这 3 个连接</h2></div><Lightbulb size={25} /></div>
              {review.length ? (
                <div className="review-list">
                  {review.map((sound, index) => {
                    const item = progress.graphemes[sound];
                    const soundAccuracy = Math.round(accuracyFor(progress, sound) * 100);
                    return (
                      <div className="review-row" key={sound}>
                        <span className="review-rank">0{index + 1}</span>
                        <span className="review-letter">{sound}</span>
                        <div><strong>{PHONEMES[sound]}</strong><p>{item.seen < 4 ? `再积累 ${4 - item.seen} 次有效练习` : `一次对应成功 ${soundAccuracy}%`}</p></div>
                        <span className="review-action">{item.seen < 4 ? "先多见几次" : soundAccuracy < 75 ? "放慢听音" : "继续保持"}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="parent-empty">
                  <Headphones size={31} />
                  <h3>第一组完成后，这里会出现复习建议</h3>
                  <p>先从 m、a 和简单三音词开始，不需要提前测试。</p>
                  <button className="next-button" onClick={onStart}><Play size={20} fill="currentColor" /> 开始第一组</button>
                </div>
              )}
              <div className="recent-words">
                <h3>最近拼过的词</h3>
                {progress.recentWords.length ? <div>{progress.recentWords.map((word) => <span key={word}>{word}</span>)}</div> : <p>完成单词关后会显示在这里。</p>}
              </div>
            </section>

            <section className="skill-section">
              <div className="section-heading"><div><p>音形地图</p><h2>每个声音练得怎么样</h2></div><Star size={24} /></div>
              <div className="skill-grid">
                {LEARNING_SEQUENCE.map((sound) => {
                  const item = progress.graphemes[sound];
                  const percent = item?.seen ? Math.round((item.firstTry / item.seen) * 100) : 0;
                  const stable = isMastered(progress, sound);
                  return (
                    <div className="skill-row" key={sound}>
                      <span className="skill-letter">{sound}</span>
                      <span className="skill-phoneme">{PHONEMES[sound]}</span>
                      <div className="skill-track" aria-label={item ? `一次对应成功 ${percent}%` : "尚未练习"}><span style={{ width: `${percent}%` }} /></div>
                      <span className={`skill-status ${stable ? "stable" : ""}`}>{stable ? <CheckCircle2 size={16} /> : null}{item ? (stable ? "稳固" : `${item.seen} 次`) : "未练"}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : (
          <div className="method-layout">
            <section className="method-main">
              <p className="method-lead">妞宝已经认识单词的发音，当前要补的不是更多跟读，而是把听到的每个音，和负责记录它的字母或字母组合连起来。</p>
              <div className="method-steps">
                <article>
                  <span><Headphones size={23} /></span>
                  <div><h2>先听整个词，再拆成声音</h2><p>例如 map，不只重复 map，而是注意 /m/、/æ/、/p/ 三个音。先把“单词是一串声音”听清楚。</p></div>
                </article>
                <article>
                  <span><Waves size={23} /></span>
                  <div><h2>一个声音，占一个声音格</h2><p>格子数对应声音数，不机械对应字母数。以后遇到 sh、ch 这样的组合，也会把它们放在同一个格子。</p></div>
                </article>
                <article>
                  <span><Lightbulb size={23} /></span>
                  <div><h2>主动选出字母，而不是看答案抄写</h2><p>孩子每选一个字母，都会立即听到它对应的音。答错只排除选项并增加提示，不打断游戏。</p></div>
                </article>
                <article>
                  <span><CheckCircle2 size={23} /></span>
                  <div><h2>最后反向滑读，检查整个单词</h2><p>再看一遍字母、逐个读音、合成单词，完成“听音写字母”和“看字母读音”的双向检查。</p></div>
                </article>
              </div>
            </section>

            <aside className="method-aside">
              <section>
                <p>在家这样陪</p>
                <h2>每次 5 分钟，少说“记”，多说“听”。</h2>
                <ul>
                  <li>答错时说：“再听听这个音。”不要只报字母名。</li>
                  <li>可以用手指依次点桌面 3 下，替代屏幕里的声音格。</li>
                  <li>同一个连接在不同日子短练几次，比一次刷很多题更合适。</li>
                  <li>若持续听不出单词里有几个音，先只做拆音游戏，再加入字母。</li>
                </ul>
              </section>
              <section className="evidence-section">
                <p>方法依据</p>
                <h2>采用的练习，而不是堆叠游戏奖励</h2>
                <a href="https://www1.nichd.nih.gov/publications/pubs/nrp/documents/report.pdf" target="_blank" rel="noreferrer">National Reading Panel：语音意识与系统自然拼读研究 <ArrowUpRight size={17} /></a>
                <a href="https://www.readingrockets.org/classroom/classroom-strategies/elkonin-boxes" target="_blank" rel="noreferrer">Reading Rockets：Elkonin 声音格与音形对应 <ArrowUpRight size={17} /></a>
                <a href="https://nexus.aimpa.org/lesson-toolkits/phoneme-grapheme-mapping" target="_blank" rel="noreferrer">AIM Nexus：听词、拆音、写字母、拼读检查流程 <ArrowUpRight size={17} /></a>
              </section>
              <section className="privacy-note">
                <p>学习记录</p>
                <p>{CLOUD_SYNC_ENABLED
                  ? "只保存练习表现，不收集孩子姓名、录音或照片。记录保存在本机并尝试同步到当前网站档案；清除浏览器数据后可能无法找回本机身份。"
                  : "只保存练习表现，不收集孩子姓名、录音或照片。静态版本仅保存在当前浏览器；清除浏览器数据或更换设备后无法找回。"}</p>
              </section>
            </aside>
          </div>
        )}
      </div>

      <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
        <DialogContent className="reset-dialog">
          <DialogHeader>
            <DialogTitle>要清空妞宝的学习记录吗？</DialogTitle>
            <DialogDescription>星星、练习次数和复习建议都会回到初始状态。这个操作无法撤销。</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button className="secondary-action" onClick={() => setConfirmReset(false)}>保留记录</button>
            <button className="danger-action" onClick={() => { onReset(); setConfirmReset(false); }}>确认清空</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
