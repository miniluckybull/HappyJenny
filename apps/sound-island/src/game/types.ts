import type { LearningProgress } from "@contracts/progress";

export type Grapheme = string;

export type WordContent = {
  id: string;
  word: string;
  graphemes: Grapheme[];
  phonemes: string[];
  meaning: string;
};

export type SoundTask = {
  id: string;
  kind: "sound";
  target: Grapheme;
  phoneme: string;
  example: WordContent;
  options: Grapheme[];
};

export type WordTask = {
  id: string;
  kind: "word";
  word: WordContent;
  optionsBySound: Grapheme[][];
};

export type LearningTask = SoundTask | WordTask;

export type MappingResult = {
  grapheme: Grapheme;
  firstTry: boolean;
};

export type TaskResult = {
  taskId: string;
  display: string;
  mappings: MappingResult[];
};

export type SessionResult = {
  tasks: TaskResult[];
  startedAt: string;
  finishedAt: string;
};

export type SyncState = "loading" | "syncing" | "saved" | "local";

export type ProgressUpdater = (
  updater: (current: LearningProgress) => LearningProgress,
) => void;
