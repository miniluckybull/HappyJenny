import { describe, expect, it } from "vitest";
import { WORDS } from "./content";
import { applyTaskResult, buildSession, createDefaultProgress, isMastered } from "./engine";

const firstWord = WORDS[0];

describe("phonics content", () => {
  it("keeps every beginner word at three ordered sounds", () => {
    for (const word of WORDS) {
      expect(word.graphemes).toHaveLength(3);
      expect(word.phonemes).toHaveLength(3);
      expect(word.graphemes.join("")).toBe(word.word);
    }
  });

  it("builds a six-task session with two sounds and four words", () => {
    const tasks = buildSession(createDefaultProgress());
    expect(tasks).toHaveLength(6);
    expect(tasks.filter((task) => task.kind === "sound")).toHaveLength(2);
    expect(tasks.filter((task) => task.kind === "word")).toHaveLength(4);
    expect(new Set(tasks.map((task) => task.id)).size).toBe(6);
  });

  it("always includes the correct grapheme among unique options", () => {
    const tasks = buildSession(createDefaultProgress());
    for (const task of tasks) {
      if (task.kind === "sound") {
        expect(task.options).toContain(task.target);
        expect(new Set(task.options).size).toBe(task.options.length);
      } else {
        task.optionsBySound.forEach((options, index) => {
          expect(options).toContain(task.word.graphemes[index]);
          expect(new Set(options).size).toBe(options.length);
        });
      }
    }
  });
});

describe("learning progress", () => {
  it("records each sound mapping without punishing mistakes", () => {
    const initial = createDefaultProgress();
    const next = applyTaskResult(initial, {
      taskId: "practice-map",
      display: firstWord.word,
      mappings: firstWord.graphemes.map((grapheme, index) => ({ grapheme, firstTry: index !== 1 })),
    });
    expect(next.stars).toBe(1);
    expect(next.totalMappings).toBe(3);
    expect(next.firstTryMappings).toBe(2);
    expect(next.graphemes.m.seen).toBe(1);
    expect(next.graphemes.a.streak).toBe(0);
    expect(next.graphemes.p.streak).toBe(1);
  });

  it("marks a connection stable only after repeated accurate practice", () => {
    let progress = createDefaultProgress();
    for (let index = 0; index < 4; index += 1) {
      progress = applyTaskResult(progress, {
        taskId: `m-${index}`,
        display: "m /m/",
        mappings: [{ grapheme: "m", firstTry: true }],
      });
    }
    expect(isMastered(progress, "m")).toBe(true);
    expect(buildSession(progress)).toHaveLength(6);
  });
});
