import { AlertCircle, AlertTriangle, Check, CheckCircle2, RotateCcw } from 'lucide-react';
import { KioskState } from '../types/kiosk';
import { TRANSLATIONS } from '../utils/kioskTranslations';

interface CaptureVerifyStepProps {
  state: KioskState;
  onConfirmYes: () => void;
  onConfirmNo: () => void;
}

export function CaptureVerifyStep({
  state,
  onConfirmYes,
  onConfirmNo,
}: CaptureVerifyStepProps) {
  const t = TRANSLATIONS[state.language];
  const { step, subStep, patientData, confirmed, errorMessage } = state;

  const isVerify = subStep === 'verify';

  let heading = '';
  let valueDisplay = '';
  let helperHint = '';

  if (step === 2 || step === 3) {
    heading = isVerify ? t.ui.capturedNameLabel : t.stepLabels.name;
    valueDisplay = patientData.name;
    helperHint = isVerify ? t.ui.voiceHintYesNo : t.prompts.askName;
  } else if (step === 4) {
    heading = isVerify ? t.ui.capturedAgeLabel : t.stepLabels.age;
    valueDisplay = patientData.age ? `${patientData.age} ${t.ui.yearsUnit}` : '';
    helperHint = isVerify ? t.ui.bargeInHintAge : t.prompts.askAge;
  } else if (step === 5) {
    heading = isVerify ? t.ui.capturedSymptomsLabel : t.stepLabels.symptoms;
    valueDisplay = patientData.symptoms;
    helperHint = isVerify ? t.ui.voiceHintYesNo : t.prompts.askSymptoms;
  }

  const showUnclearAlert = step === 5 && isVerify && patientData.symptomsUnclear;
  const showUrgentAlert = step === 5 && patientData.isUrgentSymptom;
  const showOriginalWording =
    step === 5 &&
    Boolean(patientData.originalSymptoms) &&
    patientData.originalSymptoms.trim().toLowerCase() !==
      patientData.symptoms.trim().toLowerCase();

  return (
    <section
      aria-labelledby="active-step-heading"
      className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6 shadow-[0_6px_24px_-6px_rgba(15,23,42,0.08)]"
    >
      <div>
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200">
          <span className="text-base font-extrabold text-[#0F4C5C] tabular-nums">
            Step {step} of 6 · {heading}
          </span>
          <div className="flex items-center gap-3">
            {state.detectedLanguageLabel && step === 2 && (
              <span
                className="text-sm font-bold text-[#15803D]"
                data-testid="detected-language-banner"
              >
                {t.ui.detectedLanguageBanner} {state.detectedLanguageLabel}
              </span>
            )}
            {state.retryCount > 0 && (
              <span className="text-sm font-bold text-slate-600 tabular-nums">
                Attempt {state.retryCount + 1}
              </span>
            )}
          </div>
        </div>

        <h2
          id="active-step-heading"
          className="mt-4 text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight text-balance leading-snug"
        >
          {state.statusPrompt}
        </h2>

        {showUrgentAlert && (
          <div
            role="alert"
            data-testid="urgent-safety-alert"
            className="mt-4 rounded-2xl bg-[#FEF2F2] border-2 border-[#DC2626] p-4 sm:p-5 flex items-start gap-3 text-slate-950"
          >
            <AlertTriangle className="w-7 h-7 text-[#B91C1C] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-base sm:text-lg font-extrabold text-[#B91C1C]">
                {t.ui.urgentSafetyTitle}
              </p>
              <p className="mt-1 text-base font-bold text-slate-950">
                {t.prompts.urgentSymptomSafety}
              </p>
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            data-testid="step-error-banner"
            className="mt-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-4 flex items-start gap-3 text-slate-950"
          >
            <AlertCircle className="w-6 h-6 text-[#B91C1C] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-base font-extrabold text-[#B91C1C]">Attention</p>
              <p className="mt-0.5 text-base font-semibold text-slate-950">
                {errorMessage}
              </p>
            </div>
          </div>
        )}

        {isVerify && valueDisplay && (
          <div
            data-testid="captured-value-card"
            className={`mt-5 rounded-2xl border-2 p-5 sm:p-6 ${
              showUnclearAlert
                ? 'bg-amber-50 border-amber-400'
                : 'bg-[#F0FDFA] border-[#0E7490]'
            }`}
          >
            <div className="text-sm font-bold text-slate-700">{heading}</div>
            <p
              className="mt-1.5 text-3xl sm:text-4xl font-extrabold text-[#0F4C5C] tracking-tight tabular-nums break-words"
              data-testid="captured-value-text"
            >
              {valueDisplay}
            </p>

            {showOriginalWording && (
              <p
                className="mt-2 text-sm font-semibold text-slate-700 break-words"
                data-testid="original-symptoms-text"
              >
                <span className="font-bold">{t.ui.originalSymptomsLabel}:</span>{' '}
                “{patientData.originalSymptoms}”
              </p>
            )}

            {showUnclearAlert && (
              <div
                role="status"
                data-testid="unclear-symptoms-alert"
                className="mt-4 pt-3 border-t border-amber-300 flex items-start gap-3 text-amber-950"
              >
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-sm sm:text-base font-bold">{t.ui.unclearSymptomsStaffAlert}</p>
              </div>
            )}
          </div>
        )}

        {((Boolean(patientData.name) && step > 3) ||
          (Boolean(patientData.age) && step > 4) ||
          (step === 5 && !isVerify && Boolean(patientData.symptoms))) && (
          <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-slate-200">
            {patientData.name && step > 3 && (
              <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3">
                <dt className="text-xs font-bold text-[#15803D] flex items-center justify-between gap-2">
                  <span>{t.ui.capturedNameLabel}</span>
                  {confirmed.name && (
                    <span className="inline-flex items-center gap-1 font-extrabold">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      {t.ui.confirmedLabel}
                    </span>
                  )}
                </dt>
                <dd className="mt-1 text-lg font-extrabold text-slate-950 truncate">
                  {patientData.name}
                </dd>
              </div>
            )}
            {patientData.age && step > 4 && (
              <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3">
                <dt className="text-xs font-bold text-[#15803D] flex items-center justify-between gap-2">
                  <span>{t.ui.capturedAgeLabel}</span>
                  {confirmed.age && (
                    <span className="inline-flex items-center gap-1 font-extrabold">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      {t.ui.confirmedLabel}
                    </span>
                  )}
                </dt>
                <dd className="mt-1 text-lg font-extrabold text-slate-950 tabular-nums">
                  {patientData.age} {t.ui.yearsUnit}
                </dd>
              </div>
            )}
            {step === 5 && !isVerify && patientData.symptoms && (
              <div className="sm:col-span-2 rounded-2xl bg-[#F2F6F9] border border-slate-200 px-4 py-3">
                <dt className="text-xs font-bold text-slate-600">{t.ui.capturedSymptomsLabel}</dt>
                <dd className="mt-1 text-base font-bold text-slate-900">
                  {patientData.symptoms}
                </dd>
                {showOriginalWording && (
                  <p className="mt-1 text-xs font-semibold text-slate-600">
                    {t.ui.originalSymptomsLabel}: “{patientData.originalSymptoms}”
                  </p>
                )}
              </div>
            )}
          </dl>
        )}
      </div>

      <div className="pt-4 border-t border-slate-200">
        <p className="text-base font-semibold text-slate-700 mb-4">{helperHint}</p>

        {isVerify && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={onConfirmYes}
              data-testid="verify-yes-btn"
              className="min-h-[68px] px-6 py-4 rounded-2xl bg-[#15803D] hover:bg-[#166534] text-white font-extrabold text-xl inline-flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#15803D]/35"
            >
              <Check className="w-7 h-7 stroke-[3]" aria-hidden="true" />
              <span>{t.ui.yesButton}</span>
            </button>

            <button
              type="button"
              onClick={onConfirmNo}
              data-testid="verify-no-btn"
              className="min-h-[68px] px-6 py-4 rounded-2xl bg-[#B91C1C] hover:bg-[#991B1B] text-white font-extrabold text-xl inline-flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#B91C1C]/35"
            >
              <RotateCcw className="w-6 h-6 stroke-[2.5]" aria-hidden="true" />
              <span>{t.ui.noButton}</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
