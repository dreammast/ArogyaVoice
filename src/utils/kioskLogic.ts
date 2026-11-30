import {
  ClarificationQuestionType,
  KioskAction,
  KioskState,
  KioskStep,
  LanguageCode,
  PatientData,
  TokenInfo,
  UrgentSymptomCategory,
} from '../types/kiosk';
import { TRANSLATIONS } from './kioskTranslations';

/**
 * Normalizes Devanagari (०-९) and Telugu (౦-౯) digits into ASCII 0-9.
 */
export function normalizeDigits(input: string): string {
  return input
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/[౦-౯]/g, (d) => String(d.charCodeAt(0) - 0x0c66));
}

const NUMBER_WORDS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  hundred: 100,
  // Common Hindi transliterated age words
  das: 10,
  bees: 20,
  pachees: 25,
  tees: 30,
  chalis: 40,
  pachas: 50,
  saath: 60,
  sattar: 70,
  assi: 80,
  nabbe: 90,
  // Common Telugu transliterated age words
  padi: 10,
  iravai: 20,
  muppai: 30,
  nalabhai: 40,
  yaabhai: 50,
  arabhai: 60,
  debbai: 70,
  enabhai: 80,
  tombhai: 90,
};

/**
 * Extracts a patient's name from mixed-language (EN/HI/TE) speech transcripts.
 * Handles code-switching like "Mera naam Ramesh hai, I am 50 years old".
 */
export function extractName(rawTranscript: string): string {
  let text = rawTranscript.trim();
  if (!text) return '';

  // Remove trailing age/symptom clauses when spoken in one breath (word-boundary safe)
  text = text.replace(
    /(?:,\s*|\s+(?:and|aur|mariyu)\s+|\s+)(?:i\s+am|i'm|my\s+age\s+is|\bage\b|\bmeri\s+umar\b|\bumar\b|\bnaa\s+vayasu\b|\bvayasu\b|\b\d+\s*(?:years?\s*old|saal|సంవత్సరాలు|साल))\b.*$/i,
    ''
  );

  // Strip common multilingual intro phrases (repeatedly in case of stacked intros)
  const prefixPatterns = [
    /^(?:hello|hi|namaste|namaskaram|ji|sir|madam)\b[\s,.:-]*/i,
    /^(?:my\s+full\s+name\s+is|my\s+name\s+is|my\s+name|name\s+is|this\s+is|i\s+am|i'm|myself|call\s+me)\b[\s,.:-]*/i,
    /^(?:mera\s+poora\s+naam|mera\s+naam|mera\s+nam|mera\s+name|hamara\s+naam|naam)\b[\s,.:-]*/i,
    /^(?:मेरा\s+पूरा\s+नाम|मेरा\s+नाम|नाम|मैं)(?:\s+|$)/u,
    /^(?:naa\s+poorthi\s+peru|naa\s+peru|na\s+peru|peru|nenu)\b[\s,.:-]*/i,
    /^(?:నా\s+పూర్తి\s+పేరు|నా\s+పేరు|పేరు|నేను)(?:\s+|$)/u,
  ];

  let prev = '';
  while (prev !== text) {
    prev = text;
    for (const pat of prefixPatterns) {
      text = text.replace(pat, '').trim();
    }
  }

  // Strip common trailing polite particles across EN/HI/TE
  text = text
    .replace(/\b(?:hai|hain|hoon|hu|ji|andi|garu|sir|madam)\b[.!?,]*$/i, '')
    .replace(/(?:^|\s)(?:है|हूँ|जी|గారు|అండి)[.!?,]*$/u, '')
    .replace(/^[.,!?\s-]+|[.,!?\s-]+$/g, '')
    .trim();

  if (!text) {
    // Fallback: return cleaned original words if stripping removed everything
    const fallback = rawTranscript.replace(/[.,!?]+/g, ' ').trim();
    return fallback;
  }

  // Title-case Latin tokens while preserving Devanagari/Telugu script tokens
  return text
    .split(/\s+/)
    .map((word) => {
      if (/^[a-zA-Z]/.test(word)) {
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      }
      return word;
    })
    .join(' ');
}

export interface AgeExtractionResult {
  age: number | null;
  isValid: boolean;
  reason?: 'missing' | 'out_of_range';
}

/**
 * Parses numeric age from mixed-language speech, supporting digits,
 * negative numbers, Devanagari/Telugu numerals, and English/HI/TE words.
 */
export function extractAge(rawTranscript: string): AgeExtractionResult {
  const normalized = normalizeDigits(rawTranscript).trim();
  if (!normalized) {
    return { age: null, isValid: false, reason: 'missing' };
  }

  // Match optional minus sign + digits
  const digitMatch = normalized.match(/-?\d+/);
  if (digitMatch) {
    const parsed = parseInt(digitMatch[0], 10);
    if (Number.isNaN(parsed)) {
      return { age: null, isValid: false, reason: 'missing' };
    }
    if (parsed < 1 || parsed > 120) {
      return { age: parsed, isValid: false, reason: 'out_of_range' };
    }
    return { age: parsed, isValid: true };
  }

  // Try spoken number words (e.g., "forty five", "fifty", "zero")
  const tokens = normalized
    .toLowerCase()
    .replace(/[^a-z\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter(Boolean);

  let total = 0;
  let foundWord = false;
  for (const token of tokens) {
    if (token in NUMBER_WORDS) {
      foundWord = true;
      const val = NUMBER_WORDS[token];
      if (val === 100) {
        total = total === 0 ? 100 : total * 100;
      } else {
        total += val;
      }
    }
  }

  if (foundWord) {
    if (total < 1 || total > 120) {
      return { age: total, isValid: false, reason: 'out_of_range' };
    }
    return { age: total, isValid: true };
  }

  return { age: null, isValid: false, reason: 'missing' };
}

export type VerificationIntent =
  | { intent: 'yes' }
  | { intent: 'no' }
  | { intent: 'confirm' }
  | { intent: 'invalid_age'; reason: 'missing' | 'out_of_range' }
  | { intent: 'correction'; correctedAge?: number; correctedName?: string; correctedSymptoms?: string }
  | { intent: 'unknown' };

const YES_PATTERNS = [
  /\b(yes|yeah|yep|yup|correct|that'?s\s+right|is\s+right|all\s+right|ok|okay|sure|affirmative|confirm|confirmed)\b|^(?:right|true|fine|good)$/i,
  /\b(haan|han|ha|haan\s*ji|hanji|ji|sahi|sahi\s*hai|theek|theek\s*hai|thik|thik\s*hai|bilkul)\b/i,
  /\b(avunu|avnu|ounu|sare|sari|sarigga|nijame)\b/i,
  /(?:^|[\s,.:;!?])(?:हाँ|हां|जी|सही(?:\s*है)?|ठीक(?:\s*है)?|पुष्टि(?:\s*करें)?)(?=$|[\s,.:;!?])/u,
  /(?:^|[\s,.:;!?])(?:అవును|ఔను|సరే|నిజమే|కరెక్ట్|నిర్ధారించు|నిర్ధారించండి)(?=$|[\s,.:;!?])/u,
];

const NO_PATTERNS = [
  /\b(no|nope|nah|wrong|that'?s\s+wrong|incorrect|not\s+correct|not\s+right|not|change|retry|again|false)\b/i,
  /\b(nahi|nahin|na|galat|galat\s*hai|sahi\s+nahi(?:\s+hai)?|theek\s+nahi(?:\s+hai)?|badlo)\b/i,
  /\b(kaadu|kadu|vaddu|ledu|tappu|marchu)\b/i,
  /(?:^|[\s,.:;!?])(?:नहीं|ना|गलत(?:\s*है)?|सही\s*नहीं(?:\s*है)?|ठीक\s*नहीं(?:\s*है)?)(?=$|[\s,.:;!?])/u,
  /(?:^|[\s,.:;!?])(?:కాదు|వద్దు|లేదు|తప్పు|సరి\s*కాదు)(?=$|[\s,.:;!?])/u,
];

const CONFIRM_PATTERNS = [
  /\b(confirm|confirmed|generate|token|submit|done|finish|proceed)\b/i,
  /(?:^|[\s,.:;!?])(?:कन्फर्म|टोकन|पक्का|पुष्टि(?:\s*करें)?)(?=$|[\s,.:;!?])/u,
  /(?:^|[\s,.:;!?])(?:నిర్ధారించు|నిర్ధారించండి|టోకెన్|ఖాయం)(?=$|[\s,.:;!?])/u,
  ...YES_PATTERNS,
];

const NAME_INTRO_CLAUSE_RE =
  /\b(my\s+(?:full\s+)?name\s+is|name\s+is|call\s+me|mera\s+(?:poora\s+)?naam|naa\s+(?:poorthi\s+)?peru|na\s+peru)\b|(?:मेरा\s+(?:पूरा\s+)?नाम|నా\s+(?:పూర్తి\s+)?పేరు)/iu;

const STRIP_LEADING_NO_RE =
  /^(?:no|nope|nah|wrong|that'?s\s+wrong|incorrect|not\s+correct|not\s+right|not|nahi|nahin|na|galat\s+hai|galat|kaadu|kadu|vaddu|tappu|ledu|नहीं|ना|गलत\s*है|गलत|सही\s*नहीं\s*है|सही\s*नहीं|కాదు|వద్దు|తప్పు|లేదు)\b[\s,.:!-]*/iu;

const STRIP_LEADING_YES_RE =
  /^(?:yes|yeah|yep|yup|okay|ok|haan|han|ha|ji|avunu|sare|हाँ|हां|जी|అవును|సరే)\b[\s,.:!-]*/iu;

const REJECTION_ONLY_TOKENS_RE =
  /(?:^|[\s,.;:!?()।"-])(?:no|nope|nah|wrong|incorrect|not|correct|right|true|false|that'?s|thats|it'?s|its|this|is|are|the|please|actually|instead|change|retry|again|nahi|nahin|na|galat|sahi|theek|thik|hai|hain|badlo|kaadu|kadu|vaddu|ledu|tappu|marchu|andi|garu|नहीं|ना|गलत|सही|ठीक|है|हैं|काదు|కాదు|వద్దు|లేదు|తప్పు|సరి)(?=$|[\s,.;:!?()।"-])/giu;

function normalizeIntentText(raw: string): string {
  return raw
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strips negative, confirmation, and conversational filler tokens to test
 * whether a verification utterance contains genuine replacement patient data.
 */
function extractRemainingDataAfterRejection(text: string): string {
  const withoutTrailingInstead = text
    .replace(/\b(?:instead|actually|please)\b[.!?,।]*$/gi, '')
    .replace(STRIP_LEADING_NO_RE, '')
    .replace(/^[.,!?;:'"()।-]+|[.,!?;:'"()।-]+$/g, '')
    .trim();

  let nonNegativeResidual = withoutTrailingInstead;

  // Loop until no more standalone rejection/filler tokens remain (preserving apostrophes like that's)
  let prev = '';
  while (prev !== nonNegativeResidual) {
    prev = nonNegativeResidual;
    nonNegativeResidual = nonNegativeResidual
      .replace(REJECTION_ONLY_TOKENS_RE, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  nonNegativeResidual = nonNegativeResidual
    .replace(/[.,!?;:'"()।-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!nonNegativeResidual) {
    return '';
  }

  return withoutTrailingInstead;
}

/**
 * Context-aware verification intent parser.
 * Classification priority when verifying a field:
 *   A. Explicit correction containing new data
 *   B. Negative / reject intent (never treated as patient data)
 *   C. Positive / confirm intent
 *   D. Unrecognized response
 */
export function parseVerificationIntent(
  rawTranscript: string,
  step: KioskStep,
  currentPatientValue?: string
): VerificationIntent {
  const text = normalizeIntentText(rawTranscript);
  if (!text) return { intent: 'unknown' };

  const hasYes = YES_PATTERNS.some((re) => re.test(text));
  const hasNo = NO_PATTERNS.some((re) => re.test(text));
  const hasConfirm = CONFIRM_PATTERNS.some((re) => re.test(text));

  // Step 4 (Age Verification)
  if (step === 4) {
    const ageCheck = extractAge(text);
    // Priority A: Valid numeric age correction/candidate (e.g. "50", "No, my age is 50", "45")
    if (ageCheck.isValid && ageCheck.age !== null) {
      return { intent: 'correction', correctedAge: ageCheck.age };
    }
    if (ageCheck.reason === 'out_of_range') {
      return { intent: 'invalid_age', reason: 'out_of_range' };
    }
    // Priority B: Pure negative rejection ("No", "नहीं", "కాదు") NEVER becomes an age
    if (hasNo) return { intent: 'no' };
    // Priority C: Positive confirmation
    if (hasYes) return { intent: 'yes' };
    // Priority D: Unrecognized
    return { intent: 'unknown' };
  }

  // Step 3 (Name Verification)
  if (step === 3) {
    const hasNameIntro = NAME_INTRO_CLAUSE_RE.test(text);
    // Priority A: Explicit correction containing a new name (never pure negative words)
    if (hasNameIntro || hasNo) {
      const candidateBody = hasNo
        ? extractRemainingDataAfterRejection(text)
        : text.replace(STRIP_LEADING_YES_RE, '').replace(/^[\s,.:!-]+|[\s,.:!-]+$/g, '').trim();

      if (candidateBody.length >= 2) {
        const newName = extractName(candidateBody);
        const meaningfulResidual = extractRemainingDataAfterRejection(newName);
        const normalizedNew = newName.toLowerCase();
        const normalizedCurrent = (currentPatientValue || '').trim().toLowerCase();

        if (
          newName &&
          meaningfulResidual.length >= 2 &&
          (hasNameIntro || !normalizedCurrent || normalizedNew !== normalizedCurrent)
        ) {
          return { intent: 'correction', correctedName: newName };
        }
      }
    }
    // Priority B: Negative / reject intent
    if (hasNo) return { intent: 'no' };
    // Priority C: Positive / confirm intent
    if (hasYes) return { intent: 'yes' };
    // Priority D: Unrecognized
    return { intent: 'unknown' };
  }

  // Step 5 (Symptom Verification)
  if (step === 5) {
    // Priority A: Explicit correction containing new symptom data
    if (hasNo) {
      const candidateBody = extractRemainingDataAfterRejection(text);
      if (candidateBody.length >= 3) {
        return { intent: 'correction', correctedSymptoms: cleanSymptoms(candidateBody) };
      }
    } else if (!hasYes) {
      const analysis = evaluateSymptoms(text, 'en');
      if (analysis.matchedRuleCount > 0 || !analysis.isUnclear) {
        return { intent: 'correction', correctedSymptoms: cleanSymptoms(text) };
      }
    }
    // Priority B: Negative / reject intent
    if (hasNo) return { intent: 'no' };
    // Priority C: Positive / confirm intent
    if (hasYes) return { intent: 'yes' };
    // Priority D: Unrecognized
    return { intent: 'unknown' };
  }

  if (step === 6) {
    if (hasNo) return { intent: 'no' };
    if (hasConfirm) return { intent: 'confirm' };
    return { intent: 'unknown' };
  }

  if (hasNo) return { intent: 'no' };
  if (hasYes) return { intent: 'yes' };
  return { intent: 'unknown' };
}

interface SymptomRule {
  id: string;
  patterns: RegExp[];
  normalized: Record<LanguageCode, string>;
  urgentCategory?: UrgentSymptomCategory;
}

const URGENT_EXTRA_RULES: { category: UrgentSymptomCategory; patterns: RegExp[]; label: Record<LanguageCode, string> }[] = [
  {
    category: 'breathing',
    patterns: [
      /\b(?:trouble|difficulty|hard|unable|cannot|can't)\s+(?:in\s+)?breath(?:ing|e)(?:\s+properly)?\b/i,
      /\b(?:shortness\s+of\s+breath|breathless(?:ness)?)\b/i,
      /\bsaans\s+(?:lene\s+mein|nahi\s+aa|phool)/i,
      /(?:सांस\s+लेने\s+में\s+(?:दिक्कत|तकलीफ|परेशानी)|सांस\s+नहीं\s+आ)/u,
      /(?:ఊపిరి\s+తీసుకోవడంలో\s+(?:ఇబ్బంది|కష్టం)|ఊపిరి\s+ఆడటం\s+లేదు)/u,
      /\b(?:upiri|oopiri)\s+(?:aadadam\s+ledu|teeskodaaniki\s+ibbandi|ibbandi)\b/i,
    ],
    label: {
      en: 'Difficulty breathing',
      hi: 'सांस लेने में दिक्कत',
      te: 'ఊపిరి తీసుకోవడంలో ఇబ్బంది',
    },
  },
  {
    category: 'chest_pain',
    patterns: [
      /\b(?:chest\s+(?:pain|tightness|pressure|burning)|pain\s+in\s+(?:my\s+)?chest)\b/i,
      /\b(?:seene|chhati|chhaati)\s+(?:mein|me)\s+(?:dard|jalan)\b/i,
      /(?:सीने|छाती)\s+में\s+(?:दर्द|जलन|जकड़न)/u,
      /(?:ఛాతీ|గుండె)\s*(?:లో)?\s*(?:నొప్పి|మంట|బిగుతు)/u,
      /\b(?:chhati|chest)\s+(?:lo\s+)?noppi\b/i,
    ],
    label: {
      en: 'Chest pain',
      hi: 'सीने में दर्द',
      te: 'ఛాతీలో నొప్పి',
    },
  },
  {
    category: 'unconscious',
    patterns: [
      /\b(?:unconscious|loss\s+of\s+consciousness|lost\s+consciousness|fainted|passed\s+out|behosh)\b/i,
      /(?:बेहोश|बेहोशी)/u,
      /(?:స్పృహ\s+తప్పింది|కళ్ళు\s+తిరిగి\s+పడిపో)/u,
      /\bspruha\s+tappindi\b/i,
    ],
    label: {
      en: 'Loss of consciousness / fainting',
      hi: 'बेहोशी / चक्कर आकर गिरना',
      te: 'స్పృహ తప్పడం',
    },
  },
  {
    category: 'severe_weakness',
    patterns: [
      /\b(?:sudden\s+(?:severe\s+)?weakness|severe\s+weakness|paralysis|cannot\s+move\s+(?:arm|leg|hand|side)|one\s+side\s+weak)\b/i,
      /(?:अचानक\s+(?:बहुत\s+)?कमजोरी|लकवा)/u,
      /(?:హఠాత్తుగా\s+తీవ్రమైన\s+నీరసం|పక్షవాతం)/u,
    ],
    label: {
      en: 'Sudden severe weakness',
      hi: 'अचानक गंभीर कमजोरी',
      te: 'హఠాత్తుగా తీవ్రమైన నీరసం',
    },
  },
  {
    category: 'speech_loss',
    patterns: [
      /\b(?:cannot\s+speak|unable\s+to\s+speak|inability\s+to\s+speak|slurred\s+speech|lost\s+speech)\b/i,
      /\bbol\s+nahi\s+pa\s+rah/i,
      /(?:बोल\s+नहीं\s+पा\s+रह|बोलने\s+में\s+असमर्थ)/u,
      /(?:మాట్లాడలేకపోతున్న|మాట\s+రావడం\s+లేదు)/u,
    ],
    label: {
      en: 'Difficulty or inability speaking',
      hi: 'बोलने में असमर्थता / कठिनाई',
      te: 'మాట్లాడటంలో ఇబ్బంది / మాట రాకపోవడం',
    },
  },
  {
    category: 'severe_bleeding',
    patterns: [
      /\b(?:severe\s+bleeding|uncontrolled\s+bleeding|heavy\s+bleeding|bleeding\s+heavily|won'?t\s+stop\s+bleeding)\b/i,
      /(?:तेज\s+खून|ज्यादा\s+खून\s+बह|खून\s+नहीं\s+रुक)/u,
      /(?:తీవ్రమైన\s+రక్తస్రావం|రక్తం\s+ఆగడం\s+లేదు)/u,
    ],
    label: {
      en: 'Severe bleeding',
      hi: 'तेज रक्तस्राव',
      te: 'తీవ్రమైన రక్తస్రావం',
    },
  },
];

const SYMPTOM_RULES: SymptomRule[] = [
  {
    id: 'breathing',
    patterns: URGENT_EXTRA_RULES[0].patterns,
    normalized: URGENT_EXTRA_RULES[0].label,
    urgentCategory: 'breathing',
  },
  {
    id: 'chest_pain',
    patterns: URGENT_EXTRA_RULES[1].patterns,
    normalized: URGENT_EXTRA_RULES[1].label,
    urgentCategory: 'chest_pain',
  },
  {
    id: 'unconscious',
    patterns: URGENT_EXTRA_RULES[2].patterns,
    normalized: URGENT_EXTRA_RULES[2].label,
    urgentCategory: 'unconscious',
  },
  {
    id: 'severe_weakness',
    patterns: URGENT_EXTRA_RULES[3].patterns,
    normalized: URGENT_EXTRA_RULES[3].label,
    urgentCategory: 'severe_weakness',
  },
  {
    id: 'speech_loss',
    patterns: URGENT_EXTRA_RULES[4].patterns,
    normalized: URGENT_EXTRA_RULES[4].label,
    urgentCategory: 'speech_loss',
  },
  {
    id: 'severe_bleeding',
    patterns: URGENT_EXTRA_RULES[5].patterns,
    normalized: URGENT_EXTRA_RULES[5].label,
    urgentCategory: 'severe_bleeding',
  },
  {
    id: 'head_pain',
    patterns: [
      /\b(?:head\s*ache|head\s+pain|head\s+is\s+(?:hurting|paining|aching)|pain\s+in\s+(?:my\s+)?head)\b/i,
      /\b(?:sir|sar)\s+(?:mein|me)?\s*(?:dard|pain)\b/i,
      /(?:सिर\s+(?:में\s+)?दर्द|सर\s+(?:में\s+)?दर्द)/u,
      /\b(?:thala|tala)\s*noppi\b/i,
      /(?:తలనొప్పి|తల\s*నొప్పిగా|తల\s*నొప్పి)/u,
    ],
    normalized: {
      en: 'Head pain',
      hi: 'सिर में दर्द',
      te: 'తల నొప్పి',
    },
  },
  {
    id: 'stomach_burning',
    patterns: [
      /\b(?:stomach|tummy|abdomen|belly|pet|kadupu)\b[^.!?]*\b(?:burn(?:ing)?|jal\s+rah[aie]|jalan|manta|mantaga)\b/i,
      /\b(?:burn(?:ing)?|jal\s+rah[aie]|jalan|manta|mantaga)\b[^.!?]*\b(?:stomach|tummy|abdomen|belly|pet|kadupu)\b/i,
      /(?:पेट|पेठ)[^।.!?]*(?:जल\s*रह|जलन)/u,
      /(?:కడుపు|కడుపులో)[^.!?]*(?:మంట|మంటగా)/u,
    ],
    normalized: {
      en: 'Burning sensation in the stomach',
      hi: 'पेट में जलन',
      te: 'కడుపులో మంట',
    },
  },
  {
    id: 'stomach_pain',
    patterns: [
      /\b(?:stomach|tummy|abdomen|belly|pet|kadupu)\s*(?:mein|me|lo)?\s*(?:pain|ache|hurting|dard|noppi)\b/i,
      /\bpain\s+in\s+(?:my\s+)?(?:stomach|abdomen|belly)\b/i,
      /(?:पेट\s+(?:में\s+)?दर्द)/u,
      /(?:కడుపు\s*(?:లో)?\s*నొప్పి)/u,
    ],
    normalized: {
      en: 'Stomach pain',
      hi: 'पेट में दर्द',
      te: 'కడుపు నొప్పి',
    },
  },
  {
    id: 'dizziness',
    patterns: [
      /\b(?:dizzy|dizziness|lightheaded|giddy|room\s+is\s+spinning|head\s+is\s+spinning|spinning\s+sensation)\b/i,
      /\bchakkar\b/i,
      /चक्कर/u,
      /\b(?:thala|tala)\s*tirugut(?:ondi|unna)/i,
      /(?:తల\s*తిరుగుతోంది|తల\s*తిరగడం|కళ్ళు\s*తిరుగు)/u,
    ],
    normalized: {
      en: 'Dizziness / spinning sensation',
      hi: 'चक्कर आना',
      te: 'తల తిరగడం',
    },
  },
  {
    id: 'body_pain',
    patterns: [
      /\b(?:body|badan|shareer)\s*(?:mein|me|lo)?\s*(?:is\s+)?(?:pain(?:ing)?|ach(?:ing|e)|hurting|dard|noppi)\b/i,
      /\bbody\s+pain\b/i,
      /(?:शरीर|बदन)\s+(?:में\s+)?दर्द/u,
      /(?:శరీరం|ఒళ్ళు)\s*(?:నొప్పి|నొప్పులు)/u,
    ],
    normalized: {
      en: 'Body pain',
      hi: 'शरीर में दर्द',
      te: 'శరీరం నొప్పి',
    },
  },
  {
    id: 'fever',
    patterns: [
      /\b(?:fever|high\s+temperature|temperature|bukhar|bukhaar|jwaram)\b/i,
      /बुखार/u,
      /జ్వరం/u,
    ],
    normalized: {
      en: 'Fever',
      hi: 'बुखार',
      te: 'జ్వరం',
    },
  },
  {
    id: 'cough',
    patterns: [/\b(?:cough(?:ing)?|khansi|khasi|daggu)\b/i, /खांसी|खाँसी/u, /దగ్గు/u],
    normalized: {
      en: 'Cough',
      hi: 'खांसी',
      te: 'దగ్గు',
    },
  },
  {
    id: 'cold',
    patterns: [/\b(?:cold|runny\s+nose|blocked\s+nose|zukam|zukaam|jukam|jalubu)\b/i, /जुकाम|ज़ुकाम|सर्दी/u, /జలుబు/u],
    normalized: {
      en: 'Cold / nasal congestion',
      hi: 'जुकाम / सर्दी',
      te: 'జలుబు',
    },
  },
  {
    id: 'weakness',
    patterns: [
      /\b(?:weakness|feel(?:ing)?\s+weak|tiredness|fatigue|kamzori|kamjori|neerasam|nirasam)\b/i,
      /कमजोरी|कमज़ोरी/u,
      /నీరసం|బలహీనత/u,
    ],
    normalized: {
      en: 'Weakness',
      hi: 'कमजोरी',
      te: 'నీరసం',
    },
  },
  {
    id: 'vomiting',
    patterns: [/\b(?:vomit(?:ing)?|nausea|throwing\s+up|ulti|vaantulu|vantulu)\b/i, /उल्टी|उल्टियां|मतली/u, /వాంతులు|వికారం/u],
    normalized: {
      en: 'Vomiting / nausea',
      hi: 'उल्टी / मतली',
      te: 'వాంతులు / వికారం',
    },
  },
  {
    id: 'throat',
    patterns: [/\b(?:sore\s+throat|throat\s+(?:pain|ache|irritation)|gale\s+mein|gala\s+kharab|gontu\s+noppi)\b/i, /गले\s+में/u, /గొంతు/u],
    normalized: {
      en: 'Throat discomfort',
      hi: 'गले में दर्द / खराश',
      te: 'గొంతు నొప్పి',
    },
  },
  {
    id: 'ear_pain',
    patterns: [/\b(?:ear\s*(?:pain|ache)|kaan\s+(?:mein\s+)?dard|chevi\s+noppi)\b/i, /कान\s+(?:में\s+)?दर्द/u, /చెవి\s*నొప్పి/u],
    normalized: {
      en: 'Ear pain',
      hi: 'कान में दर्द',
      te: 'చెవి నొప్పి',
    },
  },
  {
    id: 'knee_back_joint',
    patterns: [
      /\b(?:knee|back|joint)\s*(?:pain|ache|hurting)\b|\b(?:ghutne|kamar)\s+(?:mein\s+)?dard\b|\b(?:nadumu|mokaalu)\s+noppi\b/i,
      /(?:कमर|घुटने|जोड़ों)\s+(?:में\s+)?दर्द/u,
      /(?:నడుము|మోకాలు|కీళ్ళ)\s*నొప్పి/u,
    ],
    normalized: {
      en: 'Joint / back pain',
      hi: 'कमर / जोड़ों में दर्द',
      te: 'నడుము / కీళ్ల నొప్పి',
    },
  },
  {
    id: 'skin',
    patterns: [/\b(?:skin\s+rash|rash|itching|khujli|durada)\b/i, /खुजली|दाने/u, /దురద|దద్దుర్లు/u],
    normalized: {
      en: 'Skin rash / itching',
      hi: 'त्वचा पर चकत्ते / खुजली',
      te: 'చర్మంపై దద్దుర్లు / దురద',
    },
  },
];

const VAGUE_PHRASE_PATTERNS = [
  /^(?:i\s+)?(?:feel|am\s+feel(?:ing)?)\s+(?:bad|unwell|sick|ill|not\s+good|not\s+well|terrible|weird|funny|uncomfortable)[.!?]*$/i,
  /^(?:i\s+am\s+uncomfortable|something\s+is\s+wrong|not\s+feeling\s+well|feeling\s+bad|feel\s+bad|not\s+good|unwell|sick|ill|problem|some\s+problem|health\s+issue|don'?t\s+know|not\s+sure)[.!?]*$/i,
  /^(?:tabiyat\s+kharab(?:\s+hai)?|tabiyat\s+theek\s+nahi(?:\s+hai)?|acha\s+nahi\s+lag\s+raha(?:\s+hai)?|theek\s+nahi\s+lag\s+raha(?:\s+hai)?|bimar\s+hoon|bimar|kuch\s+gadbad\s+hai)[.!?]*$/i,
  /^(?:तबीयत\s+खराब(?:\s+है)?|अच्छा\s+नहीं\s+लग\s+रहा(?:\s+है)?|मुझे\s+अच्छा\s+नहीं\s+लग\s+रहा(?:\s+है)?|मुझे\s+ठीक\s+नहीं\s+लग\s+रहा(?:\s+है)?|बीमार(?:\s+हूँ)?)[।.!?]*$/u,
  /^(?:naaku\s+)?(?:baagoledu|bagoledu|baledu|ontlo\s+bagoledu|naku\s+baledu|ibbandiga\s+undi|edho\s+problem)[.!?]*$/i,
  /^(?:నాకు\s+)?(?:బాగోలేదు|ఒంట్లో\s+బాగోలేదు|బాలేదు|ఇబ్బందిగా\s+ఉంది|ఏదో\s+ఇబ్బందిగా\s+ఉంది)[.!?]*$/u,
];

export function cleanSymptoms(rawTranscript: string): string {
  let cleaned = rawTranscript.trim();
  cleaned = cleaned
    .replace(/^(?:i\s+am\s+feel(?:ing)?|i\s+feel)\s+/i, 'Feeling ')
    .replace(/^(?:i\s+have|i\s+am\s+having|i'm\s+having|suffering\s+from|experiencing|mujhe|mere\s+ko|naku|naaku)\s+/i, '')
    .replace(/^(?:मुझे|मेरे\s+को|నాకు)\s+/u, '')
    .replace(/[.!?।,]+$/g, '')
    .trim();
  if (!cleaned) return rawTranscript.trim();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export interface SymptomAnalysisResult {
  cleaned: string;
  original: string;
  normalized: string;
  localizedNormalized: string;
  isUnclear: boolean;
  needsClarification: boolean;
  isUrgent: boolean;
  urgentType: UrgentSymptomCategory | null;
  matchedRuleCount: number;
}

export function detectUrgentSymptom(rawTranscript: string): {
  isUrgent: boolean;
  urgentType: UrgentSymptomCategory | null;
} {
  for (const rule of URGENT_EXTRA_RULES) {
    if (rule.patterns.some((re) => re.test(rawTranscript))) {
      return { isUrgent: true, urgentType: rule.category };
    }
  }
  return { isUrgent: false, urgentType: null };
}

/**
 * Deterministic natural-language symptom understanding & normalization.
 * Preserves the patient's original spoken words, maps colloquial EN/HI/TE and
 * code-switched expressions to concise plain-language descriptions without
 * inventing diagnoses, flags unclear phrases for clarification, and detects urgent safety signs.
 */
export function evaluateSymptoms(
  rawTranscript: string,
  language: LanguageCode = 'en'
): SymptomAnalysisResult {
  const original = rawTranscript.trim();
  if (!original) {
    return {
      cleaned: '',
      original: '',
      normalized: '',
      localizedNormalized: '',
      isUnclear: true,
      needsClarification: true,
      isUrgent: false,
      urgentType: null,
      matchedRuleCount: 0,
    };
  }

  const urgentCheck = detectUrgentSymptom(original);
  const matchedRules: SymptomRule[] = [];
  for (const rule of SYMPTOM_RULES) {
    if (rule.patterns.some((re) => re.test(original))) {
      matchedRules.push(rule);
    }
  }

  if (matchedRules.length > 0) {
    const enJoin = matchedRules.map((r) => r.normalized.en).join(' and ');
    const locJoin = matchedRules.map((r) => r.normalized[language]).join(
      language === 'en' ? ' and ' : language === 'hi' ? ' और ' : ' మరియు '
    );
    return {
      cleaned: locJoin,
      original,
      normalized: enJoin,
      localizedNormalized: locJoin,
      isUnclear: false,
      needsClarification: false,
      isUrgent: urgentCheck.isUrgent,
      urgentType: urgentCheck.urgentType,
      matchedRuleCount: matchedRules.length,
    };
  }

  const cleaned = cleanSymptoms(original);
  const matchesVaguePattern = VAGUE_PHRASE_PATTERNS.some((re) => re.test(original));
  const wordCount = original.split(/\s+/).filter(Boolean).length;
  const isUnclear = matchesVaguePattern || wordCount <= 3 || urgentCheck.isUrgent === false && /wrong|uncomfortable|kharab|baagoledu|bagoledu|baledu|బాగోలేదు|अच्छा नहीं/i.test(original);

  return {
    cleaned,
    original,
    normalized: cleaned,
    localizedNormalized: cleaned,
    isUnclear,
    needsClarification: isUnclear && !urgentCheck.isUrgent,
    isUrgent: urgentCheck.isUrgent,
    urgentType: urgentCheck.urgentType,
    matchedRuleCount: 0,
  };
}

export function getNextClarificationQuestionType(
  lastAsked: ClarificationQuestionType | null
): ClarificationQuestionType {
  if (!lastAsked) return 'location';
  if (lastAsked === 'location') return 'onset';
  return 'pattern';
}

export function getClarificationQuestionPrompt(
  type: ClarificationQuestionType,
  language: LanguageCode
): string {
  const t = TRANSLATIONS[language];
  if (type === 'location') return t.prompts.symptomClarifyLocation;
  if (type === 'onset') return t.prompts.symptomClarifyOnset;
  return t.prompts.symptomClarifyPattern;
}

/**
 * Combines initial vague wording with a clarification response, re-evaluating
 * normalization, unclear status, and urgent flags cleanly.
 */
export function evaluateClarifiedSymptoms(
  previousOriginal: string,
  followUpTranscript: string,
  language: LanguageCode = 'en'
): SymptomAnalysisResult {
  const combinedOriginal = previousOriginal
    ? `${previousOriginal} — ${followUpTranscript.trim()}`
    : followUpTranscript.trim();

  // First evaluate just the new clarification answer for clear symptom keywords
  const answerAnalysis = evaluateSymptoms(followUpTranscript, language);
  const combinedAnalysis = evaluateSymptoms(combinedOriginal, language);

  if (answerAnalysis.matchedRuleCount > 0 || !answerAnalysis.isUnclear) {
    return {
      ...combinedAnalysis,
      cleaned:
        answerAnalysis.matchedRuleCount > 0
          ? combinedAnalysis.localizedNormalized
          : cleanSymptoms(combinedOriginal),
      original: combinedOriginal,
      isUnclear: false,
      needsClarification: false,
      isUrgent: combinedAnalysis.isUrgent || answerAnalysis.isUrgent,
      urgentType: combinedAnalysis.urgentType ?? answerAnalysis.urgentType,
    };
  }

  return {
    ...combinedAnalysis,
    cleaned: cleanSymptoms(combinedOriginal),
    original: combinedOriginal,
    normalized: cleanSymptoms(combinedOriginal),
    localizedNormalized: cleanSymptoms(combinedOriginal),
    isUnclear: true,
    needsClarification: true,
  };
}

/**
 * Assigns an OP Department and Doctor deterministically from normalized or raw symptoms.
 */
export function assignDoctorAndToken(
  symptoms: string,
  tokenNumber: number,
  now: Date = new Date()
): TokenInfo {
  const lower = symptoms.toLowerCase();
  let department = 'General Medicine';
  let doctor = 'Dr. Rao';

  if (/(chest|heart|bp|blood pressure|palpitation)/.test(lower)) {
    department = 'Cardiology';
    doctor = 'Dr. Sharma';
  } else if (/(bone|joint|knee|back|fracture|orthoped|shoulder)/.test(lower)) {
    department = 'Orthopedics';
    doctor = 'Dr. Reddy';
  } else if (/(eye|vision|aankh|kanthi|sight)/.test(lower)) {
    department = 'Ophthalmology';
    doctor = 'Dr. Iyer';
  } else if (/(ear|throat|nose|sinus|gala|kaan|gontu|chevi)/.test(lower)) {
    department = 'ENT';
    doctor = 'Dr. Nair';
  } else if (/(skin|rash|itching|allergy|khujli)/.test(lower)) {
    department = 'Dermatology';
    doctor = 'Dr. Kapoor';
  } else if (/(stomach|gastric|abdomen|pet|kadupu|vomit|ulti|vaantulu|diarrhea|burning sensation in the stomach)/.test(lower)) {
    department = 'Gastroenterology';
    doctor = 'Dr. Verma';
  }

  const generatedAt = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return {
    tokenNumber,
    department,
    doctor,
    generatedAt,
  };
}

/**
 * Automatically detects whether the user is speaking English, Hindi, or Telugu
 * from Unicode script, explicit language mentions, or Romanized keywords.
 */
export function detectLanguageFromSpeech(rawTranscript: string): {
  language: LanguageCode;
  confidence: 'high' | 'medium';
} {
  const text = rawTranscript.trim();
  if (!text) {
    return { language: 'en', confidence: 'medium' };
  }

  // 1. Native script detection (100% certain)
  if (/[\u0900-\u097F]/.test(text)) {
    return { language: 'hi', confidence: 'high' };
  }
  if (/[\u0C00-\u0C7F]/.test(text)) {
    return { language: 'te', confidence: 'high' };
  }

  const lower = text.toLowerCase();

  // 2. Explicit language name spoken
  if (/\b(hindi|hindee|hindustani)\b/.test(lower)) {
    return { language: 'hi', confidence: 'high' };
  }
  if (/\b(telugu|telgu|thelagu)\b/.test(lower)) {
    return { language: 'te', confidence: 'high' };
  }
  if (/\b(english|inglish|angrezi)\b/.test(lower)) {
    return { language: 'en', confidence: 'high' };
  }

  // 3. Score Romanized Hindi vs Telugu vs English tokens
  const hindiTokens = [
    'mera', 'meri', 'naam', 'nam', 'namaste', 'namaskar', 'haan', 'han',
    'nahi', 'nahin', 'umar', 'saal', 'bukhar', 'bukhaar', 'dard', 'khansi',
    'tabiyat', 'mujhe', 'mere', 'hai', 'hoon', 'hain', 'chahiye', 'kya',
    'kaise', 'madad', 'bolna', 'baat', 'karna', 'karni', 'bimar', 'ji',
  ];
  const teluguTokens = [
    'naa', 'naku', 'naaku', 'peru', 'namaskaram', 'avunu', 'kaadu', 'kadu',
    'vayasu', 'jwaram', 'noppi', 'daggu', 'jalubu', 'bagoledu', 'baagoledu',
    'baledu', 'cheppandi', 'dayachesi', 'garu', 'andi', 'kavali', 'nenu',
    'matladali', 'samasya', 'talanoppi', 'kadupu', 'ela', 'unnaru', 'undi',
  ];
  const englishTokens = [
    'hello', 'hi', 'my', 'name', 'is', 'am', 'years', 'old', 'age',
    'fever', 'pain', 'headache', 'cough', 'cold', 'please', 'help',
    'register', 'token', 'doctor', 'problem', 'facing', 'today', 'need',
  ];

  const words = lower.replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
  let hiScore = 0;
  let teScore = 0;
  let enScore = 0;

  for (const w of words) {
    if (hindiTokens.includes(w)) hiScore += 1;
    if (teluguTokens.includes(w)) teScore += 1;
    if (englishTokens.includes(w)) enScore += 1;
  }

  if (hiScore > teScore && hiScore > enScore) {
    return { language: 'hi', confidence: hiScore >= 2 ? 'high' : 'medium' };
  }
  if (teScore > hiScore && teScore > enScore) {
    return { language: 'te', confidence: teScore >= 2 ? 'high' : 'medium' };
  }
  if (hiScore > 0 && hiScore >= teScore && enScore === 0) {
    return { language: 'hi', confidence: 'medium' };
  }
  if (teScore > 0 && teScore > hiScore && enScore === 0) {
    return { language: 'te', confidence: 'medium' };
  }

  return { language: 'en', confidence: enScore >= 1 ? 'high' : 'medium' };
}

function createEmptyPatientData(): PatientData {
  return {
    name: '',
    age: '',
    symptoms: '',
    originalSymptoms: '',
    normalizedSymptoms: '',
    symptomsUnclear: false,
    clarificationCount: 0,
    lastClarificationType: null,
    isUrgentSymptom: false,
    urgentSymptomType: null,
  };
}

export function createInitialKioskState(
  initialLanguage: LanguageCode = 'en',
  autostart = false,
  tokenSeed = 42,
  sessionEpoch = 0
): KioskState {
  const strings = TRANSLATIONS[initialLanguage];
  return {
    step: autostart ? 2 : 1,
    subStep: autostart ? 'capture' : 'select',
    language: initialLanguage,
    isAutoDetectingLanguage: false,
    detectedLanguageLabel: null,
    patientData: createEmptyPatientData(),
    confirmed: {
      name: false,
      age: false,
      symptoms: false,
      finalReview: false,
    },
    sessionEpoch,
    retryCount: 0,
    errorMessage: null,
    statusPrompt: autostart ? strings.prompts.askName : strings.prompts.welcomeAll,
    liveTranscript: '',
    interimTranscript: '',
    audioState: 'idle',
    tokenData: null,
    nextTokenSeed: tokenSeed,
  };
}

export function kioskReducer(state: KioskState, action: KioskAction): KioskState {
  switch (action.type) {
    case 'SELECT_LANGUAGE':
      return {
        ...state,
        step: 2,
        subStep: 'capture',
        language: action.language,
        isAutoDetectingLanguage: false,
        detectedLanguageLabel: action.detectedLabel ?? null,
        patientData: createEmptyPatientData(),
        confirmed: { name: false, age: false, symptoms: false, finalReview: false },
        sessionEpoch: state.sessionEpoch + 1,
        retryCount: 0,
        errorMessage: null,
        statusPrompt: action.prompt,
        liveTranscript: '',
        interimTranscript: '',
        tokenData: null,
      };

    case 'START_AUTO_LANGUAGE_DETECT':
      return {
        ...state,
        step: 1,
        subStep: 'select',
        isAutoDetectingLanguage: true,
        detectedLanguageLabel: null,
        sessionEpoch: state.sessionEpoch + 1,
        errorMessage: null,
        statusPrompt: action.prompt,
        liveTranscript: '',
        interimTranscript: '',
      };

    case 'CANCEL_AUTO_LANGUAGE_DETECT':
      return {
        ...state,
        step: 1,
        subStep: 'select',
        isAutoDetectingLanguage: false,
        sessionEpoch: state.sessionEpoch + 1,
        errorMessage: null,
        statusPrompt: action.prompt,
        liveTranscript: '',
        interimTranscript: '',
      };

    case 'SET_AUDIO_STATE':
      return {
        ...state,
        audioState: action.audioState,
      };

    case 'SET_INTERIM_TRANSCRIPT':
      return {
        ...state,
        interimTranscript: action.transcript,
      };

    case 'SET_LIVE_TRANSCRIPT':
      return {
        ...state,
        liveTranscript: action.transcript,
        interimTranscript: '',
      };

    case 'SET_STATUS_PROMPT':
      return {
        ...state,
        statusPrompt: action.prompt,
      };

    case 'CAPTURE_NAME':
      return {
        ...state,
        step: 3,
        subStep: 'verify',
        patientData: {
          ...state.patientData,
          name: action.name,
        },
        confirmed: {
          ...state.confirmed,
          name: false,
          finalReview: false,
        },
        sessionEpoch: state.sessionEpoch + 1,
        errorMessage: null,
        statusPrompt: action.prompt,
        interimTranscript: '',
      };

    case 'CONFIRM_NAME':
      if (state.step !== 3 || state.subStep !== 'verify' || state.confirmed.name) {
        return state;
      }
      return {
        ...state,
        step: 4,
        subStep: 'capture',
        confirmed: {
          ...state.confirmed,
          name: true,
        },
        sessionEpoch: state.sessionEpoch + 1,
        retryCount: 0,
        errorMessage: null,
        statusPrompt: action.prompt,
        liveTranscript: '',
        interimTranscript: '',
      };

    case 'REJECT_NAME':
      return {
        ...state,
        step: 2,
        subStep: 'capture',
        patientData: {
          ...state.patientData,
          name: '',
        },
        confirmed: {
          ...state.confirmed,
          name: false,
          finalReview: false,
        },
        sessionEpoch: state.sessionEpoch + 1,
        retryCount: state.retryCount + 1,
        errorMessage: null,
        statusPrompt: action.prompt,
        liveTranscript: '',
        interimTranscript: '',
      };

    case 'UPDATE_NAME_BARGE_IN':
      return {
        ...state,
        step: 3,
        subStep: 'verify',
        patientData: {
          ...state.patientData,
          name: action.name,
        },
        confirmed: {
          ...state.confirmed,
          name: false,
          finalReview: false,
        },
        sessionEpoch: state.sessionEpoch + 1,
        errorMessage: null,
        statusPrompt: action.prompt,
        interimTranscript: '',
      };

    case 'CAPTURE_AGE':
      return {
        ...state,
        step: 4,
        subStep: 'verify',
        patientData: {
          ...state.patientData,
          age: action.age,
        },
        confirmed: {
          ...state.confirmed,
          age: false,
          finalReview: false,
        },
        sessionEpoch: state.sessionEpoch + 1,
        errorMessage: null,
        statusPrompt: action.prompt,
        interimTranscript: '',
      };

    case 'AGE_ERROR':
      return {
        ...state,
        step: 4,
        subStep: 'capture',
        confirmed: {
          ...state.confirmed,
          age: false,
        },
        sessionEpoch: state.sessionEpoch + 1,
        retryCount: state.retryCount + 1,
        errorMessage: action.errorMessage,
        statusPrompt: action.prompt,
        interimTranscript: '',
      };

    case 'CONFIRM_AGE':
      if (state.step !== 4 || state.subStep !== 'verify' || state.confirmed.age) {
        return state;
      }
      return {
        ...state,
        step: 5,
        subStep: 'capture',
        confirmed: {
          ...state.confirmed,
          age: true,
        },
        sessionEpoch: state.sessionEpoch + 1,
        retryCount: 0,
        errorMessage: null,
        statusPrompt: action.prompt,
        liveTranscript: '',
        interimTranscript: '',
      };

    case 'REJECT_AGE':
      return {
        ...state,
        step: 4,
        subStep: 'capture',
        patientData: {
          ...state.patientData,
          age: '',
        },
        confirmed: {
          ...state.confirmed,
          age: false,
          finalReview: false,
        },
        sessionEpoch: state.sessionEpoch + 1,
        retryCount: state.retryCount + 1,
        errorMessage: null,
        statusPrompt: action.prompt,
        liveTranscript: '',
        interimTranscript: '',
      };

    case 'UPDATE_AGE_BARGE_IN':
      return {
        ...state,
        step: 4,
        subStep: 'verify',
        patientData: {
          ...state.patientData,
          age: action.age,
        },
        confirmed: {
          ...state.confirmed,
          age: false,
          finalReview: false,
        },
        sessionEpoch: state.sessionEpoch + 1,
        errorMessage: null,
        statusPrompt: action.prompt,
        interimTranscript: '',
      };

    case 'ASK_SYMPTOM_CLARIFICATION':
      return {
        ...state,
        step: 5,
        subStep: 'capture',
        patientData: {
          ...state.patientData,
          symptoms: action.normalizedSymptoms,
          originalSymptoms: action.originalSymptoms,
          normalizedSymptoms: action.normalizedSymptoms,
          symptomsUnclear: true,
          clarificationCount: state.patientData.clarificationCount + 1,
          lastClarificationType: action.clarificationType,
          isUrgentSymptom: action.isUrgent,
          urgentSymptomType: action.urgentType,
        },
        confirmed: {
          ...state.confirmed,
          symptoms: false,
          finalReview: false,
        },
        sessionEpoch: state.sessionEpoch + 1,
        errorMessage: null,
        statusPrompt: action.prompt,
        interimTranscript: '',
      };

    case 'CAPTURE_SYMPTOMS':
      return {
        ...state,
        step: 5,
        subStep: 'verify',
        patientData: {
          ...state.patientData,
          symptoms: action.symptoms,
          originalSymptoms: action.originalSymptoms ?? action.symptoms,
          normalizedSymptoms: action.normalizedSymptoms ?? action.symptoms,
          symptomsUnclear: action.isUnclear,
          clarificationCount: 0,
          lastClarificationType: null,
          isUrgentSymptom: action.isUrgent ?? false,
          urgentSymptomType: action.urgentType ?? null,
        },
        confirmed: {
          ...state.confirmed,
          symptoms: false,
          finalReview: false,
        },
        sessionEpoch: state.sessionEpoch + 1,
        errorMessage: null,
        statusPrompt: action.prompt,
        interimTranscript: '',
      };

    case 'CONFIRM_SYMPTOMS':
      if (state.step !== 5 || state.subStep !== 'verify' || state.confirmed.symptoms) {
        return state;
      }
      return {
        ...state,
        step: 6,
        subStep: 'verify',
        confirmed: {
          ...state.confirmed,
          symptoms: true,
        },
        sessionEpoch: state.sessionEpoch + 1,
        retryCount: 0,
        errorMessage: null,
        statusPrompt: action.prompt,
        liveTranscript: '',
        interimTranscript: '',
      };

    case 'REJECT_SYMPTOMS':
      // Reset clarification counter and mark unconfirmed; never store negative text as symptom
      return {
        ...state,
        step: 5,
        subStep: 'capture',
        patientData: {
          ...state.patientData,
          clarificationCount: 0,
          lastClarificationType: null,
        },
        confirmed: {
          ...state.confirmed,
          symptoms: false,
          finalReview: false,
        },
        sessionEpoch: state.sessionEpoch + 1,
        retryCount: state.retryCount + 1,
        errorMessage: null,
        statusPrompt: action.prompt,
        liveTranscript: '',
        interimTranscript: '',
      };

    case 'UPDATE_SYMPTOMS_BARGE_IN':
      return {
        ...state,
        step: 5,
        subStep: 'verify',
        patientData: {
          ...state.patientData,
          symptoms: action.symptoms,
          originalSymptoms: action.originalSymptoms ?? action.symptoms,
          normalizedSymptoms: action.normalizedSymptoms ?? action.symptoms,
          symptomsUnclear: action.isUnclear,
          clarificationCount: 0,
          lastClarificationType: null,
          isUrgentSymptom: action.isUrgent ?? false,
          urgentSymptomType: action.urgentType ?? null,
        },
        confirmed: {
          ...state.confirmed,
          symptoms: false,
          finalReview: false,
        },
        sessionEpoch: state.sessionEpoch + 1,
        errorMessage: null,
        statusPrompt: action.prompt,
        interimTranscript: '',
      };

    case 'EDIT_FIELD': {
      const targetStep: KioskStep =
        action.field === 'name' ? 2 : action.field === 'age' ? 4 : 5;
      return {
        ...state,
        step: targetStep,
        subStep: 'capture',
        patientData:
          action.field === 'symptoms'
            ? {
                ...state.patientData,
                clarificationCount: 0,
                lastClarificationType: null,
              }
            : state.patientData,
        confirmed: {
          ...state.confirmed,
          [action.field]: false,
          finalReview: false,
        },
        sessionEpoch: state.sessionEpoch + 1,
        errorMessage: null,
        statusPrompt: action.prompt,
        liveTranscript: '',
        interimTranscript: '',
      };
    }

    case 'START_TOKEN_GENERATION':
      if (
        state.step !== 6 ||
        state.subStep !== 'verify' ||
        state.confirmed.finalReview
      ) {
        return state;
      }
      return {
        ...state,
        step: 6,
        subStep: 'loading',
        confirmed: {
          ...state.confirmed,
          finalReview: true,
        },
        sessionEpoch: state.sessionEpoch + 1,
        errorMessage: null,
        statusPrompt: action.prompt,
        interimTranscript: '',
      };

    case 'COMPLETE_TOKEN_GENERATION':
      if (state.step !== 6 || state.subStep !== 'loading') {
        return state;
      }
      return {
        ...state,
        step: 6,
        subStep: 'token',
        tokenData: action.tokenData,
        nextTokenSeed: state.nextTokenSeed + 1,
        sessionEpoch: state.sessionEpoch + 1,
        errorMessage: null,
        statusPrompt: action.prompt,
      };

    case 'NO_INPUT_TIMEOUT':
      return {
        ...state,
        retryCount: state.retryCount + 1,
        errorMessage: action.prompt,
        statusPrompt: action.prompt,
      };

    case 'CLEAR_ERROR':
      return {
        ...state,
        errorMessage: null,
      };

    case 'RESET_KIOSK':
      return createInitialKioskState('en', false, state.nextTokenSeed, state.sessionEpoch + 1);

    default:
      return state;
  }
}
