import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Headphones,
  Home,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  Waves,
} from "lucide-react";
import type { PhonicsAudio } from "./audio";
import type { LearningTask, SessionResult, TaskResult } from "./types";
import { assetUrl } from "@/config";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type PlayScreenProps = {
  tasks: LearningTask[];
  audio: PhonicsAudio;
  muted: boolean;
  onToggleMute: () => void;
  onExit: () => void;
  onTaskResult: (result: TaskResult) => void;
  onComplete: (result: SessionResult) => void;
};

export function PlayScreen({
  tasks,
  audio,
  muted,
  onToggleMute,
  onExit,
  onTaskResult,
  onComplete,
}: PlayScreenProps) {
  const [taskIndex, setTaskIndex] = useState(0);
  const [resetNonce, setResetNonce] = useState(0);
  const [filled, setFilled] = useState<string[]>([]);
  const [activeSlot, setActiveSlot] = useState(0);
  const [wrongOptions, setWrongOptions] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<"idle" | "wrong" | "correct">("idle");
  const [hintVisible, setHintVisible] = useState(false);
  const [roundReady, setRoundReady] = useState(false);
  const [blendStep, setBlendStep] = useState(-1);
  const [blending, setBlending] = useState(false);
  const [paused, setPaused] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const task = tasks[taskIndex];
  const resultsRef = useRef<TaskResult[]>([]);
  const wrongCountsRef = useRef<number[]>([0]);
  const startedAtRef = useRef(new Date().toISOString());
  const blendRunRef = useRef(0);
  const promptRunRef = useRef(0);

  const isBlendReady = task.kind === "word" && filled.length === task.word.graphemes.length;

  useEffect(() => {
    audio.setMuted(muted);
  }, [audio, muted]);

  useEffect(() => {
    setFilled([]);
    setActiveSlot(0);
    setWrongOptions([]);
    setFeedback("idle");
    setHintVisible(false);
    setRoundReady(false);
    setBlendStep(-1);
    setBlending(false);
    setCelebrating(false);
    wrongCountsRef.current = task.kind === "word" ? task.word.graphemes.map(() => 0) : [0];
    const promptRun = ++promptRunRef.current;
    const timer = window.setTimeout(async () => {
      if (promptRun !== promptRunRef.current) return;
      if (task.kind === "sound") {
        await audio.playPhoneme(task.target);
      } else {
        await audio.playWord(task.word.word);
        if (promptRun === promptRunRef.current) {
          await audio.playPhoneme(task.word.graphemes[0]);
        }
      }
    }, 350);
    return () => {
      window.clearTimeout(timer);
      promptRunRef.current += 1;
      blendRunRef.current += 1;
      audio.cancel();
    };
    // Task identity controls the complete round reset.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task.id, resetNonce]);

  const playPrompt = () => {
    audio.prime();
    if (task.kind === "sound") void audio.playPhoneme(task.target);
    else void audio.playWord(task.word.word);
  };

  const playActivePhoneme = () => {
    audio.prime();
    if (task.kind === "sound") void audio.playPhoneme(task.target);
    else if (activeSlot < task.word.graphemes.length) {
      void audio.playPhoneme(task.word.graphemes[activeSlot]);
    }
  };

  const showHint = () => {
    setHintVisible(true);
    playActivePhoneme();
  };

  const finishTask = () => {
    let result: TaskResult;
    if (task.kind === "sound") {
      result = {
        taskId: task.id,
        display: `${task.target} ${task.phoneme}`,
        mappings: [{ grapheme: task.target, firstTry: wrongCountsRef.current[0] === 0 }],
      };
    } else {
      result = {
        taskId: task.id,
        display: task.word.word,
        mappings: task.word.graphemes.map((grapheme, index) => ({
          grapheme,
          firstTry: wrongCountsRef.current[index] === 0,
        })),
      };
    }
    resultsRef.current.push(result);
    onTaskResult(result);
    setRoundReady(true);
    setCelebrating(true);
    audio.playEffect("success");
  };

  const chooseOption = (option: string) => {
    if (roundReady || blending || paused || isBlendReady) return;
    audio.prime();
    const target = task.kind === "sound" ? task.target : task.word.graphemes[activeSlot];
    const countIndex = task.kind === "sound" ? 0 : activeSlot;

    if (option !== target) {
      wrongCountsRef.current[countIndex] += 1;
      setWrongOptions((current) => [...new Set([...current, option])]);
      setFeedback("wrong");
      if (wrongCountsRef.current[countIndex] >= 2) setHintVisible(true);
      audio.playEffect("gentle");
      window.setTimeout(() => {
        setFeedback("idle");
        void audio.playPhoneme(target);
      }, 280);
      return;
    }

    setFeedback("correct");
    setWrongOptions([]);
    audio.playEffect("select");
    if (task.kind === "sound") {
      void audio.playPhoneme(task.target);
      finishTask();
      return;
    }

    const nextFilled = [...filled, option];
    setFilled(nextFilled);
    if (nextFilled.length === task.word.graphemes.length) {
      setActiveSlot(nextFilled.length);
      void audio.playPhoneme(target);
    } else {
      const nextSlot = activeSlot + 1;
      setActiveSlot(nextSlot);
      window.setTimeout(() => {
        setFeedback("idle");
        void audio.playPhoneme(task.word.graphemes[nextSlot]);
      }, 300);
    }
  };

  const startBlend = async () => {
    if (task.kind !== "word" || blending) return;
    audio.prime();
    const run = ++blendRunRef.current;
    setBlending(true);
    for (let index = 0; index < task.word.graphemes.length; index += 1) {
      if (run !== blendRunRef.current) return;
      setBlendStep(index);
      await audio.playPhoneme(task.word.graphemes[index]);
    }
    if (run !== blendRunRef.current) return;
    setBlendStep(task.word.graphemes.length);
    await audio.playWord(task.word.word);
    if (run !== blendRunRef.current) return;
    setBlending(false);
    finishTask();
  };

  const nextTask = () => {
    if (taskIndex === tasks.length - 1) {
      onComplete({
        tasks: resultsRef.current,
        startedAt: startedAtRef.current,
        finishedAt: new Date().toISOString(),
      });
    } else {
      setTaskIndex((index) => index + 1);
    }
  };

  const restartSession = () => {
    resultsRef.current = [];
    startedAtRef.current = new Date().toISOString();
    setPaused(false);
    if (taskIndex === 0) {
      setResetNonce((value) => value + 1);
    } else {
      setTaskIndex(0);
    }
  };

  const changePaused = (open: boolean) => {
    setPaused(open);
    if (open) {
      promptRunRef.current += 1;
      blendRunRef.current += 1;
      setBlending(false);
      setBlendStep(-1);
      audio.cancel();
    }
  };


  const options = task.kind === "sound"
    ? task.options
    : activeSlot < task.word.graphemes.length
      ? task.optionsBySound[activeSlot]
      : [];
  const target = task.kind === "sound"
    ? task.target
    : activeSlot < task.word.graphemes.length
      ? task.word.graphemes[activeSlot]
      : "";

  return (
    <main className="play-screen">
      <header className="play-topbar">
        <div className="brand-lockup play-brand">
          <span className="brand-mark"><Waves size={21} /></span>
          <span>声音小岛</span>
        </div>
        <div className="round-progress" aria-label={`第 ${taskIndex + 1} 题，共 ${tasks.length} 题`}>
          <span>{taskIndex + 1} / {tasks.length}</span>
          <div className="progress-dots" aria-hidden="true">
            {tasks.map((item, index) => (
              <span key={item.id} className={index < taskIndex ? "done" : index === taskIndex ? "current" : ""} />
            ))}
          </div>
        </div>
        <div className="topbar-actions">
          <button className="icon-button" onClick={onToggleMute} aria-label={muted ? "打开声音" : "关闭声音"}>
            {muted ? <VolumeX size={21} /> : <Volume2 size={21} />}
          </button>
          <button className="icon-button" onClick={() => changePaused(true)} aria-label="暂停游戏" data-testid="pause-button">
            <Pause size={21} />
          </button>
        </div>
      </header>

      <div className="play-layout">
        <aside className={`guide-panel ${feedback === "wrong" ? "guide-thinking" : ""}`}>
          <img src={assetUrl("assets/sound-guide.png")} alt="声音向导小听" />
          <div className="guide-speech" aria-live="polite">
            {roundReady
              ? "你让声音和字母牵手啦！"
              : feedback === "wrong"
                ? "没关系，听清再试一次。"
                : hintVisible
                  ? "看看正在发光的字母。"
                  : task.kind === "sound"
                    ? "小耳朵准备好，声音要来啦！"
                    : "一个单词，可以分成几个小声音。"}
          </div>
        </aside>

        <section className="task-stage" aria-labelledby="task-heading">
          <div className="task-heading">
            <p>{task.kind === "sound" ? "声音贝壳" : "三音词小径"}</p>
            <h1 id="task-heading">
              {roundReady
                ? "这次连接完成啦"
                : isBlendReady
                  ? "最后一步：滑读检查"
                  : task.kind === "sound"
                    ? "你听到的是哪个字母音？"
                    : "听单词，把 3 个声音送回家"}
            </h1>
          </div>

          {!roundReady && (
            <div className="listen-block">
              <button className="listen-button" onClick={playPrompt} disabled={blending} aria-label={task.kind === "word" ? "再听一遍单词" : "再听一遍字母音"}>
                <span className="listen-rings" aria-hidden="true"><i /><i /><i /></span>
                <Headphones size={30} />
              </button>
              <div>
                <strong>{task.kind === "word" ? "听整个单词" : "听这个声音"}</strong>
                <span>点这里可以再听一遍</span>
              </div>
            </div>
          )}

          {task.kind === "word" && (
            <div className={`sound-boxes ${celebrating ? "boxes-complete" : ""}`} aria-label="三个声音格">
              {task.word.graphemes.map((grapheme, index) => {
                const isFilled = index < filled.length;
                const isActive = index === activeSlot && !roundReady;
                const isBlendActive = blendStep === index;
                return (
                  <button
                    key={`${task.id}-sound-${index}`}
                    className={`sound-box ${isFilled ? "filled" : ""} ${isActive ? "active" : ""} ${isBlendActive ? "blend-active" : ""}`}
                    onClick={() => void audio.playPhoneme(grapheme)}
                    disabled={index > activeSlot || blending || roundReady}
                    aria-label={isFilled ? `重听第 ${index + 1} 个音，字母 ${grapheme}` : `听第 ${index + 1} 个音`}
                    data-testid={`sound-box-${index}`}
                  >
                    <span className="box-number">{isFilled ? <Check size={17} /> : `第 ${index + 1} 音`}</span>
                    <span className="box-letter">{isFilled ? filled[index] : <Volume2 size={25} />}</span>
                    <span className="box-phoneme">{isFilled ? task.word.phonemes[index] : "点我听音"}</span>
                  </button>
                );
              })}
              {!roundReady && blendStep === task.word.graphemes.length && <span className="blend-arrow"><ArrowRight size={28} /></span>}
            </div>
          )}

          {task.kind === "sound" && !roundReady && (
            <div className={`single-sound-shell ${feedback === "wrong" ? "soft-shake" : ""}`} aria-hidden="true">
              <Waves size={42} />
              <span>一个声音</span>
            </div>
          )}

          {!roundReady && !isBlendReady && (
            <div className="letter-workspace">
              <div className="workspace-label">
                <span>{task.kind === "word" ? `第 ${activeSlot + 1} 个音，对应哪个字母？` : "选一个字母，送声音回家"}</span>
                <button className="hint-button" onClick={showHint}>
                  <Lightbulb size={18} /> 提示
                </button>
              </div>
              <div className="letter-bank">
                {options.map((option) => {
                  const wasWrong = wrongOptions.includes(option);
                  const isCorrectSelection = option === target && feedback === "correct";
                  return (
                    <button
                      key={`${task.id}-${activeSlot}-${option}`}
                      className={`letter-tile ${wasWrong ? "wrong" : ""} ${hintVisible && option === target ? "hinted" : ""} ${isCorrectSelection ? "selected" : ""}`}
                      onClick={() => chooseOption(option)}
                      disabled={wasWrong}
                      aria-label={`选择字母 ${option}`}
                      data-testid={`letter-${option}`}
                    >
                      {option}
                      {wasWrong && <span>再试试别的</span>}
                    </button>
                  );
                })}
              </div>
              <p className={`gentle-feedback ${feedback === "wrong" ? "visible" : ""}`} aria-live="polite">
                {feedback === "wrong" ? "很接近。再听一次，声音会告诉你答案。" : "点字母就可以，不需要拖动。"}
              </p>
            </div>
          )}

          {isBlendReady && !roundReady && (
            <div className="blend-workspace">
              <p>指着每个字母读声音，再连起来读成一个词。</p>
              <button className="blend-button" onClick={() => void startBlend()} disabled={blending} data-testid="blend-button">
                {blending ? <Waves size={25} /> : <Play size={24} fill="currentColor" />}
                {blending ? "跟着声音指一指…" : "滑一滑，拼成单词"}
              </button>
            </div>
          )}

          {roundReady && (
            <div className="round-success" aria-live="polite">
              {celebrating && (
                <div className="confetti" aria-hidden="true">
                  {Array.from({ length: 10 }, (_, index) => <i key={index} />)}
                </div>
              )}
              <span className="success-star"><Star size={30} fill="currentColor" /></span>
              {task.kind === "sound" ? (
                <>
                  <p className="success-mapping"><strong>{task.target}</strong><span>装的是</span><strong>{task.phoneme}</strong></p>
                  <h2>声音和字母连起来了！</h2>
                  <p><strong>{task.example.word}</strong> 里也藏着这个声音，下次再一起找。</p>
                </>
              ) : (
                <>
                  <p className="success-word"><span>{task.word.graphemes.join(" · ")}</span><ArrowRight size={23} /><strong>{task.word.word}</strong></p>
                  <h2>拼读成功，{task.word.meaning}！</h2>
                  <p>刚才每个声音，都找到了自己的字母。</p>
                </>
              )}
              <button className="next-button" onClick={nextTask} data-testid="next-task">
                {taskIndex === tasks.length - 1 ? "看看小岛变化" : "下一个小挑战"}
                <ArrowRight size={22} />
              </button>
            </div>
          )}
        </section>
      </div>

      <footer className="play-footer"><Sparkles size={16} /> 不赶时间，点声音格可以随时重听。</footer>

      <Dialog open={paused} onOpenChange={changePaused}>
        <DialogContent className="pause-dialog" showCloseButton={true}>
          <DialogHeader>
            <DialogTitle>在小岛歇一会儿</DialogTitle>
            <DialogDescription>进度已经保留，准备好再回来。</DialogDescription>
          </DialogHeader>
          <div className="pause-mascot"><img src={assetUrl("assets/sound-guide.png")} alt="" /></div>
          <div className="pause-actions">
            <button className="next-button" onClick={() => changePaused(false)}><Play size={20} fill="currentColor" /> 继续游戏</button>
            <button className="secondary-action" onClick={restartSession}><RotateCcw size={19} /> 重新开始这一组</button>
            <button className="secondary-action" onClick={onToggleMute}>{muted ? <Volume2 size={19} /> : <VolumeX size={19} />} {muted ? "打开声音" : "关闭声音"}</button>
            <button className="text-action" onClick={onExit}><Home size={18} /> 回到小岛首页</button>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
