import test from 'node:test';
import assert from 'node:assert/strict';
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
} from './kioskLogic';
import { getLocalizedTokenDetails, TRANSLATIONS } from './kioskTranslations';
import {
  resolveSpeechItems,
  runLocalizedSpeechSequence,
  SpeakItem,
} from './speechEngine';

test('1. English name confirmation triggers exact localized acknowledgement and age prompt', () => {
  const t = TRANSLATIONS.en;
  let state = createInitialKioskState('en', false, 42);
  state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: 'en', prompt: t.prompts.askName });
  state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'Ramesh', prompt: t.prompts.verifyName('Ramesh') });
  const ack = t.prompts.confirmNameAck(state.patientData.name);
  state = kioskReducer(state, { type: 'CONFIRM_NAME', prompt: ack });

  assert.equal(state.step, 4);
  assert.equal(state.subStep, 'capture');
  assert.equal(state.confirmed.name, true);
  assert.equal(
    state.statusPrompt,
    'Okay, your name is confirmed as Ramesh. Now, please tell me your age.'
  );
});

test('2. English age confirmation triggers exact localized acknowledgement and symptom prompt', () => {
  const t = TRANSLATIONS.en;
  let state = createInitialKioskState('en', false, 42);
  state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: 'en', prompt: t.prompts.askName });
  state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'Ramesh', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_NAME', prompt: t.prompts.confirmNameAck('Ramesh') });
  state = kioskReducer(state, { type: 'CAPTURE_AGE', age: '50', prompt: t.prompts.verifyAge('50') });
  const ack = t.prompts.confirmAgeAck(state.patientData.age);
  state = kioskReducer(state, { type: 'CONFIRM_AGE', prompt: ack });

  assert.equal(state.step, 5);
  assert.equal(state.subStep, 'capture');
  assert.equal(state.confirmed.age, true);
  assert.equal(
    state.statusPrompt,
    'Okay, your age is confirmed as 50. Now, please tell me the problem you are facing today.'
  );
});

test('3. English symptom confirmation triggers exact localized acknowledgement and final review transition', () => {
  const t = TRANSLATIONS.en;
  let state = createInitialKioskState('en', false, 42);
  state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: 'en', prompt: t.prompts.askName });
  state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'Ramesh', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_NAME', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_AGE', age: '50', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_AGE', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_SYMPTOMS', symptoms: 'Fever', isUnclear: false, prompt: 'v' });
  const ack = t.prompts.confirmSymptomsAck;
  state = kioskReducer(state, { type: 'CONFIRM_SYMPTOMS', prompt: ack });

  assert.equal(state.step, 6);
  assert.equal(state.subStep, 'verify');
  assert.equal(state.confirmed.symptoms, true);
  assert.equal(
    state.statusPrompt,
    "Okay, your symptoms have been recorded. Let's review your registration details."
  );
});

test('4. Hindi name confirmation triggers Hindi acknowledgement and Hindi age prompt', () => {
  const t = TRANSLATIONS.hi;
  let state = createInitialKioskState('hi', false, 42);
  state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: 'hi', prompt: t.prompts.askName });
  state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'रमेश', prompt: 'v' });
  const ack = t.prompts.confirmNameAck(state.patientData.name);
  state = kioskReducer(state, { type: 'CONFIRM_NAME', prompt: ack });

  assert.equal(state.language, 'hi');
  assert.equal(state.step, 4);
  assert.equal(state.confirmed.name, true);
  assert.equal(
    state.statusPrompt,
    'ठीक है, आपका नाम रमेश दर्ज कर लिया गया है। अब कृपया अपनी उम्र बताइए।'
  );
});

test('5. Hindi age confirmation triggers Hindi acknowledgement and Hindi symptom prompt', () => {
  const t = TRANSLATIONS.hi;
  let state = createInitialKioskState('hi', false, 42);
  state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: 'hi', prompt: t.prompts.askName });
  state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'रमेश', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_NAME', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_AGE', age: '50', prompt: 'v' });
  const ack = t.prompts.confirmAgeAck(state.patientData.age);
  state = kioskReducer(state, { type: 'CONFIRM_AGE', prompt: ack });

  assert.equal(state.language, 'hi');
  assert.equal(state.step, 5);
  assert.equal(state.confirmed.age, true);
  assert.equal(
    state.statusPrompt,
    'ठीक है, आपकी उम्र 50 वर्ष दर्ज कर ली गई है। अब कृपया बताइए कि आपको आज क्या परेशानी है।'
  );
});

test('6. Hindi symptom confirmation triggers Hindi acknowledgement and final review transition', () => {
  const t = TRANSLATIONS.hi;
  let state = createInitialKioskState('hi', false, 42);
  state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: 'hi', prompt: t.prompts.askName });
  state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'रमेश', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_NAME', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_AGE', age: '50', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_AGE', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_SYMPTOMS', symptoms: 'बुखार', isUnclear: false, prompt: 'v' });
  const ack = t.prompts.confirmSymptomsAck;
  state = kioskReducer(state, { type: 'CONFIRM_SYMPTOMS', prompt: ack });

  assert.equal(state.language, 'hi');
  assert.equal(state.step, 6);
  assert.equal(state.confirmed.symptoms, true);
  assert.equal(
    state.statusPrompt,
    'ठीक है, आपकी परेशानी दर्ज कर ली गई है। अब आइए आपके पंजीकरण की जानकारी की समीक्षा करें।'
  );
});

test('7. Telugu name confirmation triggers Telugu acknowledgement and Telugu age prompt', () => {
  const t = TRANSLATIONS.te;
  let state = createInitialKioskState('te', false, 42);
  state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: 'te', prompt: t.prompts.askName });
  state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'రమేష్', prompt: 'v' });
  const ack = t.prompts.confirmNameAck(state.patientData.name);
  state = kioskReducer(state, { type: 'CONFIRM_NAME', prompt: ack });

  assert.equal(state.language, 'te');
  assert.equal(state.step, 4);
  assert.equal(state.confirmed.name, true);
  assert.equal(
    state.statusPrompt,
    'సరే, మీ పేరు రమేష్ గా నిర్ధారించబడింది. ఇప్పుడు దయచేసి మీ వయస్సు చెప్పండి.'
  );
});

test('8. Telugu age confirmation triggers Telugu acknowledgement and Telugu symptom prompt', () => {
  const t = TRANSLATIONS.te;
  let state = createInitialKioskState('te', false, 42);
  state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: 'te', prompt: t.prompts.askName });
  state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'రమేష్', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_NAME', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_AGE', age: '50', prompt: 'v' });
  const ack = t.prompts.confirmAgeAck(state.patientData.age);
  state = kioskReducer(state, { type: 'CONFIRM_AGE', prompt: ack });

  assert.equal(state.language, 'te');
  assert.equal(state.step, 5);
  assert.equal(state.confirmed.age, true);
  assert.equal(
    state.statusPrompt,
    'సరే, మీ వయస్సు 50 సంవత్సరాలుగా నిర్ధారించబడింది. ఇప్పుడు ఈ రోజు మీకు ఉన్న ఆరోగ్య సమస్య ఏమిటో చెప్పండి.'
  );
});

test('9. Telugu symptom confirmation triggers Telugu acknowledgement and final review transition', () => {
  const t = TRANSLATIONS.te;
  let state = createInitialKioskState('te', false, 42);
  state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: 'te', prompt: t.prompts.askName });
  state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'రమేష్', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_NAME', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_AGE', age: '50', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_AGE', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_SYMPTOMS', symptoms: 'జ్వరం', isUnclear: false, prompt: 'v' });
  const ack = t.prompts.confirmSymptomsAck;
  state = kioskReducer(state, { type: 'CONFIRM_SYMPTOMS', prompt: ack });

  assert.equal(state.language, 'te');
  assert.equal(state.step, 6);
  assert.equal(state.confirmed.symptoms, true);
  assert.equal(
    state.statusPrompt,
    'సరే, మీ లక్షణాలు నమోదు చేయబడ్డాయి. ఇప్పుడు మీ నమోదు వివరాలను సమీక్షిద్దాం.'
  );
});

test('10. Hindi script variants trigger confirmation intent cleanly', () => {
  for (const phrase of ['हाँ', 'हां', 'सही है', 'जी', 'ठीक है', 'पुष्टि करें']) {
    assert.deepEqual(parseVerificationIntent(phrase, 3, 'रमेश'), { intent: 'yes' });
  }
  assert.deepEqual(parseVerificationIntent('पुष्टि करें', 6), { intent: 'confirm' });
});

test('11. Romanized Hindi variants trigger confirmation intent cleanly', () => {
  for (const phrase of ['Haan', 'ha', 'ji', 'sahi hai', 'theek hai']) {
    assert.deepEqual(parseVerificationIntent(phrase, 4, '45'), { intent: 'yes' });
  }
});

test('12. Telugu script variants trigger confirmation intent cleanly', () => {
  for (const phrase of ['అవును', 'సరే', 'నిజమే', 'కరెక్ట్']) {
    assert.deepEqual(parseVerificationIntent(phrase, 3, 'రాజు'), { intent: 'yes' });
  }
  assert.deepEqual(parseVerificationIntent('నిర్ధారించు', 6), { intent: 'confirm' });
});

test('13. Romanized Telugu variants trigger confirmation intent cleanly', () => {
  for (const phrase of ['Avunu', 'sare', 'correct', 'nijame']) {
    assert.deepEqual(parseVerificationIntent(phrase, 5, 'Fever'), { intent: 'yes' });
  }
});

test('14. English rejections trigger retry flow and preserve existing symptom until replaced', () => {
  for (const phrase of ['No', 'incorrect', "that's wrong", 'not correct']) {
    assert.deepEqual(parseVerificationIntent(phrase, 3, 'Ramesh'), { intent: 'no' });
  }

  let state = createInitialKioskState('en', false, 42);
  state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: 'en', prompt: 'ask' });
  state = kioskReducer(state, { type: 'CAPTURE_SYMPTOMS', symptoms: 'Mild headache', isUnclear: false, prompt: 'verify' });
  state = kioskReducer(state, { type: 'REJECT_SYMPTOMS', prompt: TRANSLATIONS.en.prompts.retrySymptoms });

  assert.equal(state.step, 5);
  assert.equal(state.subStep, 'capture');
  assert.equal(state.confirmed.symptoms, false);
  // Existing symptom is preserved until a new valid symptom correction replaces it
  assert.equal(state.patientData.symptoms, 'Mild headache');
});

test('15. Hindi script and Romanized rejections trigger no intent', () => {
  for (const phrase of ['नहीं', 'गलत है', 'Nahi', 'nahin', 'galat hai']) {
    assert.deepEqual(parseVerificationIntent(phrase, 4, '50'), { intent: 'no' });
  }
});

test('16. Telugu script and Romanized rejections trigger no intent', () => {
  for (const phrase of ['కాదు', 'తప్పు', 'Kaadu', 'tappu']) {
    assert.deepEqual(parseVerificationIntent(phrase, 4, '50'), { intent: 'no' });
  }
});

test('17. Name correction ("No, my name is Suresh Kumar.") resets confirmation and updates name', () => {
  const parsed = parseVerificationIntent('No, my name is Suresh Kumar.', 3, 'Ramesh');
  assert.deepEqual(parsed, { intent: 'correction', correctedName: 'Suresh Kumar' });

  let state = createInitialKioskState('en', false, 42);
  state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: 'en', prompt: 'ask' });
  state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'Ramesh', prompt: 'verify' });
  state = kioskReducer(state, {
    type: 'UPDATE_NAME_BARGE_IN',
    name: parsed.correctedName!,
    prompt: TRANSLATIONS.en.prompts.verifyName(parsed.correctedName!),
  });

  assert.equal(state.step, 3);
  assert.equal(state.subStep, 'verify');
  assert.equal(state.confirmed.name, false);
  assert.equal(state.patientData.name, 'Suresh Kumar');
});

test('18. Age correction ("No, 50.") cancels TTS, resets confirmation, and reads back updated age', () => {
  const parsed = parseVerificationIntent('No, 50.', 4, '40');
  assert.deepEqual(parsed, { intent: 'correction', correctedAge: 50 });

  let state = createInitialKioskState('en', false, 42);
  state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: 'en', prompt: 'ask' });
  state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'Ramesh', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_NAME', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_AGE', age: '40', prompt: 'v' });
  state = kioskReducer(state, {
    type: 'UPDATE_AGE_BARGE_IN',
    age: String(parsed.correctedAge),
    prompt: TRANSLATIONS.en.prompts.bargeInAge(String(parsed.correctedAge)),
  });

  assert.equal(state.step, 4);
  assert.equal(state.subStep, 'verify');
  assert.equal(state.confirmed.age, false);
  assert.equal(state.confirmed.name, true);
  assert.equal(state.patientData.age, '50');
});

test('19. Symptom correction updates description while preserving confirmed name and age', () => {
  const parsed = parseVerificationIntent('No, stomach pain since morning', 5, 'Headache');
  assert.deepEqual(parsed, { intent: 'correction', correctedSymptoms: 'Stomach pain since morning' });

  let state = createInitialKioskState('en', false, 42);
  state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: 'en', prompt: 'ask' });
  state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'Ramesh', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_NAME', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_AGE', age: '50', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_AGE', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_SYMPTOMS', symptoms: 'Headache', isUnclear: false, prompt: 'v' });
  state = kioskReducer(state, {
    type: 'UPDATE_SYMPTOMS_BARGE_IN',
    symptoms: parsed.correctedSymptoms!,
    isUnclear: false,
    prompt: TRANSLATIONS.en.prompts.bargeInSymptoms(parsed.correctedSymptoms!),
  });

  assert.equal(state.step, 5);
  assert.equal(state.subStep, 'verify');
  assert.equal(state.patientData.name, 'Ramesh');
  assert.equal(state.patientData.age, '50');
  assert.equal(state.confirmed.name, true);
  assert.equal(state.confirmed.age, true);
  assert.equal(state.confirmed.symptoms, false);
  assert.equal(state.patientData.symptoms, 'Stomach pain since morning');
});

test('20. False-positive guard prevents matching confirmation inside unrelated or correction sentences', () => {
  // "Yes, my name is Ramesh." during name verification should not blindly return "yes"
  const nameSentence = parseVerificationIntent('Yes, my name is Ramesh.', 3, 'Suresh');
  assert.notEqual(nameSentence.intent, 'yes');
  assert.deepEqual(nameSentence, { intent: 'correction', correctedName: 'Ramesh' });

  const sameNameSentence = parseVerificationIntent('Yes, my name is Ramesh.', 3, 'Ramesh');
  assert.notEqual(sameNameSentence.intent, 'yes');

  // "Right ear pain" should not trigger "yes" confirmation on symptom verify
  assert.notEqual(parseVerificationIntent('Right ear pain', 5, 'Fever').intent, 'yes');

  // "not correct" contains "correct" but negative precedence forces "no"
  assert.deepEqual(parseVerificationIntent('not correct', 4, '45'), { intent: 'no' });
});

test('21. TTS playback completes strictly before listening is activated and drops stale epochs', () => {
  const timeline: string[] = [];
  let triggerComplete: (() => void) | null = null;
  let spokenItems: SpeakItem[] = [];
  let currentEpoch = 5;

  runLocalizedSpeechSequence({
    items: [{ text: TRANSLATIONS.hi.prompts.confirmNameAck('रमेश'), locale: 'en-IN' }],
    language: 'hi',
    listenAfter: true,
    expectedEpoch: 5,
    getCurrentEpoch: () => currentEpoch,
    stopListening: () => timeline.push('stop-listening'),
    onSpeakingStart: () => timeline.push('speaking-start'),
    onSpeechComplete: (shouldListen) => {
      timeline.push(shouldListen ? 'start-listening' : 'idle');
    },
    speakRunner: (items, onStart, onComplete) => {
      spokenItems = items;
      onStart?.();
      triggerComplete = onComplete ?? null;
      return () => timeline.push('cancelled');
    },
  });

  // While speaking, listening MUST NOT have started yet
  assert.deepEqual(spokenItems, [
    {
      text: 'ठीक है, आपका नाम रमेश दर्ज कर लिया गया है। अब कृपया अपनी उम्र बताइए।',
      locale: 'hi-IN',
    },
  ]);
  assert.equal(timeline.includes('start-listening'), false);

  // Completion activates listening
  triggerComplete!();
  assert.deepEqual(timeline, [
    'stop-listening',
    'speaking-start',
    'speaking-start',
    'start-listening',
  ]);

  // Now test stale epoch drop (e.g., reset happened before async TTS finished)
  const staleTimeline: string[] = [];
  let staleComplete: (() => void) | null = null;
  runLocalizedSpeechSequence({
    items: [{ text: 'Prompt', locale: 'te-IN' }],
    language: 'te',
    listenAfter: true,
    expectedEpoch: 5,
    getCurrentEpoch: () => currentEpoch,
    stopListening: () => staleTimeline.push('stop-listening'),
    onSpeakingStart: () => staleTimeline.push('speaking-start'),
    onSpeechComplete: () => staleTimeline.push('start-listening'),
    speakRunner: (_items, _onStart, onComplete) => {
      staleComplete = onComplete ?? null;
      return () => {};
    },
  });
  currentEpoch = 6; // Epoch advanced via reset or barge-in
  staleComplete!();
  assert.equal(staleTimeline.includes('start-listening'), false);
});

test('22. Selected Hindi or Telugu session never produces English prompts or English TTS locale', () => {
  for (const lang of ['hi', 'te'] as const) {
    const t = TRANSLATIONS[lang];
    const prompts = [
      t.prompts.confirmNameAck('Ramesh'),
      t.prompts.confirmAgeAck('50'),
      t.prompts.confirmSymptomsAck,
      t.prompts.confirmFinalRegistration,
      t.prompts.tokenComplete(42, t.departments['General Medicine'], t.doctors['Dr. Rao']),
    ];

    for (const p of prompts) {
      assert.equal(/Okay,|Please wait|Your registration|Now, please tell/.test(p), false);
      const resolved = resolveSpeechItems([{ text: p, locale: 'en-IN' }], lang);
      assert.equal(resolved[0].locale, t.locale);
    }
  }
});

test('23. Duplicate confirmation inputs do not double-advance steps', () => {
  const t = TRANSLATIONS.en;
  let state = createInitialKioskState('en', false, 42);
  state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: 'en', prompt: 'ask' });
  state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'Ramesh', prompt: 'verify' });

  const afterFirstConfirm = kioskReducer(state, {
    type: 'CONFIRM_NAME',
    prompt: t.prompts.confirmNameAck('Ramesh'),
  });
  assert.equal(afterFirstConfirm.step, 4);
  assert.equal(afterFirstConfirm.confirmed.name, true);

  // Rapid duplicate CONFIRM_NAME must be ignored (no change)
  const afterDuplicateConfirm = kioskReducer(afterFirstConfirm, {
    type: 'CONFIRM_NAME',
    prompt: 'duplicate',
  });
  assert.equal(afterDuplicateConfirm, afterFirstConfirm);
  assert.equal(afterDuplicateConfirm.step, 4);

  // Rapid duplicate CONFIRM_AGE outside step 4 verify must be ignored
  const invalidAgeConfirm = kioskReducer(afterFirstConfirm, {
    type: 'CONFIRM_AGE',
    prompt: 'skip',
  });
  assert.equal(invalidAgeConfirm, afterFirstConfirm);
});

test('24. Duplicate final confirmation / submit does not trigger duplicate token submissions', () => {
  let state = createInitialKioskState('en', false, 42);
  state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: 'en', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'Ramesh', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_NAME', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_AGE', age: '50', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_AGE', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_SYMPTOMS', symptoms: 'Fever', isUnclear: false, prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_SYMPTOMS', prompt: 'r' });

  const firstSubmit = kioskReducer(state, {
    type: 'START_TOKEN_GENERATION',
    prompt: TRANSLATIONS.en.prompts.confirmFinalRegistration,
  });
  assert.equal(firstSubmit.subStep, 'loading');
  assert.equal(firstSubmit.confirmed.finalReview, true);

  const duplicateSubmit = kioskReducer(firstSubmit, {
    type: 'START_TOKEN_GENERATION',
    prompt: 'duplicate submit',
  });
  assert.equal(duplicateSubmit, firstSubmit);
});

test('25. Session reset clears all patient data, confirmations, tokens, and increments epoch', () => {
  let state = createInitialKioskState('hi', false, 42);
  state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'रमेश', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_NAME', prompt: 'a' });
  const prevEpoch = state.sessionEpoch;

  const reset = kioskReducer(state, { type: 'RESET_KIOSK' });
  assert.equal(reset.step, 1);
  assert.equal(reset.subStep, 'select');
  assert.equal(reset.patientData.name, '');
  assert.equal(reset.patientData.age, '');
  assert.equal(reset.patientData.symptoms, '');
  assert.deepEqual(reset.confirmed, {
    name: false,
    age: false,
    symptoms: false,
    finalReview: false,
  });
  assert.equal(reset.tokenData, null);
  assert.equal(reset.sessionEpoch, prevEpoch + 1);
});

test('26. Complete EN/HI/TE final review, edit flow, and localized token completion announcement', () => {
  // Verify exact final registration & completion strings in all 3 languages
  for (const lang of ['en', 'hi', 'te'] as const) {
    const t = TRANSLATIONS[lang];
    const tokenInfo = assignDoctorAndToken('High fever', 42, new Date('2026-11-18T10:30:00'));
    const localized = getLocalizedTokenDetails(tokenInfo.department, tokenInfo.doctor, lang);
    const completedMsg = t.prompts.tokenComplete(
      tokenInfo.tokenNumber,
      localized.department,
      localized.doctor
    );

    assert.equal(completedMsg.includes('42'), true);
    assert.equal(completedMsg.includes(localized.department), true);
    assert.equal(completedMsg.includes(localized.doctor), true);
    assert.ok(t.prompts.confirmFinalRegistration.length > 10);
  }

  // Verify Final Review EDIT_FIELD allows editing one field without wiping others
  let state = createInitialKioskState('en', false, 42);
  state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: 'en', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'Ramesh', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_NAME', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_AGE', age: '50', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_AGE', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_SYMPTOMS', symptoms: 'Fever', isUnclear: false, prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_SYMPTOMS', prompt: 'r' });

  const editAge = kioskReducer(state, {
    type: 'EDIT_FIELD',
    field: 'age',
    prompt: TRANSLATIONS.en.prompts.askAge,
  });
  assert.equal(editAge.step, 4);
  assert.equal(editAge.subStep, 'capture');
  assert.equal(editAge.confirmed.name, true);
  assert.equal(editAge.confirmed.symptoms, true);
  assert.equal(editAge.confirmed.age, false);
});

test('27. Pure negative phrases NEVER leak into patient data across Name, Age, and Symptoms (EN/HI/TE)', () => {
  const pureRejections = [
    'No',
    'No.',
    "No, that's wrong",
    'No, incorrect',
    'not correct',
    'Wrong',
    'नहीं',
    'नहीं, गलत है।',
    'नहीं सही नहीं है',
    'ना',
    'Nahi',
    'Nahin',
    'galat hai',
    'కాదు',
    'కాదు, తప్పు',
    'కాదు వద్దు',
    'వద్దు',
    'Kaadu',
    'tappu',
  ];

  for (const phrase of pureRejections) {
    assert.deepEqual(parseVerificationIntent(phrase, 3, 'Ramesh'), { intent: 'no' }, `Step 3 failed for: ${phrase}`);
    assert.deepEqual(parseVerificationIntent(phrase, 4, '45'), { intent: 'no' }, `Step 4 failed for: ${phrase}`);
    assert.deepEqual(parseVerificationIntent(phrase, 5, 'Fever'), { intent: 'no' }, `Step 5 failed for: ${phrase}`);
  }
});

test('28. Verification retry flow clears rejected Name and Age cleanly and uses exact localized retry prompts', () => {
  for (const lang of ['en', 'hi', 'te'] as const) {
    const t = TRANSLATIONS[lang];
    let state = createInitialKioskState(lang, false, 42);
    state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: lang, prompt: t.prompts.askName });
    state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'Ramesh', prompt: t.prompts.verifyName('Ramesh') });
    state = kioskReducer(state, { type: 'REJECT_NAME', prompt: t.prompts.retryName });

    assert.equal(state.step, 2);
    assert.equal(state.subStep, 'capture');
    assert.equal(state.patientData.name, '');
    assert.equal(state.confirmed.name, false);
    assert.equal(state.statusPrompt, t.prompts.retryName);

    // Re-capture and confirm name, then test age rejection
    state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'Suresh', prompt: t.prompts.verifyName('Suresh') });
    state = kioskReducer(state, { type: 'CONFIRM_NAME', prompt: t.prompts.confirmNameAck('Suresh') });
    state = kioskReducer(state, { type: 'CAPTURE_AGE', age: '45', prompt: t.prompts.verifyAge('45') });
    state = kioskReducer(state, { type: 'REJECT_AGE', prompt: t.prompts.retryAge });

    assert.equal(state.step, 4);
    assert.equal(state.subStep, 'capture');
    assert.equal(state.patientData.age, '');
    assert.equal(state.confirmed.age, false);
    assert.equal(state.confirmed.name, true);
    assert.equal(state.patientData.name, 'Suresh');
    assert.equal(state.statusPrompt, t.prompts.retryAge);
  }

  assert.equal(TRANSLATIONS.en.prompts.retryName, "Okay, let's try again. Please tell me your full name.");
  assert.equal(TRANSLATIONS.hi.prompts.retryName, 'ठीक है, फिर से बताइए। कृपया अपना पूरा नाम बताएं।');
  assert.equal(TRANSLATIONS.te.prompts.retryName, 'సరే, మళ్లీ చెబుదాం. దయచేసి మీ పూర్తి పేరు చెప్పండి.');

  assert.equal(TRANSLATIONS.en.prompts.retryAge, "Okay, let's try again. Please tell me your age.");
  assert.equal(TRANSLATIONS.hi.prompts.retryAge, 'ठीक है, फिर से बताइए। कृपया अपनी उम्र बताएं।');
  assert.equal(TRANSLATIONS.te.prompts.retryAge, 'సరే, మళ్లీ చెబుదాం. దయచేసి మీ వయస్సు చెప్పండి.');

  assert.equal(TRANSLATIONS.en.prompts.retrySymptoms, 'Okay, please describe the problem you are facing again.');
  assert.equal(TRANSLATIONS.hi.prompts.retrySymptoms, 'ठीक है, कृपया अपनी परेशानी फिर से बताएं।');
  assert.equal(TRANSLATIONS.te.prompts.retrySymptoms, 'సరే, దయచేసి మీ సమస్యను మళ్లీ వివరించండి.');
});

test('29. Age verification distinguishes numeric corrections, invalid out-of-range numbers, and unknown inputs', () => {
  assert.deepEqual(parseVerificationIntent('50', 4, '45'), { intent: 'correction', correctedAge: 50 });
  assert.deepEqual(parseVerificationIntent('No, my age is 50', 4, '45'), { intent: 'correction', correctedAge: 50 });
  assert.deepEqual(parseVerificationIntent('No, 150', 4, '45'), { intent: 'invalid_age', reason: 'out_of_range' });
  assert.deepEqual(parseVerificationIntent('0', 4, '45'), { intent: 'invalid_age', reason: 'out_of_range' });
  assert.deepEqual(parseVerificationIntent('Maybe', 4, '45'), { intent: 'unknown' });
  assert.deepEqual(parseVerificationIntent('Maybe', 3, 'Ramesh'), { intent: 'unknown' });
  assert.deepEqual(parseVerificationIntent('No, I have fever instead', 5, 'Headache'), {
    intent: 'correction',
    correctedSymptoms: 'Fever',
  });
});

test('30. Natural-language English symptom descriptions normalize accurately while preserving original wording', () => {
  const cases = [
    { input: 'My head is hurting.', expected: 'Head pain' },
    { input: 'I have stomach burning.', expected: 'Burning sensation in the stomach' },
    { input: 'My body is aching.', expected: 'Body pain' },
    { input: 'I feel dizzy.', expected: 'Dizziness / spinning sensation' },
  ];

  for (const c of cases) {
    const res = evaluateSymptoms(c.input, 'en');
    assert.equal(res.original, c.input);
    assert.equal(res.normalized, c.expected);
    assert.equal(res.cleaned, c.expected);
    assert.equal(res.isUnclear, false);
    assert.equal(res.isUrgent, false);
  }
});

test('31. Hindi & Romanized Hindi symptom descriptions normalize accurately without inventing diagnoses', () => {
  const hiCases = [
    { input: 'मेरे सिर में दर्द हो रहा है।', lang: 'hi' as const, enNorm: 'Head pain', locNorm: 'सिर में दर्द' },
    { input: 'मेरा पेट जल रहा है।', lang: 'hi' as const, enNorm: 'Burning sensation in the stomach', locNorm: 'पेट में जलन' },
    { input: 'मुझे चक्कर आ रहे हैं।', lang: 'hi' as const, enNorm: 'Dizziness / spinning sensation', locNorm: 'चक्कर आना' },
    { input: 'Mere sir mein dard hai.', lang: 'hi' as const, enNorm: 'Head pain', locNorm: 'सिर में दर्द' },
    { input: 'Mera pet jal raha hai.', lang: 'hi' as const, enNorm: 'Burning sensation in the stomach', locNorm: 'पेट में जलन' },
    { input: 'Mujhe chakkar aa rahe hain.', lang: 'hi' as const, enNorm: 'Dizziness / spinning sensation', locNorm: 'चक्कर आना' },
  ];

  for (const c of hiCases) {
    const res = evaluateSymptoms(c.input, c.lang);
    assert.equal(res.original, c.input);
    assert.equal(res.normalized, c.enNorm);
    assert.equal(res.localizedNormalized, c.locNorm);
    assert.equal(res.isUnclear, false);
  }
});

test('32. Telugu & Romanized Telugu symptom descriptions normalize accurately without inventing diagnoses', () => {
  const teCases = [
    { input: 'నా తల నొప్పిగా ఉంది.', lang: 'te' as const, enNorm: 'Head pain', locNorm: 'తల నొప్పి' },
    { input: 'నా కడుపులో మంటగా ఉంది.', lang: 'te' as const, enNorm: 'Burning sensation in the stomach', locNorm: 'కడుపులో మంట' },
    { input: 'నాకు తల తిరుగుతోంది.', lang: 'te' as const, enNorm: 'Dizziness / spinning sensation', locNorm: 'తల తిరగడం' },
    { input: 'Naa thala noppi ga undi.', lang: 'te' as const, enNorm: 'Head pain', locNorm: 'తల నొప్పి' },
    { input: 'Naa kadupu mantaga undi.', lang: 'te' as const, enNorm: 'Burning sensation in the stomach', locNorm: 'కడుపులో మంట' },
    { input: 'Naaku thala tirugutondi.', lang: 'te' as const, enNorm: 'Dizziness / spinning sensation', locNorm: 'తల తిరగడం' },
  ];

  for (const c of teCases) {
    const res = evaluateSymptoms(c.input, c.lang);
    assert.equal(res.original, c.input);
    assert.equal(res.normalized, c.enNorm);
    assert.equal(res.localizedNormalized, c.locNorm);
    assert.equal(res.isUnclear, false);
  }
});

test('33. Code-switched EN/HI/TE symptom descriptions map cleanly and preserve original wording', () => {
  const mixedCases = [
    { input: 'I have headache.', lang: 'en' as const, enNorm: 'Head pain' },
    { input: 'Naa stomach lo burning undi.', lang: 'en' as const, enNorm: 'Burning sensation in the stomach' },
    { input: 'Mujhe headache hai.', lang: 'en' as const, enNorm: 'Head pain' },
    { input: 'Naaku body pain undi.', lang: 'en' as const, enNorm: 'Body pain' },
    { input: 'I have thala noppi.', lang: 'en' as const, enNorm: 'Head pain' },
    { input: 'Mujhe stomach pain hai.', lang: 'en' as const, enNorm: 'Stomach pain' },
  ];

  for (const c of mixedCases) {
    const res = evaluateSymptoms(c.input, c.lang);
    assert.equal(res.original, c.input);
    assert.equal(res.normalized, c.enNorm);
    assert.equal(res.isUnclear, false);
  }
});

test('34. Vague phrases trigger max 2 localized clarification questions one at a time, then flag for staff without blocking', () => {
  const vagueSamples: { phrase: string; lang: 'en' | 'hi' | 'te' }[] = [
    { phrase: 'I feel bad.', lang: 'en' },
    { phrase: 'मुझे अच्छा नहीं लग रहा है।', lang: 'hi' },
    { phrase: 'Tabiyat kharab hai.', lang: 'hi' },
    { phrase: 'నాకు బాగోలేదు.', lang: 'te' },
    { phrase: 'Naaku baagoledu.', lang: 'te' },
  ];

  for (const v of vagueSamples) {
    const analysis = evaluateSymptoms(v.phrase, v.lang);
    assert.equal(analysis.isUnclear, true);
    assert.equal(analysis.needsClarification, true);
  }

  // Simulate full 2-turn clarification cap in reducer
  let state = createInitialKioskState('en', false, 42);
  state = kioskReducer(state, { type: 'SELECT_LANGUAGE', language: 'en', prompt: 'ask' });
  state = kioskReducer(state, { type: 'CAPTURE_NAME', name: 'Ramesh', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_NAME', prompt: 'a' });
  state = kioskReducer(state, { type: 'CAPTURE_AGE', age: '50', prompt: 'v' });
  state = kioskReducer(state, { type: 'CONFIRM_AGE', prompt: 'a' });

  const q1Type = getNextClarificationQuestionType(state.patientData.lastClarificationType);
  assert.equal(q1Type, 'location');
  state = kioskReducer(state, {
    type: 'ASK_SYMPTOM_CLARIFICATION',
    originalSymptoms: 'I feel bad.',
    normalizedSymptoms: 'Feeling bad',
    clarificationType: q1Type,
    isUrgent: false,
    urgentType: null,
    prompt: getClarificationQuestionPrompt(q1Type, 'en'),
  });
  assert.equal(state.patientData.clarificationCount, 1);

  const followUp1 = evaluateClarifiedSymptoms(state.patientData.originalSymptoms, 'Not sure', 'en');
  assert.equal(followUp1.needsClarification, true);

  const q2Type = getNextClarificationQuestionType(state.patientData.lastClarificationType);
  assert.equal(q2Type, 'onset');
  state = kioskReducer(state, {
    type: 'ASK_SYMPTOM_CLARIFICATION',
    originalSymptoms: followUp1.original,
    normalizedSymptoms: followUp1.localizedNormalized,
    clarificationType: q2Type,
    isUrgent: false,
    urgentType: null,
    prompt: getClarificationQuestionPrompt(q2Type, 'en'),
  });
  assert.equal(state.patientData.clarificationCount, 2);

  // If clarification clarifies the symptom (e.g. "My stomach is burning"), clarification stops early
  const resolvedEarly = evaluateClarifiedSymptoms('I feel bad.', 'Mera pet jal raha hai', 'en');
  assert.equal(resolvedEarly.isUnclear, false);
  assert.equal(resolvedEarly.normalized, 'Burning sensation in the stomach');
  assert.equal(resolvedEarly.original, 'I feel bad. — Mera pet jal raha hai');

  // When max 2 clarifications still stay unclear, capture with symptomsUnclear=true so OP token is never blocked
  const stillUnclear = evaluateClarifiedSymptoms(state.patientData.originalSymptoms, 'Since yesterday', 'en');
  state = kioskReducer(state, {
    type: 'CAPTURE_SYMPTOMS',
    symptoms: stillUnclear.cleaned,
    originalSymptoms: stillUnclear.original,
    normalizedSymptoms: stillUnclear.normalized,
    isUnclear: true,
    prompt: TRANSLATIONS.en.prompts.verifySymptoms(stillUnclear.cleaned),
  });
  assert.equal(state.subStep, 'verify');
  assert.equal(state.patientData.symptomsUnclear, true);
  assert.ok(state.patientData.originalSymptoms.includes('I feel bad.'));
});

test('35. Urgent red-flag symptoms trigger localized non-diagnostic safety guidance without inventing diagnoses', () => {
  const urgentCases = [
    { input: 'I cannot breathe properly.', category: 'breathing' as const },
    { input: 'Chest pain since morning', category: 'chest_pain' as const },
    { input: 'He fainted outside', category: 'unconscious' as const },
    { input: 'Sudden severe weakness on left side', category: 'severe_weakness' as const },
    { input: 'Patient is unable to speak', category: 'speech_loss' as const },
    { input: 'Severe bleeding from arm', category: 'severe_bleeding' as const },
  ];

  for (const u of urgentCases) {
    const res = evaluateSymptoms(u.input, 'en');
    assert.equal(res.isUrgent, true, `Expected urgent for: ${u.input}`);
    assert.equal(res.urgentType, u.category);
    assert.equal(res.needsClarification, false);
  }

  // Non-urgent general weakness must NOT trigger urgent stroke alert
  const mildWeakness = evaluateSymptoms('I feel weak today', 'en');
  assert.equal(mildWeakness.isUrgent, false);
  assert.equal(mildWeakness.normalized, 'Weakness');

  // Verify safety prompts never claim ambulance/staff were contacted or diagnose a condition
  for (const lang of ['en', 'hi', 'te'] as const) {
    const safety = TRANSLATIONS[lang].prompts.urgentSymptomSafety;
    assert.equal(/ambulance called|we have contacted|heart attack|stroke|asthma/i.test(safety), false);
    assert.ok(safety.length > 20);
  }
});

test('Core helpers: extractName, extractAge, evaluateSymptoms, detectLanguageFromSpeech', () => {
  assert.equal(extractName('Mera naam Ramesh hai, I am 50 years old'), 'Ramesh');
  assert.equal(extractName('Naa peru Venkata Rao garu'), 'Venkata Rao');
  assert.equal(extractName('मेरा नाम सुरेश कुमार है'), 'सुरेश कुमार');
  assert.equal(extractName('నా పేరు రాజు గారు'), 'రాజు');

  assert.deepEqual(extractAge('Meri umar ६२ saal hai'), { age: 62, isValid: true });
  assert.deepEqual(extractAge('0'), { age: 0, isValid: false, reason: 'out_of_range' });
  assert.deepEqual(extractAge('150'), { age: 150, isValid: false, reason: 'out_of_range' });
  assert.deepEqual(extractAge('hello there'), { age: null, isValid: false, reason: 'missing' });

  const vague = evaluateSymptoms('I feel bad');
  assert.equal(vague.isUnclear, true);
  assert.equal(vague.cleaned, 'Feeling bad');

  assert.equal(detectLanguageFromSpeech('मेरा नाम रमेश है').language, 'hi');
  assert.equal(detectLanguageFromSpeech('నమస్కారం, నా పేరు రాజు').language, 'te');
  assert.equal(detectLanguageFromSpeech('Hello, my name is Priya').language, 'en');
});
