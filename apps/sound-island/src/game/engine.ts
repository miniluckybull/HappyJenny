import type { GraphemeProgress, LearningProgress } from "@contracts/progress";
import { getOptions, getWord, LEARNING_SEQUENCE, PHONEMES, WORDS } from "./content";
import type { LearningTask, TaskResult, WordContent } from "./types";

export function createDefaultProgress(): LearningProgress {
  return {
    version: 1,
    nickname: "妞宝",
    stars: 0,
    sessions: 0,
    totalMappings: 0,
    firstTryMappings: 0,
    graphemes: {},
    recentWords: [],
    updatedAt: new Date().toISOString(),
  };
}

export function applyTaskResult(
  current: LearningProgress,
  result: TaskResult,
): LearningProgress {
  const now = new Date().toISOString();
  const graphemes = { ...current.graphemes };
  let firstTryMappings = current.firstTryMappings;

  for (const mapping of result.mappings) {
    const previous: GraphemeProgress = graphemes[mapping.grapheme] ?? {
      seen: 0,
      firstTry: 0,
      streak: 0,
      lastSeen: now,
    };
    graphemes[mapping.grapheme] = {
      seen: previous.seen + 1,
      firstTry: previous.firstTry + (mapping.firstTry ? 1 : 0),
      streak: mapping.firstTry ? previous.streak + 1 : 0,
      lastSeen: now,
    };
    if (mapping.firstTry) firstTryMappings += 1;
  }

  return {
    ...current,
    stars: current.stars + 1,
    totalMappings: current.totalMappings + result.mappings.length,
    firstTryMappings,
    graphemes,
    updatedAt: now,
  };
}

export function completeSession(
  current: LearningProgress,
  words: string[],
): LearningProgress {
  const uniqueRecent = [...new Set([...words.slice().reverse(), ...current.recentWords])];
  return {
    ...current,
    sessions: current.sessions + 1,
    recentWords: uniqueRecent.slice(0, 12),
    updatedAt: new Date().toISOString(),
  };
}

export function accuracyFor(progress: LearningProgress, grapheme: string): number {
  const item = progress.graphemes[grapheme];
  if (!item || item.seen === 0) return 0;
  return item.firstTry / item.seen;
}

export function isMastered(progress: LearningProgress, grapheme: string): boolean {
  const item = progress.graphemes[grapheme];
  return Boolean(item && item.seen >= 4 && item.firstTry / item.seen >= 0.75);
}

function soundTask(grapheme: string, id: string, shift: number): LearningTask {
  const example = WORDS.find((word) => word.graphemes.includes(grapheme)) ?? WORDS[0];
  return {
    id,
    kind: "sound",
    target: grapheme,
    phoneme: PHONEMES[grapheme],
    example,
    options: getOptions(grapheme, shift, 3),
  };
}

function wordTask(word: WordContent, id: string, shift: number): LearningTask {
  return {
    id,
    kind: "word",
    word,
    optionsBySound: word.graphemes.map((grapheme, index) =>
      getOptions(grapheme, shift + index, 4),
    ),
  };
}

export function buildSession(progress: LearningProgress): LearningTask[] {
  const sessionNumber = progress.sessions + 1;
  if (progress.totalMappings === 0) {
    return [
      soundTask("m", `s${sessionNumber}-0`, sessionNumber),
      soundTask("a", `s${sessionNumber}-1`, sessionNumber + 1),
      ...["map", "mat", "pin", "sun"].map((id, index) =>
        wordTask(getWord(id), `s${sessionNumber}-${index + 2}`, sessionNumber + index),
      ),
    ];
  }

  const weakSounds = [...LEARNING_SEQUENCE].sort((a, b) => {
    const itemA = progress.graphemes[a];
    const itemB = progress.graphemes[b];
    const scoreA = itemA?.seen ? itemA.firstTry / itemA.seen : -0.2;
    const scoreB = itemB?.seen ? itemB.firstTry / itemB.seen : -0.2;
    return scoreA - scoreB || LEARNING_SEQUENCE.indexOf(a) - LEARNING_SEQUENCE.indexOf(b);
  });

  const scoredWords = [...WORDS].sort((a, b) => {
    const score = (word: WordContent) =>
      word.graphemes.reduce((total, grapheme) => {
        const item = progress.graphemes[grapheme];
        return total + (item?.seen ? item.firstTry / item.seen : 0.3);
      }, 0) / word.graphemes.length;
    return score(a) - score(b) || WORDS.indexOf(a) - WORDS.indexOf(b);
  });

  const wordOffset = (sessionNumber * 3) % Math.min(6, scoredWords.length);
  const rotatedWords = [...scoredWords.slice(wordOffset), ...scoredWords.slice(0, wordOffset)];

  return [
    soundTask(weakSounds[0], `s${sessionNumber}-0`, sessionNumber),
    soundTask(weakSounds[1], `s${sessionNumber}-1`, sessionNumber + 1),
    ...rotatedWords.slice(0, 4).map((word, index) =>
      wordTask(word, `s${sessionNumber}-${index + 2}`, sessionNumber + index),
    ),
  ];
}
