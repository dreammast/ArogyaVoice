import { Check } from 'lucide-react';
import { KioskStep, LanguageCode } from '../types/kiosk';
import { TRANSLATIONS } from '../utils/kioskTranslations';

interface StepProgressBarProps {
  currentStep: KioskStep;
  language: LanguageCode;
}

export function StepProgressBar({ currentStep, language }: StepProgressBarProps) {
  const t = TRANSLATIONS[language];

  const steps: { num: KioskStep; label: string }[] = [
    { num: 1, label: t.stepLabels.language },
    { num: 2, label: t.stepLabels.name },
    { num: 3, label: t.stepLabels.verifyName },
    { num: 4, label: t.stepLabels.age },
    { num: 5, label: t.stepLabels.symptoms },
    { num: 6, label: t.stepLabels.token },
  ];

  const activeStep = steps.find((s) => s.num === currentStep) ?? steps[0];

  return (
    <nav aria-label="Registration Progress" className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-4 sm:pt-6">
      <div className="sm:hidden bg-white border border-slate-200/90 rounded-2xl px-4 py-3 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-extrabold text-[#0F4C5C] tabular-nums">
            Step {currentStep} of 6 · {activeStep.label}
          </span>
          <span className="text-xs font-bold text-slate-600 tabular-nums">
            {Math.round((currentStep / 6) * 100)}%
          </span>
        </div>
        <div className="mt-2.5 grid grid-cols-6 gap-1.5" aria-hidden="true">
          {steps.map((s) => (
            <div
              key={s.num}
              className={`h-2 rounded-full transition-colors ${
                s.num < currentStep
                  ? 'bg-[#15803D]'
                  : s.num === currentStep
                    ? 'bg-[#0F4C5C]'
                    : 'bg-slate-200'
              }`}
            />
          ))}
        </div>
      </div>

      <ol className="hidden sm:grid grid-cols-6 gap-2.5">
        {steps.map((s) => {
          const isCompleted = s.num < currentStep;
          const isCurrent = s.num === currentStep;

          return (
            <li
              key={s.num}
              aria-current={isCurrent ? 'step' : undefined}
              className={`rounded-2xl px-3.5 py-3 border flex items-center gap-2.5 transition-colors duration-150 ${
                isCurrent
                  ? 'bg-[#0F4C5C] border-[#0F4C5C] text-white shadow-sm'
                  : isCompleted
                    ? 'bg-[#ECFDF5] border-[#86EFAC] text-slate-950'
                    : 'bg-white border-slate-200/90 text-slate-600'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-xl flex items-center justify-center text-sm font-extrabold tabular-nums shrink-0 ${
                  isCurrent
                    ? 'bg-white text-[#0F4C5C]'
                    : isCompleted
                      ? 'bg-[#15803D] text-white'
                      : 'bg-slate-100 text-slate-700'
                }`}
              >
                {isCompleted ? <Check className="w-4 h-4 stroke-[3]" aria-hidden="true" /> : s.num}
              </span>
              <span className="text-sm lg:text-base font-bold truncate">{s.label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
