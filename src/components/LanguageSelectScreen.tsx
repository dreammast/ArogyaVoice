import { FormEvent, useState } from 'react';
import { ArrowLeft, AudioLines, Mic, Send, Volume2 } from 'lucide-react';
import { AudioState, LanguageCode } from '../types/kiosk';
import { TRANSLATIONS } from '../utils/kioskTranslations';

interface LanguageSelectScreenProps {
  audioState: AudioState;
  isAutoDetecting: boolean;
  liveTranscript: string;
  interimTranscript: string;
  onSelectLanguage: (language: LanguageCode) => void;
  onPlayWelcome: () => void;
  onStartAutoDetect: () => void;
  onCancelAutoDetect: () => void;
  onSubmitAutoDetectTranscript: (transcript: string) => void;
}

const LANGUAGE_OPTIONS: {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  instruction: string;
  accentTint: string;
}[] = [
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'EN · India',
    instruction: 'Tap to speak in English',
    accentTint: 'bg-[#F0F9FF] border-[#BAE6FD]',
  },
  {
    code: 'hi',
    nativeName: 'हिंदी',
    englishName: 'Hindi · भारत',
    instruction: 'हिंदी में बोलने के लिए दबाएँ',
    accentTint: 'bg-[#F0FDFA] border-[#99F6E4]',
  },
  {
    code: 'te',
    nativeName: 'తెలుగు',
    englishName: 'Telugu · తెలుగు',
    instruction: 'తెలుగులో మాట్లాడటానికి నొక్కండి',
    accentTint: 'bg-[#ECFDF5] border-[#A7F3D0]',
  },
];

export function LanguageSelectScreen({
  audioState,
  isAutoDetecting,
  liveTranscript,
  interimTranscript,
  onSelectLanguage,
  onPlayWelcome,
  onStartAutoDetect,
  onCancelAutoDetect,
  onSubmitAutoDetectTranscript,
}: LanguageSelectScreenProps) {
  const [typedSample, setTypedSample] = useState('');

  const handleSubmitSample = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = typedSample.trim();
    if (!cleaned) return;
    onSubmitAutoDetectTranscript(cleaned);
    setTypedSample('');
  };

  if (isAutoDetecting) {
    const isListening = audioState === 'listening';
    const displayTranscript = interimTranscript || liveTranscript;

    return (
      <section
        aria-labelledby="auto-detect-heading"
        data-testid="auto-detect-panel"
        className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-10 shadow-[0_6px_24px_-6px_rgba(15,23,42,0.08)]"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h2
              id="auto-detect-heading"
              className="text-2xl sm:text-3xl font-extrabold text-[#0F4C5C] tracking-tight text-balance"
            >
              {TRANSLATIONS.en.ui.customAutoDetectTitle}
            </h2>
            <p className="mt-2 text-base sm:text-lg font-semibold text-slate-700">
              {TRANSLATIONS.en.ui.customAutoDetectSubtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onCancelAutoDetect}
            data-testid="auto-detect-back-btn"
            className="min-h-[48px] px-5 py-3 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-900 font-bold text-base inline-flex items-center gap-2 whitespace-nowrap shrink-0 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F4C5C]/25"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            <span>{TRANSLATIONS.en.ui.customAutoDetectBack}</span>
          </button>
        </div>

        <div className="py-8 flex flex-col items-center text-center">
          <div className="relative flex items-center justify-center w-32 h-32">
            {isListening && (
              <span
                className="absolute inset-0 rounded-full bg-[#0E7490]/25 mic-pulse-ring"
                aria-hidden="true"
              />
            )}
            <button
              type="button"
              onClick={onStartAutoDetect}
              aria-label="Speak to auto-detect language"
              data-testid="auto-detect-mic-btn"
              className={`relative z-10 w-28 h-28 rounded-full flex items-center justify-center transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F4C5C]/35 ${
                isListening
                  ? 'bg-[#0F4C5C] text-white shadow-lg'
                  : 'bg-slate-900 text-white hover:bg-[#0F4C5C]'
              }`}
            >
              {audioState === 'speaking' ? (
                <Volume2 className="w-12 h-12" aria-hidden="true" />
              ) : (
                <Mic className="w-12 h-12" aria-hidden="true" />
              )}
            </button>
          </div>

          <p className="mt-5 text-xl sm:text-2xl font-extrabold text-slate-950 text-balance">
            {isListening
              ? TRANSLATIONS.en.ui.customAutoDetectListening
              : TRANSLATIONS.en.ui.customAutoDetectPrompt}
          </p>
          <p className="mt-2 text-base font-medium text-slate-600">
            e.g. &ldquo;Namaste, mera naam Ramesh hai&rdquo; · &ldquo;నమస్కారం, నా పేరు రాజు&rdquo; · &ldquo;Hello, I need a token&rdquo;
          </p>

          <div
            className="mt-6 w-full max-w-xl rounded-2xl bg-[#F2F6F9] border border-slate-200 p-4 text-left"
            aria-live="polite"
          >
            <div className="text-xs font-bold text-slate-600">
              {TRANSLATIONS.en.ui.heardYouSay}
            </div>
            <p className="mt-1 text-lg font-bold text-[#0F4C5C] break-words">
              {displayTranscript || '—'}
            </p>
          </div>

          <form
            onSubmit={handleSubmitSample}
            className="mt-6 w-full max-w-xl pt-5 border-t border-slate-200 text-left"
          >
            <label
              htmlFor="auto-detect-input"
              className="block text-sm font-bold text-slate-700 mb-2"
            >
              {TRANSLATIONS.en.ui.typeFallbackLabel}
            </label>
            <div className="flex items-stretch gap-2">
              <input
                id="auto-detect-input"
                type="text"
                value={typedSample}
                onChange={(e) => setTypedSample(e.target.value)}
                placeholder="Speak or type in English, हिंदी, or తెలుగు..."
                className="flex-1 min-w-0 min-h-[52px] px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-950 font-semibold text-base placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C5C] focus:ring-2 focus:ring-[#0F4C5C]/20"
              />
              <button
                type="submit"
                data-testid="auto-detect-submit-btn"
                className="min-h-[52px] min-w-[48px] px-5 py-3 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3744] text-white font-bold text-base inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F4C5C]/35"
              >
                <Send className="w-5 h-5" aria-hidden="true" />
                <span>{TRANSLATIONS.en.ui.submitTypedButton}</span>
              </button>
            </div>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="language-select-heading"
      className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-10 shadow-[0_6px_24px_-6px_rgba(15,23,42,0.08)]"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-8 border-b border-slate-200">
        <div>
          <h2
            id="language-select-heading"
            className="text-2xl sm:text-4xl font-extrabold text-[#0F4C5C] tracking-tight text-balance"
          >
            Select Your Language · अपनी भाषा चुनें · మీ భాషను ఎంచుకోండి
          </h2>
          <p className="mt-2 text-lg sm:text-xl font-medium text-slate-700">
            {TRANSLATIONS.en.ui.selectLanguageSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onPlayWelcome}
          className="min-h-[56px] min-w-[48px] px-6 py-3.5 rounded-2xl bg-[#F0FDFA] hover:bg-[#CCFBF1] border border-[#99F6E4] text-[#0F4C5C] font-bold text-base inline-flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F4C5C]/25"
        >
          <Volume2
            className={`w-6 h-6 text-[#0E7490] ${audioState === 'speaking' ? 'animate-pulse' : ''}`}
            aria-hidden="true"
          />
          <span>{TRANSLATIONS.en.ui.hearWelcomeButton}</span>
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
        {LANGUAGE_OPTIONS.map((opt) => (
          <button
            key={opt.code}
            type="button"
            onClick={() => onSelectLanguage(opt.code)}
            data-testid={`lang-btn-${opt.code}`}
            className={`min-h-[144px] sm:min-h-[172px] p-6 sm:p-8 rounded-2xl border-2 ${opt.accentTint} hover:bg-[#0F4C5C] hover:border-[#0F4C5C] text-slate-950 hover:text-white group transition-all active:scale-[0.98] flex flex-col items-start justify-between text-left shadow-xs focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F4C5C]/35`}
          >
            <div className="w-full flex items-center justify-between gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                {opt.nativeName}
              </span>
              <span className="text-sm font-bold text-[#0E7490] group-hover:text-white/90">
                {opt.englishName}
              </span>
            </div>
            <span className="mt-4 text-base sm:text-lg font-semibold text-slate-700 group-hover:text-white/95">
              {opt.instruction}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-7 pt-7 border-t border-slate-200">
        <button
          type="button"
          onClick={onStartAutoDetect}
          data-testid="lang-btn-custom"
          className="w-full min-h-[84px] p-5 sm:p-6 rounded-2xl border border-[#99F6E4] bg-gradient-to-r from-[#F0FDFA] to-[#ECFEFF] hover:from-[#0F4C5C] hover:to-[#0E7490] hover:border-[#0F4C5C] text-slate-950 hover:text-white group transition-all active:scale-[0.99] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left shadow-xs focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F4C5C]/35"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#0F4C5C] group-hover:bg-white text-white group-hover:text-[#0F4C5C] flex items-center justify-center shrink-0 transition-colors shadow-xs">
              <Mic className="w-7 h-7" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-extrabold tracking-tight flex items-center gap-2">
                <span>{TRANSLATIONS.en.ui.customAutoDetectTitle}</span>
              </div>
              <p className="mt-1 text-sm sm:text-base font-semibold text-slate-700 group-hover:text-white/90">
                {TRANSLATIONS.en.ui.customAutoDetectSubtitle}
              </p>
            </div>
          </div>
          <span className="text-sm sm:text-base font-extrabold text-[#0E7490] group-hover:text-white inline-flex items-center gap-2 whitespace-nowrap shrink-0">
            <AudioLines className="w-5 h-5" aria-hidden="true" />
            <span>Talk to Auto-Detect</span>
          </span>
        </button>
      </div>
    </section>
  );
}
