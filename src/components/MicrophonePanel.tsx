import { FormEvent, useState } from 'react';
import { Mic, MicOff, Send, Volume2 } from 'lucide-react';
import { AudioState, LanguageCode } from '../types/kiosk';
import { TRANSLATIONS } from '../utils/kioskTranslations';

interface MicrophonePanelProps {
  language: LanguageCode;
  audioState: AudioState;
  statusPrompt: string;
  liveTranscript: string;
  interimTranscript: string;
  speechSupported: boolean;
  onStartListening: () => void;
  onInterruptSpeaking: () => void;
  onSubmitTranscript: (transcript: string) => void;
}

export function MicrophonePanel({
  language,
  audioState,
  statusPrompt,
  liveTranscript,
  interimTranscript,
  speechSupported,
  onStartListening,
  onInterruptSpeaking,
  onSubmitTranscript,
}: MicrophonePanelProps) {
  const t = TRANSLATIONS[language];
  const [typedInput, setTypedInput] = useState('');

  const isListening = audioState === 'listening';
  const isSpeaking = audioState === 'speaking';
  const isProcessing = audioState === 'processing';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = typedInput.trim();
    if (!cleaned) return;
    onSubmitTranscript(cleaned);
    setTypedInput('');
  };

  const displayTranscript = interimTranscript || liveTranscript;

  return (
    <aside
      aria-label="Voice Assistant Controls"
      className="bg-white border border-slate-200/90 rounded-3xl p-6 flex flex-col justify-between gap-6 shadow-[0_6px_24px_-6px_rgba(15,23,42,0.08)]"
    >
      <div>
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <span className="text-sm font-bold text-[#0F4C5C]">
            {isListening
              ? t.ui.listeningLabel
              : isSpeaking
                ? t.ui.speakingLabel
                : isProcessing
                  ? t.ui.processingLabel
                  : t.ui.micPausedLabel}
          </span>
          <span className="text-xs font-bold text-slate-600 tabular-nums">
            {t.locale}
          </span>
        </div>

        <div className="py-6 flex flex-col items-center text-center">
          <div className="relative flex items-center justify-center w-28 h-28">
            {isListening && (
              <span
                className="absolute inset-0 rounded-full bg-[#0E7490]/25 mic-pulse-ring"
                aria-hidden="true"
              />
            )}
            <button
              type="button"
              onClick={isSpeaking ? onInterruptSpeaking : onStartListening}
              aria-label={isSpeaking ? t.ui.interruptSpeakButton : t.ui.retrySpeakButton}
              data-testid="mic-action-button"
              className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F4C5C]/35 ${
                isListening
                  ? 'bg-[#0F4C5C] text-white shadow-lg'
                  : isSpeaking
                    ? 'bg-slate-900 text-white hover:bg-[#0F4C5C]'
                    : 'bg-[#F0FDFA] text-[#0F4C5C] border-2 border-[#0E7490] hover:bg-[#0F4C5C] hover:text-white'
              }`}
            >
              {isSpeaking ? (
                <Volume2 className="w-10 h-10" aria-hidden="true" />
              ) : isListening ? (
                <Mic className="w-10 h-10" aria-hidden="true" />
              ) : (
                <MicOff className="w-9 h-9" aria-hidden="true" />
              )}
            </button>
          </div>

          <p
            className="mt-4 text-lg font-bold text-slate-950 leading-snug text-balance"
            data-testid="voice-status-prompt"
          >
            {statusPrompt}
          </p>

          <div className="mt-4 w-full flex flex-wrap items-center justify-center gap-3">
            {isSpeaking ? (
              <button
                type="button"
                onClick={onInterruptSpeaking}
                data-testid="interrupt-speak-btn"
                className="min-h-[48px] px-5 py-3 rounded-xl bg-[#0F4C5C] text-white font-bold text-base hover:bg-[#0A3744] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F4C5C]/35"
              >
                {t.ui.interruptSpeakButton}
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartListening}
                data-testid="speak-again-btn"
                className="min-h-[48px] px-5 py-3 rounded-xl border-2 border-[#0F4C5C] bg-white text-[#0F4C5C] font-bold text-base hover:bg-[#F0FDFA] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F4C5C]/35"
              >
                {t.ui.retrySpeakButton}
              </button>
            )}
          </div>
        </div>

        <div
          className="rounded-2xl bg-[#F2F6F9] border border-slate-200 p-4 min-h-[84px]"
          aria-live="polite"
        >
          <div className="text-xs font-bold text-slate-600">
            {t.ui.heardYouSay}
          </div>
          <p
            className={`mt-1 text-lg font-bold break-words ${
              interimTranscript ? 'text-[#0E7490]' : 'text-slate-950'
            }`}
            data-testid="live-transcript-box"
          >
            {displayTranscript || '—'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="pt-4 border-t border-slate-200">
        <label
          htmlFor="assistive-transcript-input"
          className="block text-sm font-bold text-slate-700 mb-2"
        >
          {t.ui.typeFallbackLabel}
          {!speechSupported ? ' (Voice mic unavailable in this browser)' : ''}
        </label>
        <div className="flex items-stretch gap-2">
          <input
            id="assistive-transcript-input"
            type="text"
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder={t.ui.typeFallbackPlaceholder}
            className="flex-1 min-w-0 min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-950 font-semibold text-base placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C5C] focus:ring-2 focus:ring-[#0F4C5C]/20"
          />
          <button
            type="submit"
            data-testid="assistive-submit-btn"
            aria-label={t.ui.submitTypedButton}
            className="min-h-[48px] min-w-[48px] px-4 py-2.5 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3744] text-white font-bold text-base inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F4C5C]/35"
          >
            <Send className="w-5 h-5" aria-hidden="true" />
            <span>{t.ui.submitTypedButton}</span>
          </button>
        </div>
      </form>
    </aside>
  );
}
