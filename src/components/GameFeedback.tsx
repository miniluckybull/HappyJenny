import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, LoaderCircle, LockKeyhole, Send, Star, X } from "lucide-react";
import {
  FEEDBACK_TOPICS,
  FeedbackSubmitError,
  submitGameFeedback,
  type FeedbackTopic,
} from "../lib/feedback";

interface GameFeedbackProps {
  gameId: string;
  gameTitle: string;
  initialRating?: number;
  onSubmitted: (rating: number) => void;
  onSubmittingChange: (submitting: boolean) => void;
  onClose: () => void;
}

const RATINGS = [1, 2, 3, 4, 5];

export default function GameFeedback({ gameId, gameTitle, initialRating = 0, onSubmitted, onSubmittingChange, onClose }: GameFeedbackProps) {
  const [rating, setRating] = useState(initialRating);
  const [topics, setTopics] = useState<FeedbackTopic[]>([]);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const successRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!success) return;
    const frame = window.requestAnimationFrame(() => successRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [success]);

  const toggleTopic = (topic: FeedbackTopic) => {
    setError("");
    setTopics((current) => {
      if (current.includes(topic)) return current.filter((item) => item !== topic);
      if (current.length >= 3) {
        setError("改进方向最多选 3 项，先选最想告诉作者的吧。");
        return current;
      }
      return [...current, topic];
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError("");
    if (!rating) {
      setError("先给这款游戏打个分吧，点一下右侧的星星。");
      return;
    }

    setSubmitting(true);
    onSubmittingChange(true);
    try {
      await submitGameFeedback({ game: gameId, rating, topics, message });
      onSubmitted(rating);
      setSuccess(true);
    } catch (caught) {
      const reason = caught instanceof FeedbackSubmitError ? caught.reason : "server";
      setError(reason === "offline"
        ? "现在没有网络，建议还留在这里；联网后再点一次提交就好。"
        : reason === "rate-limit"
          ? "提交有点频繁，请休息一分钟再试。你填写的内容还在。"
          : "暂时没送出去，请稍后重试。你填写的内容还在。");
    } finally {
      setSubmitting(false);
      onSubmittingChange(false);
    }
  };

  if (success) {
    return (
      <section ref={successRef} id={`feedback-${gameId}`} className="feedback-panel feedback-success" aria-label={`${gameTitle}评价提交结果`} tabIndex={-1}>
        <span className="feedback-success-icon" aria-hidden="true"><Check size={26} strokeWidth={2.5} /></span>
        <div role="status" aria-live="polite">
          <strong>谢谢，你的建议已送到！</strong>
          <p>作者会按游戏整理评分和改进需求，让下一次更新更贴近你的期待。</p>
        </div>
        <div className="feedback-success-actions">
          <button type="button" className="feedback-secondary" onClick={() => { setSuccess(false); setMessage(""); setTopics([]); }}>
            补充建议
          </button>
          <button type="button" className="feedback-submit" onClick={onClose}>完成</button>
        </div>
      </section>
    );
  }

  return (
    <form id={`feedback-${gameId}`} className="feedback-panel" onSubmit={handleSubmit} aria-label={`${gameTitle}评价与建议`} aria-busy={submitting} noValidate>
      <div className="feedback-heading">
        <div>
          <span className="feedback-eyebrow">PLAYER NOTES · {gameTitle}</span>
          <h3>玩过之后，感觉怎么样？</h3>
        </div>
        <button type="button" className="feedback-close" onClick={onClose} disabled={submitting} aria-label="收起评价">
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="feedback-grid">
        <fieldset className="rating-field" aria-describedby={`rating-help-${gameId}`}>
          <legend>整体体验 <span aria-hidden="true">*</span></legend>
          <div className="rating-row">
            <div className="rating-options">
              {RATINGS.map((value) => (
                <label className={`rating-option${value <= rating ? " active" : ""}`} key={value}>
                  <input
                    type="radio"
                    name={`rating-${gameId}`}
                    value={value}
                    checked={rating === value}
                    onChange={() => { setRating(value); setError(""); }}
                    disabled={submitting}
                  />
                  <Star size={27} strokeWidth={1.8} fill={value <= rating ? "currentColor" : "none"} aria-hidden="true" />
                  <span className="sr-only">{value} 星</span>
                </label>
              ))}
            </div>
            <span className="rating-word" id={`rating-help-${gameId}`} aria-live="polite">
              {["点击星星评分", "需要改进", "不太满意", "还不错", "很喜欢", "特别棒"][rating]}
            </span>
          </div>
        </fieldset>

        <fieldset className="topic-field">
          <legend>最想改进什么？<small>最多 3 项</small></legend>
          <div className="topic-options">
            {FEEDBACK_TOPICS.map((topic) => (
              <button
                type="button"
                key={topic.id}
                className={topics.includes(topic.id) ? "selected" : ""}
                aria-pressed={topics.includes(topic.id)}
                onClick={() => toggleTopic(topic.id)}
                disabled={submitting}
              >
                {topic.label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="message-field">
        <label htmlFor={`message-${gameId}`}>还有什么想告诉作者？<small>选填</small></label>
        <textarea
          id={`message-${gameId}`}
          value={message}
          onChange={(event) => { setMessage(event.target.value); setError(""); }}
          maxLength={500}
          rows={3}
          disabled={submitting}
          placeholder="例如：希望增加双人模式；有一关太难；声音可以再大一些……"
        />
        <span className="message-count">{message.length} / 500</span>
      </div>

      <div className="feedback-bottom">
        <p className="feedback-privacy"><LockKeyhole size={15} aria-hidden="true" />匿名提交，不公开展示。请不要填写姓名、手机号或联系方式。</p>
        <button type="submit" className="feedback-submit" disabled={submitting}>
          {submitting ? <LoaderCircle className="spin" size={18} aria-hidden="true" /> : <Send size={17} aria-hidden="true" />}
          {submitting ? "正在送出…" : "提交评价"}
        </button>
      </div>
      <p className={`feedback-error${error ? " visible" : ""}`} role="alert">{error}</p>
    </form>
  );
}
