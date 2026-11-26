import type { Grapheme, WordContent } from "./types";

export const PHONEMES: Record<string, string> = {
  a: "/æ/", b: "/b/", c: "/k/", d: "/d/", e: "/ɛ/", f: "/f/",
  g: "/g/", h: "/h/", i: "/ɪ/", j: "/dʒ/", k: "/k/", l: "/l/",
  m: "/m/", n: "/n/", o: "/ɑ/", p: "/p/", q: "/kw/", r: "/r/",
  s: "/s/", t: "/t/", u: "/ʌ/", v: "/v/", w: "/w/", x: "/ks/",
  y: "/y/", z: "/z/",
};

export const SPEECH_CUES: Record<string, string> = {
  a: "a as in apple", b: "buh", c: "kuh", d: "duh", e: "eh",
  f: "fff", g: "guh", h: "huh", i: "i as in igloo", j: "juh",
  k: "kuh", l: "lll", m: "mmm", n: "nnn", o: "o as in octopus",
  p: "puh", q: "kwuh", r: "rrr", s: "sss", t: "tuh", u: "u as in umbrella",
  v: "vvv", w: "wuh", x: "ks", y: "yuh", z: "zzz",
};

export const LEARNING_SEQUENCE = [
  "m", "s", "a", "t", "p", "n", "i", "d", "g", "o", "c", "e", "u", "b", "f", "l", "h",
];

const DISTRACTORS: Record<string, Grapheme[]> = {
  a: ["e", "i", "o"], b: ["d", "p", "m"], c: ["k", "s", "t"],
  d: ["b", "t", "p"], e: ["a", "i", "u"], f: ["s", "v", "p"],
  g: ["j", "d", "c"], h: ["n", "l", "t"], i: ["e", "a", "l"],
  j: ["g", "d", "y"], k: ["c", "t", "p"], l: ["i", "r", "n"],
  m: ["n", "s", "t"], n: ["m", "p", "t"], o: ["a", "u", "e"],
  p: ["t", "b", "m"], q: ["k", "c", "w"], r: ["l", "n", "w"],
  s: ["m", "c", "f"], t: ["p", "d", "s"], u: ["a", "o", "e"],
  v: ["f", "w", "b"], w: ["v", "m", "n"], x: ["s", "k", "z"],
  y: ["i", "j", "v"], z: ["s", "x", "c"],
};

export const WORDS: WordContent[] = [
  { id: "map", word: "map", graphemes: ["m", "a", "p"], phonemes: ["/m/", "/æ/", "/p/"], meaning: "地图" },
  { id: "mat", word: "mat", graphemes: ["m", "a", "t"], phonemes: ["/m/", "/æ/", "/t/"], meaning: "小垫子" },
  { id: "sat", word: "sat", graphemes: ["s", "a", "t"], phonemes: ["/s/", "/æ/", "/t/"], meaning: "坐下了" },
  { id: "pat", word: "pat", graphemes: ["p", "a", "t"], phonemes: ["/p/", "/æ/", "/t/"], meaning: "轻拍" },
  { id: "tap", word: "tap", graphemes: ["t", "a", "p"], phonemes: ["/t/", "/æ/", "/p/"], meaning: "轻敲" },
  { id: "nap", word: "nap", graphemes: ["n", "a", "p"], phonemes: ["/n/", "/æ/", "/p/"], meaning: "小睡" },
  { id: "pin", word: "pin", graphemes: ["p", "i", "n"], phonemes: ["/p/", "/ɪ/", "/n/"], meaning: "别针" },
  { id: "sit", word: "sit", graphemes: ["s", "i", "t"], phonemes: ["/s/", "/ɪ/", "/t/"], meaning: "坐下" },
  { id: "tip", word: "tip", graphemes: ["t", "i", "p"], phonemes: ["/t/", "/ɪ/", "/p/"], meaning: "尖端" },
  { id: "pig", word: "pig", graphemes: ["p", "i", "g"], phonemes: ["/p/", "/ɪ/", "/g/"], meaning: "小猪" },
  { id: "sun", word: "sun", graphemes: ["s", "u", "n"], phonemes: ["/s/", "/ʌ/", "/n/"], meaning: "太阳" },
  { id: "nut", word: "nut", graphemes: ["n", "u", "t"], phonemes: ["/n/", "/ʌ/", "/t/"], meaning: "坚果" },
  { id: "cup", word: "cup", graphemes: ["c", "u", "p"], phonemes: ["/k/", "/ʌ/", "/p/"], meaning: "杯子" },
  { id: "bus", word: "bus", graphemes: ["b", "u", "s"], phonemes: ["/b/", "/ʌ/", "/s/"], meaning: "公交车" },
  { id: "hot", word: "hot", graphemes: ["h", "o", "t"], phonemes: ["/h/", "/ɑ/", "/t/"], meaning: "热的" },
  { id: "pot", word: "pot", graphemes: ["p", "o", "t"], phonemes: ["/p/", "/ɑ/", "/t/"], meaning: "锅" },
  { id: "top", word: "top", graphemes: ["t", "o", "p"], phonemes: ["/t/", "/ɑ/", "/p/"], meaning: "顶部" },
  { id: "hen", word: "hen", graphemes: ["h", "e", "n"], phonemes: ["/h/", "/ɛ/", "/n/"], meaning: "母鸡" },
  { id: "pen", word: "pen", graphemes: ["p", "e", "n"], phonemes: ["/p/", "/ɛ/", "/n/"], meaning: "钢笔" },
  { id: "bed", word: "bed", graphemes: ["b", "e", "d"], phonemes: ["/b/", "/ɛ/", "/d/"], meaning: "床" },
];

export function getWord(id: string): WordContent {
  return WORDS.find((word) => word.id === id) ?? WORDS[0];
}

export function getOptions(grapheme: Grapheme, shift = 0, count = 4): Grapheme[] {
  const distractors = DISTRACTORS[grapheme] ?? ["m", "s", "a"];
  const all = [grapheme, ...distractors].slice(0, Math.max(3, count));
  const offset = shift % all.length;
  return [...all.slice(offset), ...all.slice(0, offset)];
}
