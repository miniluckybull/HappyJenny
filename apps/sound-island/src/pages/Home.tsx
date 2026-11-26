import { useEffect, useState } from "react";
import { PhonicsAudio } from "@/game/audio";
import { applyTaskResult, buildSession, completeSession } from "@/game/engine";
import { ParentDashboard } from "@/game/ParentDashboard";
import { PlayScreen } from "@/game/PlayScreen";
import { ResultScreen } from "@/game/ResultScreen";
import { TitleScreen } from "@/game/TitleScreen";
import type { LearningTask, SessionResult, TaskResult } from "@/game/types";
import { useProgress } from "@/game/useProgress";

type Screen = "title" | "play" | "result" | "parent";

export default function Home() {
  const [screen, setScreen] = useState<Screen>("title");
  const [returnScreen, setReturnScreen] = useState<"title" | "result">("title");
  const [tasks, setTasks] = useState<LearningTask[]>([]);
  const [sessionKey, setSessionKey] = useState(0);
  const [result, setResult] = useState<SessionResult | null>(null);
  const [muted, setMuted] = useState(() => window.localStorage.getItem("sound-island-muted") === "true");
  const [audio] = useState(() => new PhonicsAudio());
  const { progress, updateProgress, resetProgress, syncState } = useProgress();

  useEffect(() => {
    audio.setMuted(muted);
    return () => audio.cancel();
  }, [audio, muted]);

  const toggleMute = () => {
    setMuted((current) => {
      const next = !current;
      try {
        window.localStorage.setItem("sound-island-muted", String(next));
      } catch {
        // The setting still works for the current visit.
      }
      if (!next) audio.prime();
      return next;
    });
  };

  const startSession = () => {
    audio.prime();
    setTasks(buildSession(progress));
    setSessionKey((key) => key + 1);
    setScreen("play");
  };

  const recordTask = (taskResult: TaskResult) => {
    updateProgress((current) => applyTaskResult(current, taskResult));
  };

  const finishSession = (sessionResult: SessionResult) => {
    const words = sessionResult.tasks.flatMap((taskResult) => {
      const task = tasks.find((item) => item.id === taskResult.taskId);
      return task?.kind === "word" ? [task.word.word] : [];
    });
    updateProgress((current) => completeSession(current, words));
    setResult(sessionResult);
    setScreen("result");
  };

  const openParent = () => {
    setReturnScreen(screen === "result" && result ? "result" : "title");
    setScreen("parent");
  };

  if (screen === "play") {
    return (
      <PlayScreen
        key={sessionKey}
        tasks={tasks}
        audio={audio}
        muted={muted}
        onToggleMute={toggleMute}
        onExit={() => { audio.cancel(); setScreen("title"); }}
        onTaskResult={recordTask}
        onComplete={finishSession}
      />
    );
  }

  if (screen === "result" && result) {
    return (
      <ResultScreen
        result={result}
        progress={progress}
        onPlayAgain={startSession}
        onHome={() => setScreen("title")}
        onParent={openParent}
      />
    );
  }

  if (screen === "parent") {
    return (
      <ParentDashboard
        progress={progress}
        syncState={syncState}
        onBack={() => setScreen(returnScreen)}
        onStart={startSession}
        onReset={resetProgress}
      />
    );
  }

  return (
    <TitleScreen
      progress={progress}
      muted={muted}
      onToggleMute={toggleMute}
      onStart={startSession}
      onParent={openParent}
    />
  );
}
