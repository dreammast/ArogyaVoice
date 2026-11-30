import { LanguageCode } from '../types/kiosk';
import { TRANSLATIONS } from './kioskTranslations';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionInstanceLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  }
}

let cachedVoices: SpeechSynthesisVoice[] = [];
let activeHtmlAudio: HTMLAudioElement | null = null;

function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  try {
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
  } catch {
    // Ignore in environments without EventTarget on speechSynthesis
  }
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function isSpeechSynthesisSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return 'speechSynthesis' in window;
}

/**
 * Plays a gentle two-tone chime using Web Audio API.
 */
export function playGentleChime(): void {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.14, now + startOffset + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    playTone(523.25, 0, 0.25); // C5
    playTone(659.25, 0.18, 0.35); // E5

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Ignore audio context restrictions
  }
}

const VOICE_NAME_HINTS: Record<string, string[]> = {
  hi: ['hindi', 'हिन्दी', 'हिंदी', 'lekha', 'heera', 'kalpana', 'swara', 'madhur'],
  te: ['telugu', 'తెలుగు', 'shruti', 'mohan', 'chitra'],
  en: ['india', 'en-in', 'rishi', 'veena', 'neerja', 'prabhat', 'english'],
};

export function pickBestVoice(locale: string): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisSupported()) return null;
  const voices = refreshVoices();
  if (!voices.length) return null;

  const target = locale.replace('_', '-').toLowerCase();
  const langPrefix = target.split('-')[0];

  const exactMatches = voices.filter(
    (v) => v.lang.replace('_', '-').toLowerCase() === target
  );
  if (exactMatches.length > 0) {
    const preferred = exactMatches.find((v) =>
      /google|natural|online|enhanced/i.test(v.name)
    );
    return preferred ?? exactMatches[0];
  }

  const prefixMatches = voices.filter((v) =>
    v.lang.replace('_', '-').toLowerCase().startsWith(langPrefix)
  );
  if (prefixMatches.length > 0) {
    const preferred = prefixMatches.find((v) =>
      /google|natural|online|enhanced/i.test(v.name)
    );
    return preferred ?? prefixMatches[0];
  }

  const hints = VOICE_NAME_HINTS[langPrefix] ?? [];
  const nameMatch = voices.find((v) =>
    hints.some((hint) => v.name.toLowerCase().includes(hint))
  );
  if (nameMatch) return nameMatch;

  return null;
}

function stopActiveHtmlAudio(): void {
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.src = '';
    } catch {
      // Ignore
    }
    activeHtmlAudio = null;
  }
}

/**
 * Waits briefly for speechSynthesis voices to populate only when empty on first load.
 */
function ensureVoicesReady(timeoutMs = 300): Promise<void> {
  if (!isSpeechSynthesisSupported()) return Promise.resolve();
  if (refreshVoices().length > 0) return Promise.resolve();

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      try {
        window.speechSynthesis.removeEventListener('voiceschanged', onVoices);
      } catch {
        // Ignore
      }
      resolve();
    };
    const onVoices = () => {
      if (refreshVoices().length > 0) finish();
    };
    try {
      window.speechSynthesis.addEventListener('voiceschanged', onVoices);
    } catch {
      // Ignore
    }
    window.setTimeout(finish, timeoutMs);
  });
}

export interface SpeakItem {
  text: string;
  locale: string;
}

/**
 * Ensures all TTS announcement items use the exact locale from TRANSLATIONS
 * for the selected language once a language has been chosen or auto-detected.
 */
export function resolveSpeechItems(
  items: SpeakItem[],
  selectedLanguage: LanguageCode | null
): SpeakItem[] {
  if (!selectedLanguage) return items;
  const targetLocale = TRANSLATIONS[selectedLanguage].locale;
  return items.map((item) => ({
    text: item.text,
    locale: targetLocale,
  }));
}

export interface SpeechSequenceTransitionOptions {
  items: SpeakItem[];
  language: LanguageCode | null;
  listenAfter: boolean;
  expectedEpoch: number;
  getCurrentEpoch: () => number;
  stopListening: () => void;
  onSpeakingStart: () => void;
  onSpeechComplete: (shouldListen: boolean) => void;
  speakRunner?: (
    items: SpeakItem[],
    onStart?: () => void,
    onComplete?: () => void
  ) => () => void;
}

/**
 * Guarantees strict conversation synchronization:
 * 1. Stops active listening before speaking.
 * 2. Resolves all prompts to the selected language locale.
 * 3. Waits for full TTS sequence completion before starting listening.
 * 4. Drops stale completions if session epoch changed or cancelled.
 */
export function runLocalizedSpeechSequence(
  options: SpeechSequenceTransitionOptions
): () => void {
  const {
    items,
    language,
    listenAfter,
    expectedEpoch,
    getCurrentEpoch,
    stopListening,
    onSpeakingStart,
    onSpeechComplete,
    speakRunner = speakSequence,
  } = options;

  stopListening();
  const localizedItems = resolveSpeechItems(items, language);
  let cancelled = false;

  onSpeakingStart();

  const cancelPlayback = speakRunner(
    localizedItems,
    () => {
      if (cancelled || getCurrentEpoch() !== expectedEpoch) return;
      onSpeakingStart();
    },
    () => {
      if (cancelled || getCurrentEpoch() !== expectedEpoch) return;
      onSpeechComplete(listenAfter);
    }
  );

  return () => {
    cancelled = true;
    cancelPlayback();
  };
}

/**
 * Speaks a sequence of utterances in the exact selected language.
 * Uses native window.speechSynthesis when a matching locale voice is present,
 * and falls back to /api/tts audio when the browser lacks a Hindi/Telugu voice
 * (preventing the browser from announcing in English by default).
 */
export function speakSequence(
  items: SpeakItem[],
  onStart?: () => void,
  onComplete?: () => void
): () => void {
  if (!items.length) {
    onComplete?.();
    return () => {};
  }

  let cancelled = false;
  let safetyTimer: number | null = null;

  const clearTimer = () => {
    if (safetyTimer !== null) {
      window.clearTimeout(safetyTimer);
      safetyTimer = null;
    }
  };

  stopActiveHtmlAudio();
  if (isSpeechSynthesisSupported() && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }

  onStart?.();

  let index = 0;

  const speakWithWebSpeech = (
    current: SpeakItem,
    voice: SpeechSynthesisVoice | null,
    advance: () => void
  ) => {
    if (!isSpeechSynthesisSupported()) {
      safetyTimer = window.setTimeout(advance, 500);
      return;
    }
    try {
      const utterance = new SpeechSynthesisUtterance(current.text);
      utterance.lang = voice ? voice.lang : current.locale;
      utterance.rate = 0.94;
      utterance.pitch = 1.0;
      if (voice) {
        utterance.voice = voice;
      }

      utterance.onend = advance;
      utterance.onerror = advance;

      const estimatedMs = Math.min(9000, Math.max(1800, current.text.length * 75));
      safetyTimer = window.setTimeout(advance, estimatedMs);

      window.speechSynthesis.speak(utterance);
    } catch {
      advance();
    }
  };

  const speakNext = () => {
    if (cancelled) return;
    if (index >= items.length) {
      clearTimer();
      onComplete?.();
      return;
    }

    const current = items[index];
    index += 1;

    let finishedCurrent = false;
    const advance = () => {
      if (finishedCurrent || cancelled) return;
      finishedCurrent = true;
      clearTimer();
      stopActiveHtmlAudio();
      speakNext();
    };

    const langPrefix = current.locale.replace('_', '-').toLowerCase().split('-')[0];
    const matchedVoice = pickBestVoice(current.locale);

    // If browser has NO native voice for Hindi/Telugu, use /api/tts so it never falls back to English audio
    if (!matchedVoice && (langPrefix === 'hi' || langPrefix === 'te') && typeof Audio !== 'undefined') {
      const ttsUrl = `/api/tts?lang=${encodeURIComponent(langPrefix)}&text=${encodeURIComponent(current.text)}`;
      const audio = new Audio(ttsUrl);
      activeHtmlAudio = audio;

      const estimatedMs = Math.min(10000, Math.max(2500, current.text.length * 90));
      safetyTimer = window.setTimeout(advance, estimatedMs);

      audio.onended = advance;
      audio.onerror = () => {
        stopActiveHtmlAudio();
        clearTimer();
        speakWithWebSpeech(current, null, advance);
      };

      audio.play().catch(() => {
        stopActiveHtmlAudio();
        clearTimer();
        speakWithWebSpeech(current, null, advance);
      });
      return;
    }

    speakWithWebSpeech(current, matchedVoice, advance);
  };

  // Call synchronously when voices are already populated so user click gesture stays intact
  if (refreshVoices().length > 0 || !isSpeechSynthesisSupported()) {
    speakNext();
  } else {
    ensureVoicesReady().then(() => {
      if (!cancelled) {
        speakNext();
      }
    });
  }

  return () => {
    cancelled = true;
    clearTimer();
    stopActiveHtmlAudio();
    if (isSpeechSynthesisSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  };
}

export function cancelSpeech(): void {
  stopActiveHtmlAudio();
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}

export function buildWelcomeSequence(): SpeakItem[] {
  return (['en', 'hi', 'te'] as LanguageCode[]).map((code) => ({
    text: TRANSLATIONS[code].prompts.welcomeAll,
    locale: TRANSLATIONS[code].locale,
  }));
}

export interface RecognitionCallbacks {
  locale: string;
  onStart?: () => void;
  onSpeechStart?: () => void;
  onInterimResult: (transcript: string) => void;
  onFinalResult: (transcript: string) => void;
  onError?: (errorCode: string) => void;
  onEnd?: () => void;
}

/**
 * Starts a single webkitSpeechRecognition session with interimResults=true.
 */
export function startRecognitionSession(callbacks: RecognitionCallbacks): {
  stop: () => void;
  abort: () => void;
} {
  const Ctor =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : undefined;

  if (!Ctor) {
    callbacks.onError?.('unsupported');
    return {
      stop: () => {},
      abort: () => {},
    };
  }

  const recognition = new Ctor();
  recognition.lang = callbacks.locale;
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;

  let finalized = false;
  let stoppedManually = false;

  recognition.onstart = () => {
    callbacks.onStart?.();
  };

  recognition.onspeechstart = () => {
    callbacks.onSpeechStart?.();
  };

  recognition.onresult = (event) => {
    let interim = '';
    let finalText = '';

    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const res = event.results[i];
      const transcript = res[0]?.transcript ?? '';
      if (res.isFinal) {
        finalText += transcript;
      } else {
        interim += transcript;
      }
    }

    if (interim.trim()) {
      callbacks.onInterimResult(interim.trim());
    }

    if (finalText.trim() && !finalized) {
      finalized = true;
      callbacks.onFinalResult(finalText.trim());
    }
  };

  recognition.onerror = (event) => {
    if (stoppedManually) return;
    callbacks.onError?.(event.error || 'unknown');
  };

  recognition.onend = () => {
    if (!stoppedManually) {
      callbacks.onEnd?.();
    }
  };

  try {
    recognition.start();
  } catch {
    callbacks.onError?.('start-failed');
  }

  return {
    stop: () => {
      stoppedManually = true;
      try {
        recognition.stop();
      } catch {
        // Ignore
      }
    },
    abort: () => {
      stoppedManually = true;
      try {
        recognition.abort();
      } catch {
        // Ignore
      }
    },
  };
}
