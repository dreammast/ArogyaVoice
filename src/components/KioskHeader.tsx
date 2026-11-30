import { RotateCcw, Stethoscope } from 'lucide-react';
import { KioskStep, LanguageCode } from '../types/kiosk';
import { TRANSLATIONS } from '../utils/kioskTranslations';

interface KioskHeaderProps {
  step: KioskStep;
  language: LanguageCode;
  onReset: () => void;
}

export function KioskHeader({ step, language, onReset }: KioskHeaderProps) {
  const t = TRANSLATIONS[language];

  const subtitle =
    step === 1
      ? `${t.ui.kioskSubtitle} · English · हिंदी · తెలుగు`
      : `${t.ui.kioskSubtitle} · ${t.nativeLabel}`;

  return (
    <header className="w-full bg-white border-b border-slate-200/90 shadow-[0_1px_8px_-2px_rgba(15,23,42,0.06)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-3.5 sm:py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-[#0F4C5C] to-[#0E7490] text-white flex items-center justify-center shrink-0 shadow-sm"
            aria-hidden="true"
          >
            <Stethoscope className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-2xl font-extrabold text-[#0F4C5C] tracking-tight leading-tight">
              {t.ui.hospitalTitle}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-slate-600 truncate">
              {subtitle}
            </p>
          </div>
        </div>

        {step > 1 && (
          <button
            type="button"
            onClick={onReset}
            className="min-h-[48px] min-w-[48px] px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100 hover:border-slate-400 active:scale-[0.98] transition-all font-bold text-sm sm:text-base inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F4C5C]/25"
          >
            <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 text-[#0F4C5C]" aria-hidden="true" />
            <span>{t.ui.startOver}</span>
          </button>
        )}
      </div>
    </header>
  );
}
