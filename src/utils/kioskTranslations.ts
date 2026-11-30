import { LanguageCode } from '../types/kiosk';

export interface LanguageStrings {
  code: LanguageCode;
  locale: string;
  label: string;
  nativeLabel: string;
  stepLabels: {
    language: string;
    name: string;
    verifyName: string;
    age: string;
    symptoms: string;
    token: string;
  };
  prompts: {
    welcomeAll: string;
    languageSelectedAskName: string;
    askName: string;
    verifyName: (name: string) => string;
    confirmNameAck: (name: string) => string;
    retryName: string;
    bargeInName: (name: string) => string;
    askAge: string;
    verifyAge: (age: string) => string;
    confirmAgeAck: (age: string) => string;
    retryAge: string;
    invalidAgeMissing: string;
    invalidAgeRange: string;
    bargeInAge: (age: string) => string;
    askSymptoms: string;
    symptomClarifyLocation: string;
    symptomClarifyOnset: string;
    symptomClarifyPattern: string;
    urgentSymptomSafety: string;
    verifySymptoms: (symptoms: string) => string;
    confirmSymptomsAck: string;
    retrySymptoms: string;
    bargeInSymptoms: (symptoms: string) => string;
    verifyClarifyYesNo: (readbackPrompt: string) => string;
    reviewDetails: string;
    confirmFinalRegistration: string;
    generatingToken: string;
    tokenComplete: (tokenNumber: number, department: string, doctor: string) => string;
    tokenReady: (tokenNumber: number, department: string, doctor: string) => string;
    noInputTimeout: string;
  };
  departments: Record<string, string>;
  doctors: Record<string, string>;
  ui: {
    hospitalTitle: string;
    kioskSubtitle: string;
    startOver: string;
    selectLanguageTitle: string;
    selectLanguageSubtitle: string;
    hearWelcomeButton: string;
    customAutoDetectTitle: string;
    customAutoDetectSubtitle: string;
    customAutoDetectListening: string;
    customAutoDetectPrompt: string;
    customAutoDetectBack: string;
    detectedLanguageBanner: string;
    yesButton: string;
    noButton: string;
    confirmButton: string;
    retrySpeakButton: string;
    interruptSpeakButton: string;
    typeFallbackLabel: string;
    typeFallbackPlaceholder: string;
    submitTypedButton: string;
    listeningLabel: string;
    speakingLabel: string;
    processingLabel: string;
    micPausedLabel: string;
    heardYouSay: string;
    capturedNameLabel: string;
    capturedAgeLabel: string;
    capturedSymptomsLabel: string;
    originalSymptomsLabel: string;
    normalizedSymptomsLabel: string;
    urgentSafetyTitle: string;
    confirmedLabel: string;
    editButton: string;
    yearsUnit: string;
    unclearSymptomsStaffAlert: string;
    reviewHeading: string;
    reviewSubheading: string;
    generatingTitle: string;
    generatingSubtitle: string;
    tokenHeading: string;
    tokenPrefix: string;
    assignedDoctorLabel: string;
    departmentLabel: string;
    registeredAtLabel: string;
    nextPatientButton: string;
    voiceHintYesNo: string;
    voiceHintConfirm: string;
    bargeInHintAge: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, LanguageStrings> = {
  en: {
    code: 'en',
    locale: 'en-IN',
    label: 'English',
    nativeLabel: 'English',
    stepLabels: {
      language: 'Language',
      name: 'Name',
      verifyName: 'Verify Name',
      age: 'Age',
      symptoms: 'Symptoms',
      token: 'Token',
    },
    prompts: {
      welcomeAll: 'Please select your language.',
      languageSelectedAskName: 'English selected. Please say your full name.',
      askName: 'Please say your full name.',
      verifyName: (name) => `I heard your name as ${name}. Is this correct? Say Yes or No.`,
      confirmNameAck: (name) =>
        `Okay, your name is confirmed as ${name}. Now, please tell me your age.`,
      retryName: "Okay, let's try again. Please tell me your full name.",
      bargeInName: (name) => `Okay, updated to ${name}. Is this correct? Say Yes or No.`,
      askAge: 'Please say your age.',
      verifyAge: (age) => `I heard your age as ${age}. Is this correct? Say Yes or No.`,
      confirmAgeAck: (age) =>
        `Okay, your age is confirmed as ${age}. Now, please tell me the problem you are facing today.`,
      retryAge: "Okay, let's try again. Please tell me your age.",
      invalidAgeMissing: 'I could not hear a valid age number. Please say your age clearly, for example 45.',
      invalidAgeRange: 'Age must be between 1 and 120 years. Please say your age again.',
      bargeInAge: (age) => `Okay, updated to ${age}. Is this correct?`,
      askSymptoms: 'What is the problem you are facing today?',
      symptomClarifyLocation: 'Can you tell me where you are feeling uncomfortable?',
      symptomClarifyOnset: 'When did this discomfort begin?',
      symptomClarifyPattern: 'Is the discomfort constant or does it come and go?',
      urgentSymptomSafety:
        'Urgent safety notice: Please seek immediate assistance from nearby hospital staff or emergency services right away.',
      verifySymptoms: (symptoms) => `I heard you are experiencing ${symptoms}. Is this correct? Say Yes or No.`,
      confirmSymptomsAck:
        "Okay, your symptoms have been recorded. Let's review your registration details.",
      retrySymptoms: 'Okay, please describe the problem you are facing again.',
      bargeInSymptoms: (symptoms) => `Okay, updated to ${symptoms}. Is this correct?`,
      verifyClarifyYesNo: (readbackPrompt) => `Please answer Yes or No. ${readbackPrompt}`,
      reviewDetails: "Please review your details. Say 'Confirm' to generate your token.",
      confirmFinalRegistration:
        'Your registration is confirmed. Please wait while I generate your OP token.',
      generatingToken: 'Your registration is confirmed. Please wait while I generate your OP token.',
      tokenComplete: (tokenNumber, department, doctor) =>
        `Your registration is complete. Your token number is ${tokenNumber}. You need to visit ${department}. Your assigned doctor is ${doctor}.`,
      tokenReady: (tokenNumber, department, doctor) =>
        `Your registration is complete. Your token number is ${tokenNumber}. You need to visit ${department}. Your assigned doctor is ${doctor}.`,
      noInputTimeout: "I didn't hear anything. Please speak closer to the microphone.",
    },
    departments: {
      'General Medicine': 'General Medicine',
      Cardiology: 'Cardiology',
      Orthopedics: 'Orthopedics',
      Ophthalmology: 'Ophthalmology',
      ENT: 'ENT',
      Dermatology: 'Dermatology',
      Gastroenterology: 'Gastroenterology',
    },
    doctors: {
      'Dr. Rao': 'Dr. Rao',
      'Dr. Sharma': 'Dr. Sharma',
      'Dr. Reddy': 'Dr. Reddy',
      'Dr. Iyer': 'Dr. Iyer',
      'Dr. Nair': 'Dr. Nair',
      'Dr. Kapoor': 'Dr. Kapoor',
      'Dr. Verma': 'Dr. Verma',
    },
    ui: {
      hospitalTitle: 'Online Voice OP Registration',
      kioskSubtitle: 'Self-Service Outpatient Kiosk',
      startOver: 'Start Over',
      selectLanguageTitle: 'Welcome · Select Your Language',
      selectLanguageSubtitle: 'Tap a language below to begin voice registration',
      hearWelcomeButton: 'Hear Language Prompt',
      customAutoDetectTitle: 'Custom · Speak to Auto-Detect Language',
      customAutoDetectSubtitle: 'Talk in English, हिंदी, or తెలుగు — the kiosk will automatically detect your language',
      customAutoDetectListening: 'Speak a few words in English, हिंदी, or తెలుగు...',
      customAutoDetectPrompt: 'Please speak in your preferred language now.',
      customAutoDetectBack: 'Back to Language Options',
      detectedLanguageBanner: 'Auto-detected language:',
      yesButton: 'Yes, Correct',
      noButton: 'No, Retry',
      confirmButton: 'Confirm & Get Token',
      retrySpeakButton: 'Speak Again',
      interruptSpeakButton: 'Interrupt & Speak Now',
      typeFallbackLabel: 'Or type response (assistive input)',
      typeFallbackPlaceholder: 'Type name, age, yes/no, or symptoms...',
      submitTypedButton: 'Submit',
      listeningLabel: 'Listening — Speak Clearly',
      speakingLabel: 'Speaking — Please Listen',
      processingLabel: 'Processing...',
      micPausedLabel: 'Microphone Ready',
      heardYouSay: 'Heard:',
      capturedNameLabel: 'Patient Name',
      capturedAgeLabel: 'Patient Age',
      capturedSymptomsLabel: 'Health Problem / Symptoms',
      originalSymptomsLabel: 'Original Description',
      normalizedSymptomsLabel: 'Summary',
      urgentSafetyTitle: 'Urgent Safety Guidance',
      confirmedLabel: 'Confirmed',
      editButton: 'Edit',
      yearsUnit: 'Years',
      unclearSymptomsStaffAlert: 'Staff follow-up needed: Symptom description is brief or unclear.',
      reviewHeading: 'Review Your Registration Details',
      reviewSubheading: "Say 'Confirm' or tap Confirm below to get your OP token.",
      generatingTitle: 'Generating Your OP Token...',
      generatingSubtitle: 'Assigning department and queue number',
      tokenHeading: 'Registration Complete',
      tokenPrefix: 'Token #',
      assignedDoctorLabel: 'Assigned Doctor',
      departmentLabel: 'Department',
      registeredAtLabel: 'Issued At',
      nextPatientButton: 'Register Next Patient',
      voiceHintYesNo: 'Say "Yes" (Haan / Avunu) or "No" (Nahi / Kaadu)',
      voiceHintConfirm: 'Say "Confirm" or tap Confirm, or tap Edit on any field',
      bargeInHintAge: 'Wrong number? Say "No, 45" anytime to update immediately.',
    },
  },
  hi: {
    code: 'hi',
    locale: 'hi-IN',
    label: 'Hindi',
    nativeLabel: 'हिंदी',
    stepLabels: {
      language: 'भाषा',
      name: 'नाम',
      verifyName: 'नाम जाँच',
      age: 'उम्र',
      symptoms: 'लक्षण',
      token: 'टोकन',
    },
    prompts: {
      welcomeAll: 'कृपया अपनी भाषा चुनें।',
      languageSelectedAskName: 'हिंदी चुनी गई। कृपया अपना पूरा नाम बोलें।',
      askName: 'कृपया अपना पूरा नाम बोलें।',
      verifyName: (name) => `मैंने आपका नाम ${name} सुना। क्या यह सही है? हाँ या नहीं बोलें।`,
      confirmNameAck: (name) =>
        `ठीक है, आपका नाम ${name} दर्ज कर लिया गया है। अब कृपया अपनी उम्र बताइए।`,
      retryName: 'ठीक है, फिर से बताइए। कृपया अपना पूरा नाम बताएं।',
      bargeInName: (name) => `ठीक है, नाम ${name} कर दिया है। क्या यह सही है?`,
      askAge: 'कृपया अपनी उम्र बोलें।',
      verifyAge: (age) => `मैंने आपकी उम्र ${age} साल सुनी। क्या यह सही है? हाँ या नहीं बोलें।`,
      confirmAgeAck: (age) =>
        `ठीक है, आपकी उम्र ${age} वर्ष दर्ज कर ली गई है। अब कृपया बताइए कि आपको आज क्या परेशानी है।`,
      retryAge: 'ठीक है, फिर से बताइए। कृपया अपनी उम्र बताएं।',
      invalidAgeMissing: 'मुझे सही उम्र सुनाई नहीं दी। कृपया अपनी उम्र स्पष्ट बोलें, जैसे 45।',
      invalidAgeRange: 'उम्र 1 से 120 साल के बीच होनी चाहिए। कृपया दोबारा बोलें।',
      bargeInAge: (age) => `ठीक है, उम्र ${age} कर दी है। क्या यह सही है?`,
      askSymptoms: 'आज आपको क्या स्वास्थ्य समस्या है?',
      symptomClarifyLocation: 'आपको शरीर के किस हिस्से में परेशानी हो रही है?',
      symptomClarifyOnset: 'यह परेशानी कब से शुरू हुई है?',
      symptomClarifyPattern: 'क्या यह परेशानी लगातार रहती है या कभी-कभी होती है?',
      urgentSymptomSafety:
        'जरूरी सुरक्षा सूचना: कृपया अभी पास के अस्पताल स्टाफ या आपातकालीन सेवा से तुरंत मदद लें।',
      verifySymptoms: (symptoms) => `मैंने सुना कि आपको ${symptoms} की समस्या है। क्या यह सही है? हाँ या नहीं बोलें।`,
      confirmSymptomsAck:
        'ठीक है, आपकी परेशानी दर्ज कर ली गई है। अब आइए आपके पंजीकरण की जानकारी की समीक्षा करें।',
      retrySymptoms: 'ठीक है, कृपया अपनी परेशानी फिर से बताएं।',
      bargeInSymptoms: (symptoms) => `ठीक है, समस्या ${symptoms} दर्ज की है। क्या यह सही है?`,
      verifyClarifyYesNo: (readbackPrompt) => `कृपया केवल हाँ या नहीं में उत्तर दें। ${readbackPrompt}`,
      reviewDetails: 'कृपया अपनी जानकारी जाँच लें। टोकन पाने के लिए पुष्टि करें या हाँ बोलें।',
      confirmFinalRegistration:
        'आपका पंजीकरण पुष्ट हो गया है। कृपया प्रतीक्षा करें, आपका ओपी टोकन बनाया जा रहा है।',
      generatingToken:
        'आपका पंजीकरण पुष्ट हो गया है। कृपया प्रतीक्षा करें, आपका ओपी टोकन बनाया जा रहा है।',
      tokenComplete: (tokenNumber, department, doctor) =>
        `आपका पंजीकरण पूरा हो गया है। आपका टोकन नंबर ${tokenNumber} है। आपको ${department} में जाना होगा। आपके डॉक्टर ${doctor} हैं।`,
      tokenReady: (tokenNumber, department, doctor) =>
        `आपका पंजीकरण पूरा हो गया है। आपका टोकन नंबर ${tokenNumber} है। आपको ${department} में जाना होगा। आपके डॉक्टर ${doctor} हैं।`,
      noInputTimeout: 'मुझे कुछ सुनाई नहीं दिया। कृपया माइक्रोफोन के पास आकर बोलें।',
    },
    departments: {
      'General Medicine': 'सामान्य चिकित्सा विभाग',
      Cardiology: 'हृदय रोग विभाग',
      Orthopedics: 'हड्डी रोग विभाग',
      Ophthalmology: 'नेत्र रोग विभाग',
      ENT: 'कान, नाक और गला विभाग',
      Dermatology: 'त्वचा रोग विभाग',
      Gastroenterology: 'पेट और पाचन रोग विभाग',
    },
    doctors: {
      'Dr. Rao': 'डॉ. राव',
      'Dr. Sharma': 'डॉ. शर्मा',
      'Dr. Reddy': 'डॉ. रेड्डी',
      'Dr. Iyer': 'डॉ. अय्यर',
      'Dr. Nair': 'डॉ. नायर',
      'Dr. Kapoor': 'डॉ. कपूर',
      'Dr. Verma': 'डॉ. वर्मा',
    },
    ui: {
      hospitalTitle: 'ऑनलाइन वॉइस ओपी पंजीकरण',
      kioskSubtitle: 'ओपीडी स्व-सेवा पंजीकरण कियोस्क',
      startOver: 'फिर से शुरू करें',
      selectLanguageTitle: 'स्वागत है · अपनी भाषा चुनें',
      selectLanguageSubtitle: 'आवाज़ से पंजीकरण शुरू करने के लिए भाषा दबाएँ',
      hearWelcomeButton: 'स्वागत संदेश सुनें',
      customAutoDetectTitle: 'कस्टम · बोलकर भाषा चुनें (Auto-Detect)',
      customAutoDetectSubtitle: 'English, हिंदी, या తెలుగు में बोलें — सिस्टम अपने आप आपकी भाषा पहचान लेगा',
      customAutoDetectListening: 'English, हिंदी, या తెలుగు में कुछ शब्द बोलें...',
      customAutoDetectPrompt: 'कृपया अब अपनी पसंदीदा भाषा में बोलें।',
      customAutoDetectBack: 'भाषा विकल्पों पर वापस जाएँ',
      detectedLanguageBanner: 'पहचानी गई भाषा:',
      yesButton: 'हाँ, सही है',
      noButton: 'नहीं, दोबारा बोलें',
      confirmButton: 'पुष्टि करें और टोकन लें',
      retrySpeakButton: 'दोबारा बोलें',
      interruptSpeakButton: 'रोकें और अभी बोलें',
      typeFallbackLabel: 'या यहाँ लिखें (सहायक इनपुट)',
      typeFallbackPlaceholder: 'नाम, उम्र, हाँ/नहीं, या समस्या लिखें...',
      submitTypedButton: 'जमा करें',
      listeningLabel: 'सुन रहे हैं — स्पष्ट बोलें',
      speakingLabel: 'बोल रहे हैं — कृपया सुनें',
      processingLabel: 'जाँच हो रही है...',
      micPausedLabel: 'माइक्रोफोन तैयार है',
      heardYouSay: 'सुना गया:',
      capturedNameLabel: 'मरीज़ का नाम',
      capturedAgeLabel: 'मरीज़ की उम्र',
      capturedSymptomsLabel: 'स्वास्थ्य समस्या / लक्षण',
      originalSymptomsLabel: 'मूल विवरण',
      normalizedSymptomsLabel: 'सारांश',
      urgentSafetyTitle: 'तत्काल सुरक्षा सूचना',
      confirmedLabel: 'पुष्ट',
      editButton: 'बदलें',
      yearsUnit: 'साल',
      unclearSymptomsStaffAlert: 'स्टाफ ध्यान दें: लक्षण विवरण अस्पष्ट है, कृपया मरीज़ से पूछें।',
      reviewHeading: 'अपनी जानकारी की जाँच करें',
      reviewSubheading: "ओपीडी टोकन के लिए 'पुष्टि करें' या 'हाँ' बोलें, या नीचे बटन दबाएँ।",
      generatingTitle: 'आपका ओपी टोकन बन रहा है...',
      generatingSubtitle: 'विभाग और डॉक्टर तय किए जा रहे हैं',
      tokenHeading: 'पंजीकरण पूरा हुआ',
      tokenPrefix: 'टोकन #',
      assignedDoctorLabel: 'नियुक्त डॉक्टर',
      departmentLabel: 'विभाग',
      registeredAtLabel: 'समय',
      nextPatientButton: 'अगले मरीज़ का पंजीकरण करें',
      voiceHintYesNo: '"हाँ" (सही है) या "नहीं" (गलत है) बोलें',
      voiceHintConfirm: '"पुष्टि करें" या "हाँ" बोलें, या किसी जानकारी को बदलें',
      bargeInHintAge: 'गलत उम्र? तुरंत बदलने के लिए "नहीं, 45" बोलें।',
    },
  },
  te: {
    code: 'te',
    locale: 'te-IN',
    label: 'Telugu',
    nativeLabel: 'తెలుగు',
    stepLabels: {
      language: 'భాష',
      name: 'పేరు',
      verifyName: 'పేరు నిర్ధారణ',
      age: 'వయస్సు',
      symptoms: 'లక్షణాలు',
      token: 'టోకెన్',
    },
    prompts: {
      welcomeAll: 'దయచేసి మీ భాషను ఎంచుకోండి.',
      languageSelectedAskName: 'తెలుగు ఎంచుకోబడింది. దయచేసి మీ పూర్తి పేరు చెప్పండి.',
      askName: 'దయచేసి మీ పూర్తి పేరు చెప్పండి.',
      verifyName: (name) => `మీ పేరు ${name} అని విన్నాను. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి.`,
      confirmNameAck: (name) =>
        `సరే, మీ పేరు ${name} గా నిర్ధారించబడింది. ఇప్పుడు దయచేసి మీ వయస్సు చెప్పండి.`,
      retryName: 'సరే, మళ్లీ చెబుదాం. దయచేసి మీ పూర్తి పేరు చెప్పండి.',
      bargeInName: (name) => `సరే, ${name} గా మార్చాను. ఇది సరైనదేనా?`,
      askAge: 'దయచేసి మీ వయస్సు చెప్పండి.',
      verifyAge: (age) => `మీ వయస్సు ${age} సంవత్సరాలు అని విన్నాను. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి.`,
      confirmAgeAck: (age) =>
        `సరే, మీ వయస్సు ${age} సంవత్సరాలుగా నిర్ధారించబడింది. ఇప్పుడు ఈ రోజు మీకు ఉన్న ఆరోగ్య సమస్య ఏమిటో చెప్పండి.`,
      retryAge: 'సరే, మళ్లీ చెబుదాం. దయచేసి మీ వయస్సు చెప్పండి.',
      invalidAgeMissing: 'సరైన వయస్సు వినిపించలేదు. దయచేసి మీ వయస్సు స్పష్టంగా చెప్పండి, ఉదాహరణకు 45.',
      invalidAgeRange: 'వయస్సు 1 నుండి 120 మధ్య ఉండాలి. దయచేసి మళ్ళీ చెప్పండి.',
      bargeInAge: (age) => `సరే, ${age} కి మార్చాను. ఇది సరైనదేనా?`,
      askSymptoms: 'ఈ రోజు మీకు ఉన్న ఆరోగ్య సమస్య ఏమిటి?',
      symptomClarifyLocation: 'మీ శరీరంలోని ఏ భాగంలో ఇబ్బందిగా ఉంది?',
      symptomClarifyOnset: 'ఈ ఇబ్బంది ఎప్పటి నుండి మొదలైంది?',
      symptomClarifyPattern: 'ఈ ఇబ్బంది ఎప్పుడూ ఉంటుందా లేక మధ్యమధ్యలో వస్తుందా?',
      urgentSymptomSafety:
        'ముఖ్య భద్రతా గమనిక: దయచేసి వెంటనే సమీప ఆసుపత్రి సిబ్బందిని లేదా అత్యవసర సేవలను సంప్రదించండి.',
      verifySymptoms: (symptoms) => `మీకు ${symptoms} సమస్య ఉందని విన్నాను. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి.`,
      confirmSymptomsAck:
        'సరే, మీ లక్షణాలు నమోదు చేయబడ్డాయి. ఇప్పుడు మీ నమోదు వివరాలను సమీక్షిద్దాం.',
      retrySymptoms: 'సరే, దయచేసి మీ సమస్యను మళ్లీ వివరించండి.',
      bargeInSymptoms: (symptoms) => `సరే, ${symptoms} గా మార్చాను. ఇది సరైనదేనా?`,
      verifyClarifyYesNo: (readbackPrompt) => `దయచేసి అవును లేదా కాదు అని చెప్పండి. ${readbackPrompt}`,
      reviewDetails: 'దయచేసి మీ వివరాలను సరిచూసుకోండి. టోకెన్ కోసం నిర్ధారించు లేదా అవును అని చెప్పండి.',
      confirmFinalRegistration:
        'మీ నమోదు నిర్ధారించబడింది. దయచేసి వేచి ఉండండి, మీ ఓపీ టోకెన్ తయారు చేయబడుతోంది.',
      generatingToken:
        'మీ నమోదు నిర్ధారించబడింది. దయచేసి వేచి ఉండండి, మీ ఓపీ టోకెన్ తయారు చేయబడుతోంది.',
      tokenComplete: (tokenNumber, department, doctor) =>
        `మీ నమోదు పూర్తయింది. మీ టోకెన్ నంబర్ ${tokenNumber}. మీరు ${department} విభాగానికి వెళ్ళాలి. మీకు కేటాయించిన డాక్టర్ ${doctor}.`,
      tokenReady: (tokenNumber, department, doctor) =>
        `మీ నమోదు పూర్తయింది. మీ టోకెన్ నంబర్ ${tokenNumber}. మీరు ${department} విభాగానికి వెళ్ళాలి. మీకు కేటాయించిన డాక్టర్ ${doctor}.`,
      noInputTimeout: 'నాకు ఏమీ వినిపించలేదు. దయచేసి మైక్రోఫోన్ దగ్గరగా మాట్లాడండి.',
    },
    departments: {
      'General Medicine': 'జనరల్ మెడిసిన్',
      Cardiology: 'కార్డియాలజీ',
      Orthopedics: 'ఆర్థోపెడిక్స్',
      Ophthalmology: 'కంటి విభాగం',
      ENT: 'ఈఎన్‌టీ',
      Dermatology: 'చర్మ విభాగం',
      Gastroenterology: 'గ్యాస్ట్రోఎంటరాలజీ',
    },
    doctors: {
      'Dr. Rao': 'డాక్టర్ రావు',
      'Dr. Sharma': 'డాక్టర్ శర్మ',
      'Dr. Reddy': 'డాక్టర్ రెడ్డి',
      'Dr. Iyer': 'డాక్టర్ అయ్యర్',
      'Dr. Nair': 'డాక్టర్ నాయర్',
      'Dr. Kapoor': 'డాక్టర్ కపూర్',
      'Dr. Verma': 'డాక్టర్ వర్మ',
    },
    ui: {
      hospitalTitle: 'ఆన్‌లైన్ వాయిస్ ఓపీ నమోదు',
      kioskSubtitle: 'స్వీయ-సేవ ఓపీ నమోదు కియోస్క్',
      startOver: 'మళ్ళీ ప్రారంభించండి',
      selectLanguageTitle: 'స్వాగతం · మీ భాషను ఎంచుకోండి',
      selectLanguageSubtitle: 'వాయిస్ నమోదు ప్రారంభించడానికి భాషను నొక్కండి',
      hearWelcomeButton: 'స్వాగత సందేశం వినండి',
      customAutoDetectTitle: 'కస్టమ్ · మాట్లాడి భాషను గుర్తించండి (Auto-Detect)',
      customAutoDetectSubtitle: 'English, हिंदी, లేదా తెలుగు లో మాట్లాడండి — కియోస్క్ మీ భాషను గుర్తిస్తుంది',
      customAutoDetectListening: 'English, हिंदी, లేదా తెలుగు లో కొన్ని మాటలు చెప్పండి...',
      customAutoDetectPrompt: 'దయచేసి ఇప్పుడు మీకు నచ్చిన భాషలో మాట్లాడండి.',
      customAutoDetectBack: 'భాష ఎంపికలకు తిరిగి వెళ్ళండి',
      detectedLanguageBanner: 'గుర్తించిన భాష:',
      yesButton: 'అవును, సరైనదే',
      noButton: 'కాదు, మళ్ళీ చెప్పండి',
      confirmButton: 'నిర్ధారించి టోకెన్ పొందండి',
      retrySpeakButton: 'మళ్ళీ మాట్లాడండి',
      interruptSpeakButton: 'ఆపి ఇప్పుడే మాట్లాడండి',
      typeFallbackLabel: 'లేదా ఇక్కడ టైప్ చేయండి',
      typeFallbackPlaceholder: 'పేరు, వయస్సు, అవును/కాదు, లేదా సమస్య టైప్ చేయండి...',
      submitTypedButton: 'సమర్పించండి',
      listeningLabel: 'వింటున్నాము — స్పష్టంగా చెప్పండి',
      speakingLabel: 'మాట్లాడుతున్నాము — దయచేసి వినండి',
      processingLabel: 'పరిశీలిస్తున్నాము...',
      micPausedLabel: 'మైక్రోఫోన్ సిద్ధంగా ఉంది',
      heardYouSay: 'విన్నది:',
      capturedNameLabel: 'రోగి పేరు',
      capturedAgeLabel: 'రోగి వయస్సు',
      capturedSymptomsLabel: 'ఆరోగ్య సమస్య / లక్షణాలు',
      originalSymptomsLabel: 'అసలు వివరణ',
      normalizedSymptomsLabel: 'సారాంశం',
      urgentSafetyTitle: 'తక్షణ భద్రతా సూచన',
      confirmedLabel: 'నిర్ధారించబడింది',
      editButton: 'మార్చండి',
      yearsUnit: 'సంవత్సరాలు',
      unclearSymptomsStaffAlert: 'సిబ్బంది గమనిక: లక్షణాల వివరాలు స్పష్టంగా లేవు, దయచేసి రోగిని అడగండి.',
      reviewHeading: 'మీ వివరాలను సరిచూసుకోండి',
      reviewSubheading: "టోకెన్ పొందడానికి 'అవును' లేదా 'నిర్ధారించు' అని చెప్పండి లేదా బటన్ నొక్కండి.",
      generatingTitle: 'మీ ఓపీ టోకెన్ తయారవుతోంది...',
      generatingSubtitle: 'విభాగం మరియు డాక్టర్‌ను కేటాయిస్తున్నాము',
      tokenHeading: 'నమోదు పూర్తయింది',
      tokenPrefix: 'టోకెన్ #',
      assignedDoctorLabel: 'కేటాయించిన డాక్టర్',
      departmentLabel: 'విభాగం',
      registeredAtLabel: 'సమయం',
      nextPatientButton: 'తదుపరి రోగిని నమోదు చేయండి',
      voiceHintYesNo: '"అవును" (సరైనదే) లేదా "కాదు" (తప్పు) అని చెప్పండి',
      voiceHintConfirm: '"అవును" లేదా "నిర్ధారించు" అని చెప్పండి, లేదా మార్చండి',
      bargeInHintAge: 'తప్పు వయస్సా? వెంటనే మార్చడానికి "కాదు, 45" అని చెప్పండి.',
    },
  },
};

export function getLocalizedTokenDetails(
  department: string,
  doctor: string,
  language: LanguageCode
): { department: string; doctor: string } {
  const t = TRANSLATIONS[language];
  return {
    department: t.departments[department] ?? department,
    doctor: t.doctors[doctor] ?? doctor,
  };
}
