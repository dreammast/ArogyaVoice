import { AlertTriangle, CheckCircle2, Loader2, Pencil, Stethoscope, UserPlus } from 'lucide-react';
import { KioskState } from '../types/kiosk';
import { getLocalizedTokenDetails, TRANSLATIONS } from '../utils/kioskTranslations';

interface FinalReviewTokenScreenProps {
  state: KioskState;
  onConfirmGenerate: () => void;
  onEditField: (field: 'name' | 'age' | 'symptoms') => void;
  onEditRestart: () => void;
  onNextPatient: () => void;
}

export function FinalReviewTokenScreen({
  state,
  onConfirmGenerate,
  onEditField,
  onEditRestart,
  onNextPatient,
}: FinalReviewTokenScreenProps) {
  const t = TRANSLATIONS[state.language];
  const { subStep, patientData, confirmed, tokenData } = state;
  const showOriginalWording =
    Boolean(patientData.originalSymptoms) &&
    patientData.originalSymptoms.trim().toLowerCase() !==
      patientData.symptoms.trim().toLowerCase();

  if (subStep === 'loading') {
    return (
      <section
        aria-live="polite"
        data-testid="token-loading-screen"
        className="bg-white border border-slate-200/90 rounded-3xl p-8 sm:p-14 flex flex-col items-center justify-center text-center min-h-[380px] shadow-[0_6px_24px_-6px_rgba(15,23,42,0.08)]"
      >
        <Loader2 className="w-16 h-16 text-[#0F4C5C] animate-spin" aria-hidden="true" />
        <h2 className="mt-6 text-2xl sm:text-3xl font-extrabold text-[#0F4C5C]">
          {t.ui.generatingTitle}
        </h2>
        <p className="mt-2 text-lg font-semibold text-slate-600">
          {t.ui.generatingSubtitle}
        </p>
      </section>
    );
  }

  if (subStep === 'token' && tokenData) {
    const localized = getLocalizedTokenDetails(
      tokenData.department,
      tokenData.doctor,
      state.language
    );

    return (
      <section
        aria-labelledby="token-issued-heading"
        data-testid="token-issued-screen"
        className="bg-white border border-[#86EFAC] rounded-3xl p-6 sm:p-10 shadow-[0_6px_24px_-6px_rgba(15,23,42,0.08)]"
      >
        <div className="flex items-center gap-3 text-[#15803D]">
          <CheckCircle2 className="w-8 h-8 shrink-0" aria-hidden="true" />
          <h2 id="token-issued-heading" className="text-2xl sm:text-3xl font-extrabold">
            {t.ui.tokenHeading}
          </h2>
        </div>

        <div className="mt-6 rounded-3xl bg-gradient-to-br from-[#0F4C5C] to-[#0E7490] text-white p-8 sm:p-10 text-center shadow-md">
          <div className="text-base sm:text-lg font-bold text-white/90">
            {t.ui.hospitalTitle} · {t.ui.kioskSubtitle}
          </div>
          <div
            className="mt-3 text-5xl sm:text-7xl font-extrabold tracking-tight tabular-nums"
            data-testid="digital-token-number"
          >
            {t.ui.tokenPrefix}
            {tokenData.tokenNumber}
          </div>
          <div
            className="mt-5 inline-flex items-center justify-center gap-2.5 text-xl sm:text-2xl font-bold text-white"
            data-testid="assigned-doctor-text"
          >
            <Stethoscope className="w-7 h-7 shrink-0" aria-hidden="true" />
            <span>
              {localized.department} — {localized.doctor}
            </span>
          </div>
          <div className="mt-3 text-sm sm:text-base font-semibold text-white/85 tabular-nums">
            {t.ui.registeredAtLabel}: {tokenData.generatedAt}
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-[#F2F6F9] border border-slate-200 p-4">
            <dt className="text-xs font-bold text-slate-600">{t.ui.capturedNameLabel}</dt>
            <dd className="mt-1 text-lg font-extrabold text-slate-950">{patientData.name}</dd>
          </div>
          <div className="rounded-2xl bg-[#F2F6F9] border border-slate-200 p-4">
            <dt className="text-xs font-bold text-slate-600">{t.ui.capturedAgeLabel}</dt>
            <dd className="mt-1 text-lg font-extrabold text-slate-950 tabular-nums">
              {patientData.age} {t.ui.yearsUnit}
            </dd>
          </div>
          <div
            className={`rounded-2xl border p-4 ${
              patientData.symptomsUnclear
                ? 'bg-amber-50 border-amber-400'
                : 'bg-[#F2F6F9] border-slate-200'
            }`}
          >
            <dt className="text-xs font-bold text-slate-600">{t.ui.capturedSymptomsLabel}</dt>
            <dd className="mt-1 text-lg font-extrabold text-slate-950">
              {patientData.symptoms}
            </dd>
            {showOriginalWording && (
              <p className="mt-1 text-xs font-semibold text-slate-600" data-testid="token-original-symptoms">
                {t.ui.originalSymptomsLabel}: “{patientData.originalSymptoms}”
              </p>
            )}
            {patientData.symptomsUnclear && (
              <p className="mt-1 text-xs font-bold text-amber-900">
                {t.ui.unclearSymptomsStaffAlert}
              </p>
            )}
          </div>
        </dl>

        {patientData.isUrgentSymptom && (
          <div
            role="alert"
            data-testid="urgent-safety-alert"
            className="mt-5 rounded-2xl bg-[#FEF2F2] border-2 border-[#DC2626] p-4 flex items-start gap-3 text-slate-950"
          >
            <AlertTriangle className="w-6 h-6 text-[#B91C1C] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-extrabold text-[#B91C1C]">{t.ui.urgentSafetyTitle}</p>
              <p className="mt-0.5 text-sm font-bold text-slate-950">
                {t.prompts.urgentSymptomSafety}
              </p>
            </div>
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onNextPatient}
            data-testid="next-patient-btn"
            className="w-full sm:w-auto min-h-[64px] px-8 py-4 rounded-2xl bg-[#0F4C5C] hover:bg-[#0A3744] text-white font-extrabold text-xl inline-flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F4C5C]/35"
          >
            <UserPlus className="w-6 h-6" aria-hidden="true" />
            <span>{t.ui.nextPatientButton}</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="final-review-heading"
      data-testid="final-review-screen"
      className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-10 flex flex-col justify-between gap-8 shadow-[0_6px_24px_-6px_rgba(15,23,42,0.08)]"
    >
      <div>
        <div className="pb-4 border-b border-slate-200">
          <span className="text-base font-extrabold text-[#0F4C5C] tabular-nums">
            Step 6 of 6 · {t.stepLabels.token}
          </span>
          <h2
            id="final-review-heading"
            className="mt-2 text-2xl sm:text-4xl font-extrabold text-slate-950 tracking-tight text-balance"
          >
            {t.ui.reviewHeading}
          </h2>
          <p className="mt-2 text-lg font-semibold text-slate-700">{t.ui.reviewSubheading}</p>
        </div>

        <dl className="mt-6 space-y-4">
          <div className="rounded-2xl bg-[#F2F6F9] border border-slate-200 p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <dt className="text-sm font-bold text-slate-600 flex items-center gap-2">
                <span>{t.ui.capturedNameLabel}</span>
                {confirmed.name && (
                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                )}
              </dt>
              <dd
                className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0F4C5C] break-words"
                data-testid="review-name-value"
              >
                {patientData.name}
              </dd>
            </div>
            <button
              type="button"
              onClick={() => onEditField('name')}
              data-testid="edit-name-btn"
              className="min-h-[48px] min-w-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-900 font-bold text-sm inline-flex items-center gap-1.5 shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F4C5C]/25"
            >
              <Pencil className="w-4 h-4 text-[#0F4C5C]" aria-hidden="true" />
              <span>{t.ui.editButton}</span>
            </button>
          </div>

          <div className="rounded-2xl bg-[#F2F6F9] border border-slate-200 p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <dt className="text-sm font-bold text-slate-600 flex items-center gap-2">
                <span>{t.ui.capturedAgeLabel}</span>
                {confirmed.age && (
                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                )}
              </dt>
              <dd
                className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0F4C5C] tabular-nums"
                data-testid="review-age-value"
              >
                {patientData.age} {t.ui.yearsUnit}
              </dd>
            </div>
            <button
              type="button"
              onClick={() => onEditField('age')}
              data-testid="edit-age-btn"
              className="min-h-[48px] min-w-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-900 font-bold text-sm inline-flex items-center gap-1.5 shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F4C5C]/25"
            >
              <Pencil className="w-4 h-4 text-[#0F4C5C]" aria-hidden="true" />
              <span>{t.ui.editButton}</span>
            </button>
          </div>

          <div
            data-testid="review-symptoms-card"
            className={`rounded-2xl border p-5 ${
              patientData.symptomsUnclear
                ? 'bg-amber-50 border-amber-400'
                : 'bg-[#F2F6F9] border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <dt className="text-sm font-bold text-slate-600 flex items-center gap-2">
                  <span>{t.ui.capturedSymptomsLabel}</span>
                  {confirmed.symptoms && (
                    <CheckCircle2 className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                  )}
                </dt>
                <dd
                  className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-950 break-words"
                  data-testid="review-symptoms-value"
                >
                  {patientData.symptoms}
                </dd>
                {showOriginalWording && (
                  <p
                    className="mt-1.5 text-sm font-semibold text-slate-700 break-words"
                    data-testid="original-symptoms-text"
                  >
                    <span className="font-bold">{t.ui.originalSymptomsLabel}:</span>{' '}
                    “{patientData.originalSymptoms}”
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onEditField('symptoms')}
                data-testid="edit-symptoms-btn"
                className="min-h-[48px] min-w-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-900 font-bold text-sm inline-flex items-center gap-1.5 shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F4C5C]/25"
              >
                <Pencil className="w-4 h-4 text-[#0F4C5C]" aria-hidden="true" />
                <span>{t.ui.editButton}</span>
              </button>
            </div>
            {patientData.isUrgentSymptom && (
              <div
                role="alert"
                data-testid="urgent-safety-alert"
                className="mt-3 pt-3 border-t border-red-300 flex items-start gap-2.5 text-red-950"
              >
                <AlertTriangle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-extrabold text-[#B91C1C]">{t.ui.urgentSafetyTitle}</p>
                  <p className="text-sm font-bold text-slate-950">
                    {t.prompts.urgentSymptomSafety}
                  </p>
                </div>
              </div>
            )}
            {patientData.symptomsUnclear && (
              <div className="mt-3 pt-3 border-t border-amber-300 flex items-start gap-2.5 text-amber-950">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-sm sm:text-base font-bold">
                  {t.ui.unclearSymptomsStaffAlert}
                </p>
              </div>
            )}
          </div>
        </dl>
      </div>

      <div className="pt-4 border-t border-slate-200">
        <p className="text-base font-semibold text-slate-700 mb-4">{t.ui.voiceHintConfirm}</p>
        <div className="flex flex-col sm:flex-row gap-4">
          <button
            type="button"
            onClick={onConfirmGenerate}
            data-testid="confirm-generate-token-btn"
            className="flex-1 min-h-[68px] px-8 py-4 rounded-2xl bg-[#15803D] hover:bg-[#166534] text-white font-extrabold text-xl inline-flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#15803D]/35"
          >
            <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
            <span>{t.ui.confirmButton}</span>
          </button>

          <button
            type="button"
            onClick={onEditRestart}
            className="min-h-[68px] px-6 py-4 rounded-2xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-900 font-bold text-lg active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F4C5C]/25"
          >
            {t.ui.startOver}
          </button>
        </div>
      </div>
    </section>
  );
}
