import { SPEECH_CUES } from "./content";
import { assetUrl } from "@/config";

export class PhonicsAudio {
  private muted = false;
  private currentAudio: HTMLAudioElement | null = null;
  private effectContext: AudioContext | null = null;

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) this.cancel();
  }

  prime() {
    if (this.muted) return;
    try {
      this.effectContext ??= new AudioContext();
      void this.effectContext.resume();
    } catch {
      // Sound effects are optional; pronunciation has its own fallback.
    }
  }

  cancel() {
    this.currentAudio?.pause();
    this.currentAudio = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  private speak(text: string, rate = 0.78): Promise<void> {
    if (this.muted || !("speechSynthesis" in window)) return Promise.resolve();
    return new Promise((resolve) => {
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        window.clearTimeout(timeout);
        resolve();
      };
      const timeout = window.setTimeout(done, 2600);
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = rate;
      utterance.pitch = 1;
      const voices = window.speechSynthesis.getVoices();
      const voice = voices.find((item) => item.lang === "en-US")
        ?? voices.find((item) => item.lang.startsWith("en"));
      if (voice) utterance.voice = voice;
      utterance.onend = done;
      utterance.onerror = done;
      window.speechSynthesis.speak(utterance);
    });
  }

  async playWord(word: string): Promise<void> {
    this.cancel();
    if (this.muted) return;
    await this.speak(word, 0.72);
  }

  async playPhoneme(grapheme: string): Promise<void> {
    this.cancel();
    if (this.muted) return;
    let shouldFallback = false;
    await new Promise<void>((resolve) => {
      const audio = new Audio(assetUrl(`assets/phonemes/${grapheme}.mp3`));
      this.currentAudio = audio;
      let finished = false;
      const done = (fallback: boolean) => {
        if (finished) return;
        finished = true;
        shouldFallback = fallback;
        window.clearTimeout(timeout);
        resolve();
      };
      const timeout = window.setTimeout(() => done(false), 2100);
      audio.onended = () => done(false);
      audio.onerror = () => done(true);
      audio.play().catch(() => done(true));
    });
    if (shouldFallback && !this.muted) {
      await this.speak(SPEECH_CUES[grapheme] ?? grapheme, 0.7);
    }
  }

  playEffect(kind: "select" | "success" | "gentle") {
    if (this.muted) return;
    try {
      this.effectContext ??= new AudioContext();
      const context = this.effectContext;
      const now = context.currentTime;
      const notes = kind === "success" ? [523.25, 659.25, 783.99] : [kind === "select" ? 440 : 260];
      notes.forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = now + index * 0.085;
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(kind === "gentle" ? 0.025 : 0.055, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.18);
      });
    } catch {
      // Visual feedback remains complete when Web Audio is unavailable.
    }
  }
}
