export type LanguageCode = 'en' | 'hi' | 'te';

export type KioskStep = 1 | 2 | 3 | 4 | 5 | 6;

export type SubStep = 'select' | 'capture' | 'verify' | 'loading' | 'token';

export type AudioState = 'idle' | 'speaking' | 'listening' | 'processing';

export type ClarificationQuestionType = 'location' | 'onset' | 'pattern';

export type UrgentSymptomCategory =
  | 'breathing'
  | 'chest_pain'
  | 'unconscious'
  | 'severe_weakness'
  | 'speech_loss'
  | 'severe_bleeding';

export interface ConfirmedFields {
  name: boolean;
  age: boolean;
  symptoms: boolean;
  finalReview: boolean;
}

export interface PatientData {
  name: string;
  age: string;
  symptoms: string;
  originalSymptoms: string;
  normalizedSymptoms: string;
  symptomsUnclear: boolean;
  clarificationCount: number;
  lastClarificationType: ClarificationQuestionType | null;
  isUrgentSymptom: boolean;
  urgentSymptomType: UrgentSymptomCategory | null;
}

export interface TokenInfo {
  tokenNumber: number;
  department: string;
  doctor: string;
  generatedAt: string;
}

export interface KioskState {
  step: KioskStep;
  subStep: SubStep;
  language: LanguageCode;
  isAutoDetectingLanguage: boolean;
  detectedLanguageLabel: string | null;
  patientData: PatientData;
  confirmed: ConfirmedFields;
  sessionEpoch: number;
  retryCount: number;
  errorMessage: string | null;
  statusPrompt: string;
  liveTranscript: string;
  interimTranscript: string;
  audioState: AudioState;
  tokenData: TokenInfo | null;
  nextTokenSeed: number;
}

export type KioskAction =
  | { type: 'SELECT_LANGUAGE'; language: LanguageCode; prompt: string; detectedLabel?: string | null }
  | { type: 'START_AUTO_LANGUAGE_DETECT'; prompt: string }
  | { type: 'CANCEL_AUTO_LANGUAGE_DETECT'; prompt: string }
  | { type: 'SET_AUDIO_STATE'; audioState: AudioState }
  | { type: 'SET_INTERIM_TRANSCRIPT'; transcript: string }
  | { type: 'SET_LIVE_TRANSCRIPT'; transcript: string }
  | { type: 'SET_STATUS_PROMPT'; prompt: string }
  | { type: 'CAPTURE_NAME'; name: string; prompt: string }
  | { type: 'CONFIRM_NAME'; prompt: string }
  | { type: 'REJECT_NAME'; prompt: string }
  | { type: 'UPDATE_NAME_BARGE_IN'; name: string; prompt: string }
  | { type: 'CAPTURE_AGE'; age: string; prompt: string }
  | { type: 'AGE_ERROR'; errorMessage: string; prompt: string }
  | { type: 'CONFIRM_AGE'; prompt: string }
  | { type: 'REJECT_AGE'; prompt: string }
  | { type: 'UPDATE_AGE_BARGE_IN'; age: string; prompt: string }
  | {
      type: 'ASK_SYMPTOM_CLARIFICATION';
      originalSymptoms: string;
      normalizedSymptoms: string;
      clarificationType: ClarificationQuestionType;
      isUrgent: boolean;
      urgentType: UrgentSymptomCategory | null;
      prompt: string;
    }
  | {
      type: 'CAPTURE_SYMPTOMS';
      symptoms: string;
      originalSymptoms?: string;
      normalizedSymptoms?: string;
      isUnclear: boolean;
      isUrgent?: boolean;
      urgentType?: UrgentSymptomCategory | null;
      prompt: string;
    }
  | { type: 'CONFIRM_SYMPTOMS'; prompt: string }
  | { type: 'REJECT_SYMPTOMS'; prompt: string }
  | {
      type: 'UPDATE_SYMPTOMS_BARGE_IN';
      symptoms: string;
      originalSymptoms?: string;
      normalizedSymptoms?: string;
      isUnclear: boolean;
      isUrgent?: boolean;
      urgentType?: UrgentSymptomCategory | null;
      prompt: string;
    }
  | { type: 'EDIT_FIELD'; field: 'name' | 'age' | 'symptoms'; prompt: string }
  | { type: 'START_TOKEN_GENERATION'; prompt: string }
  | { type: 'COMPLETE_TOKEN_GENERATION'; tokenData: TokenInfo; prompt: string }
  | { type: 'NO_INPUT_TIMEOUT'; prompt: string }
  | { type: 'CLEAR_ERROR' }
  | { type: 'RESET_KIOSK' };
