export const FEEDBACK_TOPICS = [
  { id: "gameplay", label: "玩法与关卡" },
  { id: "controls", label: "操作体验" },
  { id: "visual-audio", label: "画面与声音" },
  { id: "learning", label: "学习内容" },
  { id: "new-content", label: "想要新内容" },
] as const;

export type FeedbackTopic = (typeof FEEDBACK_TOPICS)[number]["id"];

export interface FeedbackReceipt {
  rating: number;
  submittedAt: string;
}

export type FeedbackReceipts = Record<string, FeedbackReceipt>;

export class FeedbackSubmitError extends Error {
  constructor(public readonly reason: "offline" | "rate-limit" | "server") {
    super(reason);
    this.name = "FeedbackSubmitError";
  }
}

const STORAGE_KEY = "happyjenny-feedback-receipts-v1";
const browserIsOffline = (): boolean => navigator.onLine === false;

export function readFeedbackReceipts(): FeedbackReceipts {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).flatMap(([game, value]) => {
      if (!value || typeof value !== "object") return [];
      const candidate = value as Partial<FeedbackReceipt>;
      if (!Number.isInteger(candidate.rating) || Number(candidate.rating) < 1 || Number(candidate.rating) > 5) return [];
      if (typeof candidate.submittedAt !== "string") return [];
      return [[game, { rating: Number(candidate.rating), submittedAt: candidate.submittedAt }]];
    }));
  } catch {
    return {};
  }
}

export function saveFeedbackReceipt(game: string, rating: number): FeedbackReceipt {
  const receipt = { rating, submittedAt: new Date().toISOString() };
  try {
    const receipts = { ...readFeedbackReceipts(), [game]: receipt };
    // Only the rating and submission time stay on this device; comment text is never persisted here.
    localStorage.setItem(STORAGE_KEY, JSON.stringify(receipts));
  } catch {
    // A blocked or full localStorage must not undo a successful server submission.
  }
  return receipt;
}

export async function submitGameFeedback(input: {
  game: string;
  rating: number;
  topics: FeedbackTopic[];
  message: string;
}): Promise<void> {
  if (browserIsOffline()) throw new FeedbackSubmitError("offline");

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 12_000);
  try {
    // Unlike passive analytics, this request is sent only after an explicit form submission.
    const response = await fetch("/api/e", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        e: "game_feedback",
        g: input.game,
        rating: input.rating,
        topics: input.topics,
        message: input.message.trim(),
      }),
      signal: controller.signal,
    });
    if (response.status === 429) throw new FeedbackSubmitError("rate-limit");
    if (!response.ok) throw new FeedbackSubmitError("server");
  } catch (error) {
    if (error instanceof FeedbackSubmitError) throw error;
    if (browserIsOffline()) throw new FeedbackSubmitError("offline");
    throw new FeedbackSubmitError("server");
  } finally {
    window.clearTimeout(timeout);
  }
}
