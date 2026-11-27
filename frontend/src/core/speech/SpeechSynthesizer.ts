/**
 * SpeechSynthesizer: Browser SpeechSynthesis wrapper with priority queue.
 * Ensures urgent alerts interrupt regular announcements.
 * Supports pause, resume, stop, and multilingual voices (English & Hindi).
 */

export type SpeechPriority = 'low' | 'normal' | 'urgent';

export interface SpeechQueueItem {
  text: string;
  priority: SpeechPriority;
  lang?: string;
  onEnd?: () => void;
}

export class SpeechSynthesizer {
  private static instance: SpeechSynthesizer;
  private queue: SpeechQueueItem[] = [];
  private isSpeaking = false;
  private voices: SpeechSynthesisVoice[] = [];

  private constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = () => {
        this.voices = window.speechSynthesis.getVoices();
      };
      this.voices = window.speechSynthesis.getVoices();
    }
  }

  public static getInstance(): SpeechSynthesizer {
    if (!SpeechSynthesizer.instance) {
      SpeechSynthesizer.instance = new SpeechSynthesizer();
    }
    return SpeechSynthesizer.instance;
  }

  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  /**
   * Speak text with priority handling.
   * Urgent priority cancels any current speech immediately.
   */
  public speak(text: string, priority: SpeechPriority = 'normal', lang = 'en-US'): void {
    if (!this.isSupported() || !text.trim()) return;

    if (priority === 'urgent') {
      window.speechSynthesis.cancel();
      this.queue = [];
      this.isSpeaking = false;
    }

    const item: SpeechQueueItem = { text, priority, lang };

    if (priority === 'urgent') {
      this.queue.unshift(item);
    } else {
      this.queue.push(item);
    }

    this.processQueue();
  }

  /**
   * Pause ongoing speech playback.
   */
  public pause(): void {
    if (!this.isSupported()) return;
    window.speechSynthesis.pause();
  }

  /**
   * Resume paused speech playback.
   */
  public resume(): void {
    if (!this.isSupported()) return;
    window.speechSynthesis.resume();
  }

  /**
   * Check if speech is currently paused.
   */
  public isPaused(): boolean {
    if (!this.isSupported()) return false;
    return window.speechSynthesis.paused;
  }

  /**
   * Check if speech is active or queued.
   */
  public getSpeakingState(): { speaking: boolean; paused: boolean } {
    if (!this.isSupported()) return { speaking: false, paused: false };
    return {
      speaking: window.speechSynthesis.speaking || this.isSpeaking,
      paused: window.speechSynthesis.paused,
    };
  }

  public stop(): void {
    if (!this.isSupported()) return;
    this.queue = [];
    window.speechSynthesis.cancel();
    this.isSpeaking = false;
  }

  private processQueue(): void {
    if (this.isSpeaking || this.queue.length === 0) return;

    const next = this.queue.shift();
    if (!next) return;

    this.isSpeaking = true;
    const utterance = new SpeechSynthesisUtterance(next.text);
    utterance.lang = next.lang || 'en-US';
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    // Pick a matching voice if available (English or Hindi)
    const targetLang = (next.lang || 'en').toLowerCase();
    const voice =
      this.voices.find((v) => v.lang.toLowerCase().startsWith(targetLang.slice(0, 2))) ||
      this.voices.find((v) => v.lang.toLowerCase().includes('en'));

    if (voice) {
      utterance.voice = voice;
    }

    utterance.onend = () => {
      this.isSpeaking = false;
      if (next.onEnd) next.onEnd();
      this.processQueue();
    };

    utterance.onerror = () => {
      this.isSpeaking = false;
      this.processQueue();
    };

    window.speechSynthesis.speak(utterance);
  }
}
