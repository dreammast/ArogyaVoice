import { useCallback, useEffect, useReducer, useRef } from 'react';
import { CaptureVerifyStep } from './components/CaptureVerifyStep';
import { FinalReviewTokenScreen } from './components/FinalReviewTokenScreen';
import { KioskHeader } from './components/KioskHeader';
import { LanguageSelectScreen } from './components/LanguageSelectScreen';
import { MicrophonePanel } from './components/MicrophonePanel';
import { StepProgressBar } from './components/StepProgressBar';
import { KioskAction, KioskState, LanguageCode } from './types/kiosk';
import {
  assignDoctorAndToken,
  createInitialKioskState,
  detectLanguageFromSpeech,
  evaluateClarifiedSymptoms,
  evaluateSymptoms,
  extractAge,
  extractName,
  getClarificationQuestionPrompt,
  getNextClarificationQuestionType,
  kioskReducer,
  parseVerificationIntent,
} from './utils/kioskLogic';
import { getLocalizedTokenDetails, TRANSLATIONS } from './utils/kioskTranslations';
import {
  buildWelcomeSequence,
  cancelSpeech,
  isSpeechRecognitionSupported,
  playGentleChime,
  runLocalizedSpeechSequence,
  SpeakItem,
  startRecognitionSession,
} from './utils/speechEngine';

const NO_INPUT_TIMEOUT_MS = 5000;
const TOKEN_GENERATION_DELAY_MS = 2000;

function getInitialAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [state, dispatch] = useReducer(
    kioskReducer,
    undefined,
    () => createInitialKioskState('en', getInitialAutostart(), 42, 0)
  );

  const stateRef = useRef<KioskState>(state);
  stateRef.current = state;

  const selectedLanguageRef = useRef<LanguageCode | null>(
    getInitialAutostart() ? 'en' : null
  );
  const speechCancelRef = useRef<(() => void) | null>(null);
  const recognitionHandleRef = useRef<{ stop: () => void; abort: () => void } | null>(null);
  const noInputTimerRef = useRef<number | null>(null);
  const loadingTimerRef = useRef<number | null>(null);
  const speechSupported = isSpeechRecognitionSupported();

  // Synchronously applies action to stateRef alongside React dispatch so rapid double-taps
  // or async callbacks always observe the newest step, confirmation flags, and sessionEpoch.
  const dispatchSync = useCallback((action: KioskAction): KioskState => {
    const nextState = kioskReducer(stateRef.current, action);
    stateRef.current = nextState;
    dispatch(action);
    return nextState;
  }, []);

  const clearNoInputTimer = useCallback(() => {
    if (noInputTimerRef.current !== null) {
      window.clearTimeout(noInputTimerRef.current);
      noInputTimerRef.current = null;
    }
  }, []);

  const clearLoadingTimer = useCallback(() => {
    if (loadingTimerRef.current !== null) {
      window.clearTimeout(loadingTimerRef.current);
      loadingTimerRef.current = null;
    }
  }, []);

  const stopActiveRecognition = useCallback(() => {
    clearNoInputTimer();
    if (recognitionHandleRef.current) {
      recognitionHandleRef.current.abort();
      recognitionHandleRef.current = null;
    }
  }, [clearNoInputTimer]);

  const stopAllAudio = useCallback(() => {
    stopActiveRecognition();
    if (speechCancelRef.current) {
      speechCancelRef.current();
      speechCancelRef.current = null;
    }
    cancelSpeech();
  }, [stopActiveRecognition]);

  const startListeningRef = useRef<() => void>(() => {});
  const speakAndListenRef = useRef<
    (
      items: SpeakItem[],
      listenAfter: boolean,
      overrideLanguage?: LanguageCode | null,
      expectedEpoch?: number,
      onDone?: () => void
    ) => void
  >(() => {});

  const handleNoInputTimeout = useCallback(() => {
    const current = stateRef.current;
    if (current.step === 1 || current.subStep === 'loading' || current.subStep === 'token') {
      return;
    }
    stopActiveRecognition();
    playGentleChime();
    const activeLang = selectedLanguageRef.current ?? current.language;
    const t = TRANSLATIONS[activeLang];
    const next = dispatchSync({ type: 'NO_INPUT_TIMEOUT', prompt: t.prompts.noInputTimeout });
    speakAndListenRef.current(
      [{ text: t.prompts.noInputTimeout, locale: t.locale }],
      true,
      activeLang,
      next.sessionEpoch
    );
  }, [dispatchSync, stopActiveRecognition]);

  const armNoInputTimer = useCallback(() => {
    clearNoInputTimer();
    noInputTimerRef.current = window.setTimeout(() => {
      handleNoInputTimeout();
    }, NO_INPUT_TIMEOUT_MS);
  }, [clearNoInputTimer, handleNoInputTimeout]);

  const speakAndListen = useCallback(
    (
      items: SpeakItem[],
      listenAfter: boolean,
      overrideLanguage?: LanguageCode | null,
      expectedEpoch?: number,
      onDone?: () => void
    ) => {
      if (speechCancelRef.current) {
        speechCancelRef.current();
        speechCancelRef.current = null;
      }

      const targetEpoch = expectedEpoch ?? stateRef.current.sessionEpoch;
      const activeLang =
        overrideLanguage === undefined ? selectedLanguageRef.current : overrideLanguage;

      speechCancelRef.current = runLocalizedSpeechSequence({
        items,
        language: activeLang,
        listenAfter,
        expectedEpoch: targetEpoch,
        getCurrentEpoch: () => stateRef.current.sessionEpoch,
        stopListening: stopActiveRecognition,
        onSpeakingStart: () => {
          dispatchSync({ type: 'SET_AUDIO_STATE', audioState: 'speaking' });
        },
        onSpeechComplete: (shouldListen) => {
          speechCancelRef.current = null;
          onDone?.();
          if (stateRef.current.sessionEpoch !== targetEpoch) {
            return;
          }
          if (shouldListen) {
            startListeningRef.current();
          } else {
            dispatchSync({ type: 'SET_AUDIO_STATE', audioState: 'idle' });
          }
        },
      });
    },
    [dispatchSync, stopActiveRecognition]
  );
  speakAndListenRef.current = speakAndListen;

  const triggerTokenGeneration = useCallback(() => {
    const current = stateRef.current;
    // Prevent duplicate token submissions if already loading, completed, or confirmed
    if (
      current.step !== 6 ||
      current.subStep !== 'verify' ||
      current.confirmed.finalReview
    ) {
      return;
    }

    const activeLang = selectedLanguageRef.current ?? current.language;
    const t = TRANSLATIONS[activeLang];
    stopAllAudio();
    clearLoadingTimer();

    const next = dispatchSync({
      type: 'START_TOKEN_GENERATION',
      prompt: t.prompts.confirmFinalRegistration,
    });
    if (next.subStep !== 'loading') return;

    const generationEpoch = next.sessionEpoch;
    const tokenSeed = next.nextTokenSeed;
    const symptomsSnapshot =
      next.patientData.normalizedSymptoms || next.patientData.symptoms;

    let speechFinished = false;
    let delayFinished = false;

    const tryCompleteToken = () => {
      if (!speechFinished || !delayFinished) return;
      if (stateRef.current.sessionEpoch !== generationEpoch) return;

      const latestLang = selectedLanguageRef.current ?? stateRef.current.language;
      const latestT = TRANSLATIONS[latestLang];
      const tokenInfo = assignDoctorAndToken(symptomsSnapshot, tokenSeed);
      const localized = getLocalizedTokenDetails(
        tokenInfo.department,
        tokenInfo.doctor,
        latestLang
      );
      const completionPrompt = latestT.prompts.tokenComplete(
        tokenInfo.tokenNumber,
        localized.department,
        localized.doctor
      );

      const completedState = dispatchSync({
        type: 'COMPLETE_TOKEN_GENERATION',
        tokenData: tokenInfo,
        prompt: completionPrompt,
      });

      if (completedState.subStep === 'token') {
        speakAndListenRef.current(
          [{ text: completionPrompt, locale: latestT.locale }],
          false,
          latestLang,
          completedState.sessionEpoch
        );
      }
    };

    speakAndListenRef.current(
      [{ text: t.prompts.confirmFinalRegistration, locale: t.locale }],
      false,
      activeLang,
      generationEpoch,
      () => {
        speechFinished = true;
        tryCompleteToken();
      }
    );

    loadingTimerRef.current = window.setTimeout(() => {
      loadingTimerRef.current = null;
      delayFinished = true;
      tryCompleteToken();
    }, TOKEN_GENERATION_DELAY_MS);
  }, [clearLoadingTimer, dispatchSync, stopAllAudio]);

  const handleConfirmYes = useCallback(() => {
    const current = stateRef.current;
    const activeLang = selectedLanguageRef.current ?? current.language;
    const t = TRANSLATIONS[activeLang];

    if (current.step === 3 && current.subStep === 'verify' && !current.confirmed.name) {
      stopActiveRecognition();
      const ackPrompt = t.prompts.confirmNameAck(current.patientData.name);
      const next = dispatchSync({ type: 'CONFIRM_NAME', prompt: ackPrompt });
      speakAndListenRef.current(
        [{ text: ackPrompt, locale: t.locale }],
        true,
        activeLang,
        next.sessionEpoch
      );
    } else if (current.step === 4 && current.subStep === 'verify' && !current.confirmed.age) {
      stopActiveRecognition();
      const ackPrompt = t.prompts.confirmAgeAck(current.patientData.age);
      const next = dispatchSync({ type: 'CONFIRM_AGE', prompt: ackPrompt });
      speakAndListenRef.current(
        [{ text: ackPrompt, locale: t.locale }],
        true,
        activeLang,
        next.sessionEpoch
      );
    } else if (current.step === 5 && current.subStep === 'verify' && !current.confirmed.symptoms) {
      stopActiveRecognition();
      const ackPrompt = t.prompts.confirmSymptomsAck;
      const next = dispatchSync({ type: 'CONFIRM_SYMPTOMS', prompt: ackPrompt });
      speakAndListenRef.current(
        [
          { text: ackPrompt, locale: t.locale },
          { text: t.prompts.reviewDetails, locale: t.locale },
        ],
        true,
        activeLang,
        next.sessionEpoch
      );
    } else if (current.step === 6 && current.subStep === 'verify' && !current.confirmed.finalReview) {
      triggerTokenGeneration();
    }
  }, [dispatchSync, stopActiveRecognition, triggerTokenGeneration]);

  const handleConfirmNo = useCallback(() => {
    const current = stateRef.current;
    const activeLang = selectedLanguageRef.current ?? current.language;
    const t = TRANSLATIONS[activeLang];
    stopActiveRecognition();

    if (current.step === 3 && current.subStep === 'verify') {
      const next = dispatchSync({ type: 'REJECT_NAME', prompt: t.prompts.retryName });
      speakAndListenRef.current(
        [{ text: t.prompts.retryName, locale: t.locale }],
        true,
        activeLang,
        next.sessionEpoch
      );
    } else if (current.step === 4 && current.subStep === 'verify') {
      const next = dispatchSync({ type: 'REJECT_AGE', prompt: t.prompts.retryAge });
      speakAndListenRef.current(
        [{ text: t.prompts.retryAge, locale: t.locale }],
        true,
        activeLang,
        next.sessionEpoch
      );
    } else if (current.step === 5 && current.subStep === 'verify') {
      const next = dispatchSync({ type: 'REJECT_SYMPTOMS', prompt: t.prompts.retrySymptoms });
      speakAndListenRef.current(
        [{ text: t.prompts.retrySymptoms, locale: t.locale }],
        true,
        activeLang,
        next.sessionEpoch
      );
    }
  }, [dispatchSync, stopActiveRecognition]);

  const handleEditField = useCallback(
    (field: 'name' | 'age' | 'symptoms') => {
      const current = stateRef.current;
      if (current.step !== 6 || current.subStep !== 'verify') return;
      const activeLang = selectedLanguageRef.current ?? current.language;
      const t = TRANSLATIONS[activeLang];
      stopAllAudio();

      const prompt =
        field === 'name'
          ? t.prompts.askName
          : field === 'age'
            ? t.prompts.askAge
            : t.prompts.askSymptoms;

      const next = dispatchSync({ type: 'EDIT_FIELD', field, prompt });
      speakAndListenRef.current(
        [{ text: prompt, locale: t.locale }],
        true,
        activeLang,
        next.sessionEpoch
      );
    },
    [dispatchSync, stopAllAudio]
  );

  const processTranscript = useCallback(
    (rawTranscript: string) => {
      const trimmed = rawTranscript.trim();
      if (!trimmed) return;

      const current = stateRef.current;
      const activeLang = selectedLanguageRef.current ?? current.language;
      const t = TRANSLATIONS[activeLang];

      // Immediate barge-in support: cancel ongoing TTS immediately
      if (current.audioState === 'speaking') {
        if (speechCancelRef.current) {
          speechCancelRef.current();
          speechCancelRef.current = null;
        }
        cancelSpeech();
      }

      stopActiveRecognition();
      dispatchSync({ type: 'SET_AUDIO_STATE', audioState: 'processing' });
      dispatchSync({ type: 'SET_LIVE_TRANSCRIPT', transcript: trimmed });

      // State 2: Name Capture
      if (current.step === 2) {
        const extractedName = extractName(trimmed);
        if (!extractedName) {
          const next = dispatchSync({ type: 'REJECT_NAME', prompt: t.prompts.retryName });
          speakAndListenRef.current(
            [{ text: t.prompts.retryName, locale: t.locale }],
            true,
            activeLang,
            next.sessionEpoch
          );
          return;
        }
        const prompt = t.prompts.verifyName(extractedName);
        const next = dispatchSync({ type: 'CAPTURE_NAME', name: extractedName, prompt });
        speakAndListenRef.current(
          [{ text: prompt, locale: t.locale }],
          true,
          activeLang,
          next.sessionEpoch
        );
        return;
      }

      // State 3: Name Verification (Yes / No / Barge-in name correction)
      if (current.step === 3 && current.subStep === 'verify') {
        const parsed = parseVerificationIntent(trimmed, 3, current.patientData.name);
        if (parsed.intent === 'yes') {
          handleConfirmYes();
        } else if (parsed.intent === 'no') {
          handleConfirmNo();
        } else if (parsed.intent === 'correction' && parsed.correctedName) {
          const prompt = t.prompts.bargeInName(parsed.correctedName);
          const next = dispatchSync({
            type: 'UPDATE_NAME_BARGE_IN',
            name: parsed.correctedName,
            prompt,
          });
          speakAndListenRef.current(
            [{ text: prompt, locale: t.locale }],
            true,
            activeLang,
            next.sessionEpoch
          );
        } else {
          const prompt = t.prompts.verifyClarifyYesNo(
            t.prompts.verifyName(current.patientData.name)
          );
          const next = dispatchSync({ type: 'SET_STATUS_PROMPT', prompt });
          speakAndListenRef.current(
            [{ text: prompt, locale: t.locale }],
            true,
            activeLang,
            next.sessionEpoch
          );
        }
        return;
      }

      // State 4: Age Capture & Verification
      if (current.step === 4) {
        if (current.subStep === 'capture') {
          const ageResult = extractAge(trimmed);
          if (!ageResult.isValid || ageResult.age === null) {
            const errPrompt =
              ageResult.reason === 'out_of_range'
                ? t.prompts.invalidAgeRange
                : t.prompts.invalidAgeMissing;
            const next = dispatchSync({
              type: 'AGE_ERROR',
              errorMessage: errPrompt,
              prompt: errPrompt,
            });
            speakAndListenRef.current(
              [{ text: errPrompt, locale: t.locale }],
              true,
              activeLang,
              next.sessionEpoch
            );
            return;
          }
          const ageStr = String(ageResult.age);
          const prompt = t.prompts.verifyAge(ageStr);
          const next = dispatchSync({ type: 'CAPTURE_AGE', age: ageStr, prompt });
          speakAndListenRef.current(
            [{ text: prompt, locale: t.locale }],
            true,
            activeLang,
            next.sessionEpoch
          );
          return;
        }

        if (current.subStep === 'verify') {
          const parsed = parseVerificationIntent(trimmed, 4, current.patientData.age);
          if (parsed.intent === 'yes') {
            handleConfirmYes();
          } else if (parsed.intent === 'no') {
            handleConfirmNo();
          } else if (parsed.intent === 'correction' && parsed.correctedAge !== undefined) {
            const newAge = String(parsed.correctedAge);
            const prompt = t.prompts.bargeInAge(newAge);
            const next = dispatchSync({ type: 'UPDATE_AGE_BARGE_IN', age: newAge, prompt });
            speakAndListenRef.current(
              [{ text: prompt, locale: t.locale }],
              true,
              activeLang,
              next.sessionEpoch
            );
          } else if (parsed.intent === 'invalid_age') {
            const errPrompt = t.prompts.invalidAgeRange;
            const next = dispatchSync({
              type: 'AGE_ERROR',
              errorMessage: errPrompt,
              prompt: errPrompt,
            });
            speakAndListenRef.current(
              [{ text: errPrompt, locale: t.locale }],
              true,
              activeLang,
              next.sessionEpoch
            );
          } else {
            const prompt = t.prompts.verifyClarifyYesNo(
              t.prompts.verifyAge(current.patientData.age)
            );
            const next = dispatchSync({ type: 'SET_STATUS_PROMPT', prompt });
            speakAndListenRef.current(
              [{ text: prompt, locale: t.locale }],
              true,
              activeLang,
              next.sessionEpoch
            );
          }
          return;
        }
      }

      // State 5: Symptom Capture, Clarification & Verification
      if (current.step === 5) {
        if (current.subStep === 'capture') {
          const isFollowUp = current.patientData.clarificationCount > 0;
          const evaluated = isFollowUp
            ? evaluateClarifiedSymptoms(current.patientData.originalSymptoms, trimmed, activeLang)
            : evaluateSymptoms(trimmed, activeLang);

          if (!evaluated.cleaned) {
            const next = dispatchSync({
              type: 'REJECT_SYMPTOMS',
              prompt: t.prompts.retrySymptoms,
            });
            speakAndListenRef.current(
              [{ text: t.prompts.retrySymptoms, locale: t.locale }],
              true,
              activeLang,
              next.sessionEpoch
            );
            return;
          }

          // Clarification loop: at most 2 follow-up questions, 1 question at a time
          if (
            evaluated.needsClarification &&
            !evaluated.isUrgent &&
            current.patientData.clarificationCount < 2
          ) {
            const questionType = getNextClarificationQuestionType(
              current.patientData.lastClarificationType
            );
            const clarifyPrompt = getClarificationQuestionPrompt(questionType, activeLang);
            const next = dispatchSync({
              type: 'ASK_SYMPTOM_CLARIFICATION',
              originalSymptoms: evaluated.original,
              normalizedSymptoms: evaluated.localizedNormalized,
              clarificationType: questionType,
              isUrgent: evaluated.isUrgent,
              urgentType: evaluated.urgentType,
              prompt: clarifyPrompt,
            });
            speakAndListenRef.current(
              [{ text: clarifyPrompt, locale: t.locale }],
              true,
              activeLang,
              next.sessionEpoch
            );
            return;
          }

          const verifyPrompt = t.prompts.verifySymptoms(evaluated.cleaned);
          const next = dispatchSync({
            type: 'CAPTURE_SYMPTOMS',
            symptoms: evaluated.cleaned,
            originalSymptoms: evaluated.original,
            normalizedSymptoms: evaluated.normalized,
            isUnclear: evaluated.isUnclear,
            isUrgent: evaluated.isUrgent,
            urgentType: evaluated.urgentType,
            prompt: verifyPrompt,
          });
          const speechItems: SpeakItem[] = evaluated.isUrgent
            ? [
                { text: t.prompts.urgentSymptomSafety, locale: t.locale },
                { text: verifyPrompt, locale: t.locale },
              ]
            : [{ text: verifyPrompt, locale: t.locale }];

          speakAndListenRef.current(speechItems, true, activeLang, next.sessionEpoch);
          return;
        }

        if (current.subStep === 'verify') {
          const parsed = parseVerificationIntent(trimmed, 5, current.patientData.symptoms);
          if (parsed.intent === 'yes') {
            handleConfirmYes();
          } else if (parsed.intent === 'no') {
            handleConfirmNo();
          } else if (parsed.intent === 'correction' && parsed.correctedSymptoms) {
            const evaluated = evaluateSymptoms(parsed.correctedSymptoms, activeLang);
            const prompt = t.prompts.bargeInSymptoms(evaluated.cleaned);
            const next = dispatchSync({
              type: 'UPDATE_SYMPTOMS_BARGE_IN',
              symptoms: evaluated.cleaned,
              originalSymptoms: evaluated.original,
              normalizedSymptoms: evaluated.normalized,
              isUnclear: evaluated.isUnclear,
              isUrgent: evaluated.isUrgent,
              urgentType: evaluated.urgentType,
              prompt,
            });
            const speechItems: SpeakItem[] = evaluated.isUrgent
              ? [
                  { text: t.prompts.urgentSymptomSafety, locale: t.locale },
                  { text: prompt, locale: t.locale },
                ]
              : [{ text: prompt, locale: t.locale }];

            speakAndListenRef.current(speechItems, true, activeLang, next.sessionEpoch);
          } else {
            const prompt = t.prompts.verifyClarifyYesNo(
              t.prompts.verifySymptoms(current.patientData.symptoms)
            );
            const next = dispatchSync({ type: 'SET_STATUS_PROMPT', prompt });
            speakAndListenRef.current(
              [{ text: prompt, locale: t.locale }],
              true,
              activeLang,
              next.sessionEpoch
            );
          }
          return;
        }
      }

      // State 6: Final Review Confirm or Correction before submission
      if (current.step === 6 && current.subStep === 'verify') {
        const parsed = parseVerificationIntent(trimmed, 6);
        if (parsed.intent === 'confirm' || parsed.intent === 'yes') {
          triggerTokenGeneration();
        } else if (parsed.intent === 'no') {
          dispatchSync({ type: 'SET_STATUS_PROMPT', prompt: t.prompts.reviewDetails });
          speakAndListenRef.current(
            [{ text: t.prompts.reviewDetails, locale: t.locale }],
            true,
            activeLang
          );
        } else {
          dispatchSync({ type: 'SET_STATUS_PROMPT', prompt: t.prompts.reviewDetails });
          speakAndListenRef.current(
            [{ text: t.prompts.reviewDetails, locale: t.locale }],
            true,
            activeLang
          );
        }
      }
    },
    [dispatchSync, handleConfirmNo, handleConfirmYes, stopActiveRecognition, triggerTokenGeneration]
  );

  const handleAutoDetectTranscript = useCallback(
    (rawTranscript: string) => {
      const trimmed = rawTranscript.trim();
      if (!trimmed) return;
      stopAllAudio();
      dispatchSync({ type: 'SET_LIVE_TRANSCRIPT', transcript: trimmed });
      const detected = detectLanguageFromSpeech(trimmed);
      const t = TRANSLATIONS[detected.language];
      const detectedLabel = `${t.nativeLabel} (${t.label})`;
      selectedLanguageRef.current = detected.language;
      const next = dispatchSync({
        type: 'SELECT_LANGUAGE',
        language: detected.language,
        prompt: t.prompts.languageSelectedAskName,
        detectedLabel,
      });
      speakAndListenRef.current(
        [{ text: t.prompts.languageSelectedAskName, locale: t.locale }],
        true,
        detected.language,
        next.sessionEpoch
      );
    },
    [dispatchSync, stopAllAudio]
  );

  const startListening = useCallback(() => {
    const current = stateRef.current;
    const isStep1AutoDetect = current.step === 1 && current.isAutoDetectingLanguage;
    if (
      (current.step === 1 && !isStep1AutoDetect) ||
      current.subStep === 'loading' ||
      current.subStep === 'token'
    ) {
      return;
    }

    stopActiveRecognition();
    if (speechCancelRef.current) {
      speechCancelRef.current();
      speechCancelRef.current = null;
    }
    cancelSpeech();

    const listenEpoch = stateRef.current.sessionEpoch;
    dispatchSync({ type: 'SET_AUDIO_STATE', audioState: 'listening' });
    armNoInputTimer();

    if (!isSpeechRecognitionSupported()) {
      return;
    }

    const activeLang = selectedLanguageRef.current ?? current.language;
    const t = TRANSLATIONS[activeLang];
    const recognitionLocale = isStep1AutoDetect ? 'en-IN' : t.locale;
    let receivedResult = false;

    recognitionHandleRef.current = startRecognitionSession({
      locale: recognitionLocale,
      onStart: () => {
        if (stateRef.current.sessionEpoch !== listenEpoch) return;
        dispatchSync({ type: 'SET_AUDIO_STATE', audioState: 'listening' });
      },
      onSpeechStart: () => {
        if (stateRef.current.sessionEpoch !== listenEpoch) return;
        armNoInputTimer();
      },
      onInterimResult: (interim) => {
        if (stateRef.current.sessionEpoch !== listenEpoch) return;
        armNoInputTimer();
        dispatchSync({ type: 'SET_INTERIM_TRANSCRIPT', transcript: interim });
      },
      onFinalResult: (finalTranscript) => {
        if (stateRef.current.sessionEpoch !== listenEpoch) return;
        receivedResult = true;
        clearNoInputTimer();
        if (stateRef.current.step === 1 && stateRef.current.isAutoDetectingLanguage) {
          handleAutoDetectTranscript(finalTranscript);
        } else {
          processTranscript(finalTranscript);
        }
      },
      onError: (errCode) => {
        if (stateRef.current.sessionEpoch !== listenEpoch) return;
        if (errCode === 'no-speech') {
          return;
        }
        if (
          errCode === 'not-allowed' ||
          errCode === 'service-not-allowed' ||
          errCode === 'unsupported'
        ) {
          clearNoInputTimer();
          dispatchSync({ type: 'SET_AUDIO_STATE', audioState: 'idle' });
        }
      },
      onEnd: () => {
        recognitionHandleRef.current = null;
        if (!receivedResult && stateRef.current.audioState === 'listening') {
          // Wait for timeout handler
        }
      },
    });
  }, [
    armNoInputTimer,
    clearNoInputTimer,
    dispatchSync,
    handleAutoDetectTranscript,
    processTranscript,
    stopActiveRecognition,
  ]);
  startListeningRef.current = startListening;

  const handleSelectLanguage = useCallback(
    (language: LanguageCode) => {
      stopAllAudio();
      clearLoadingTimer();
      const t = TRANSLATIONS[language];
      selectedLanguageRef.current = language;
      const next = dispatchSync({
        type: 'SELECT_LANGUAGE',
        language,
        prompt: t.prompts.languageSelectedAskName,
      });
      speakAndListenRef.current(
        [{ text: t.prompts.languageSelectedAskName, locale: t.locale }],
        true,
        language,
        next.sessionEpoch
      );
    },
    [clearLoadingTimer, dispatchSync, stopAllAudio]
  );

  const handleStartAutoDetect = useCallback(() => {
    stopAllAudio();
    clearLoadingTimer();
    selectedLanguageRef.current = null;
    const prompt = TRANSLATIONS.en.ui.customAutoDetectListening;
    dispatchSync({ type: 'START_AUTO_LANGUAGE_DETECT', prompt });
    playGentleChime();
    startListening();
  }, [clearLoadingTimer, dispatchSync, startListening, stopAllAudio]);

  const handleCancelAutoDetect = useCallback(() => {
    stopAllAudio();
    selectedLanguageRef.current = null;
    dispatchSync({
      type: 'CANCEL_AUTO_LANGUAGE_DETECT',
      prompt: TRANSLATIONS.en.prompts.welcomeAll,
    });
  }, [dispatchSync, stopAllAudio]);

  const handlePlayWelcome = useCallback(() => {
    stopAllAudio();
    selectedLanguageRef.current = null;
    speakAndListenRef.current(buildWelcomeSequence(), false, null);
  }, [stopAllAudio]);

  const handleInterruptSpeaking = useCallback(() => {
    stopAllAudio();
    startListening();
  }, [startListening, stopAllAudio]);

  const handleReset = useCallback(() => {
    stopAllAudio();
    clearLoadingTimer();
    selectedLanguageRef.current = null;
    dispatchSync({ type: 'RESET_KIOSK' });
  }, [clearLoadingTimer, dispatchSync, stopAllAudio]);

  // Trigger initial listening if ?autostart=1 skipped Step 1
  useEffect(() => {
    if (state.step === 2 && getInitialAutostart()) {
      const t = TRANSLATIONS[state.language];
      speakAndListenRef.current(
        [{ text: t.prompts.askName, locale: t.locale }],
        true,
        state.language,
        state.sessionEpoch
      );
    }
    return () => {
      stopAllAudio();
      clearLoadingTimer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="min-h-screen flex flex-col bg-[#F2F6F9] text-slate-950"
      data-kiosk-step={state.step}
      data-kiosk-substep={state.subStep}
      data-kiosk-lang={state.language}
      data-confirmed-name={String(state.confirmed.name)}
      data-confirmed-age={String(state.confirmed.age)}
      data-confirmed-symptoms={String(state.confirmed.symptoms)}
    >
      <KioskHeader step={state.step} language={state.language} onReset={handleReset} />

      <StepProgressBar currentStep={state.step} language={state.language} />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8">
        {state.step === 1 ? (
          <LanguageSelectScreen
            audioState={state.audioState}
            isAutoDetecting={state.isAutoDetectingLanguage}
            liveTranscript={state.liveTranscript}
            interimTranscript={state.interimTranscript}
            onSelectLanguage={handleSelectLanguage}
            onPlayWelcome={handlePlayWelcome}
            onStartAutoDetect={handleStartAutoDetect}
            onCancelAutoDetect={handleCancelAutoDetect}
            onSubmitAutoDetectTranscript={handleAutoDetectTranscript}
          />
        ) : state.subStep === 'loading' || state.subStep === 'token' ? (
          <div className="max-w-4xl mx-auto w-full">
            <FinalReviewTokenScreen
              state={state}
              onConfirmGenerate={triggerTokenGeneration}
              onEditField={handleEditField}
              onEditRestart={handleReset}
              onNextPatient={handleReset}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 flex flex-col">
              {state.step >= 2 && state.step <= 5 ? (
                <CaptureVerifyStep
                  state={state}
                  onConfirmYes={handleConfirmYes}
                  onConfirmNo={handleConfirmNo}
                />
              ) : (
                <FinalReviewTokenScreen
                  state={state}
                  onConfirmGenerate={triggerTokenGeneration}
                  onEditField={handleEditField}
                  onEditRestart={handleReset}
                  onNextPatient={handleReset}
                />
              )}
            </div>

            <div className="lg:col-span-5 flex flex-col">
              <MicrophonePanel
                language={state.language}
                audioState={state.audioState}
                statusPrompt={state.statusPrompt}
                liveTranscript={state.liveTranscript}
                interimTranscript={state.interimTranscript}
                speechSupported={speechSupported}
                onStartListening={startListening}
                onInterruptSpeaking={handleInterruptSpeaking}
                onSubmitTranscript={processTranscript}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
