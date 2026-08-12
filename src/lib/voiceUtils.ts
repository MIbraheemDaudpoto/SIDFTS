/**
 * Enhanced Text-to-Speech Utility for Sindhi, Urdu, and English
 * Specifically tuned for SIDFTS multilingual police assistant responses.
 */

export interface VoiceOptions {
  languageMode?: 'auto' | 'ur' | 'sd' | 'en';
  speechRate?: number;
  pitch?: number;
}

/**
 * Detects whether text is primarily Sindhi, Urdu, or English.
 */
export const detectLanguageScript = (text: string): 'sd' | 'ur' | 'en' => {
  if (!text) return 'en';

  // Sindhi-specific characters and high-frequency Sindhi words
  const sindhiPattern = /[\u067B\u067D\u067E\u0680\u0683\u0684\u0686\u0687\u068D\u068E\u0690\u0698\u06A6\u06B1\u06B3\u06B4\u06BD\u06C1\u06D2]|توهان|سنڌ|جيڪو|ڪريو|آهي|ناهي|ٿاڻو|شڪايت|مرحلا/i;
  
  // Extended Arabic script used for Urdu and Sindhi
  const arabicScriptPattern = /[\u0600-\u06FF]/;

  if (sindhiPattern.test(text)) {
    return 'sd';
  }
  if (arabicScriptPattern.test(text)) {
    return 'ur';
  }
  return 'en';
};

/**
 * Prepares text for speech engine by stripping markdown, emojis, URLs, and formatting stutters.
 */
export const preparePhoneticText = (text: string): string => {
  if (!text) return '';

  return text
    // Remove markdown formatting
    .replace(/[*#_~`>]/g, ' ')
    // Replace URL links
    .replace(/https?:\/\/\S+/g, '')
    // Replace markdown links [text](url) with just text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // Remove bullet points
    .replace(/^[\s-*•]+/gm, ' ')
    // Remove emojis & visual symbols
    .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '')
    // Clean up multiple spaces
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Selects the optimal browser speech synthesis voice for Sindhi, Urdu, or English.
 */
export const getBestVoice = (
  lang: 'sd' | 'ur' | 'en'
): { voice: SpeechSynthesisVoice | null; langCode: string } => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { voice: null, langCode: 'en-US' };
  }

  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) {
    const defaultCodes = {
      sd: 'sd-PK',
      ur: 'ur-PK',
      en: 'en-US'
    };
    return { voice: null, langCode: defaultCodes[lang] };
  }

  const findByLang = (prefixes: string[]) => {
    for (const prefix of prefixes) {
      const match = voices.find(
        v => v.lang.toLowerCase().startsWith(prefix.toLowerCase()) || 
             v.name.toLowerCase().includes(prefix.toLowerCase())
      );
      if (match) return match;
    }
    return null;
  };

  if (lang === 'sd') {
    // 1. Sindhi voice if available
    const sdVoice = findByLang(['sd-PK', 'sd', 'sindhi']);
    if (sdVoice) return { voice: sdVoice, langCode: sdVoice.lang };

    // 2. Urdu voice fallback (closest phonetic mapping for South Asian Arabic script)
    const urVoice = findByLang(['ur-PK', 'ur-IN', 'ur', 'urdu']);
    if (urVoice) return { voice: urVoice, langCode: urVoice.lang };

    // 3. Hindi fallback (same South Asian phonetic consonant inventory)
    const hiVoice = findByLang(['hi-IN', 'hi', 'hindi']);
    if (hiVoice) return { voice: hiVoice, langCode: hiVoice.lang };

    // 4. Arabic fallback
    const arVoice = findByLang(['ar-SA', 'ar']);
    if (arVoice) return { voice: arVoice, langCode: arVoice.lang };

    return { voice: null, langCode: 'ur-PK' };
  }

  if (lang === 'ur') {
    // 1. Urdu voice
    const urVoice = findByLang(['ur-PK', 'ur-IN', 'ur', 'urdu']);
    if (urVoice) return { voice: urVoice, langCode: urVoice.lang };

    // 2. Hindi fallback
    const hiVoice = findByLang(['hi-IN', 'hi', 'hindi']);
    if (hiVoice) return { voice: hiVoice, langCode: hiVoice.lang };

    // 3. Arabic fallback
    const arVoice = findByLang(['ar-SA', 'ar']);
    if (arVoice) return { voice: arVoice, langCode: arVoice.lang };

    return { voice: null, langCode: 'ur-PK' };
  }

  // English voice
  const saEnVoice = findByLang(['en-PK', 'en-IN']);
  if (saEnVoice) return { voice: saEnVoice, langCode: saEnVoice.lang };

  const defaultEn = voices.find(v => v.lang.toLowerCase().startsWith('en'));
  return { voice: defaultEn || null, langCode: defaultEn ? defaultEn.lang : 'en-US' };
};

/**
 * Speaks text out loud using optimal voice matching, pitch, and speed adjustments.
 */
export const speakEnhancedText = (
  text: string,
  options: VoiceOptions = {},
  onEnd?: () => void,
  onError?: () => void
): SpeechSynthesisUtterance | null => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    alert("Text-to-speech is not supported in this browser.");
    if (onError) onError();
    return null;
  }

  window.speechSynthesis.cancel();

  const cleanText = preparePhoneticText(text);
  if (!cleanText) {
    if (onEnd) onEnd();
    return null;
  }

  const detectedLang = options.languageMode && options.languageMode !== 'auto'
    ? options.languageMode
    : detectLanguageScript(cleanText);

  const { voice, langCode } = getBestVoice(detectedLang);

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = langCode;

  if (voice) {
    utterance.voice = voice;
  }

  // Optimize speech cadence for Sindhi and Urdu
  if (detectedLang === 'sd' || detectedLang === 'ur') {
    // Slightly slower rate and gentle pitch curve for clear Urdu/Sindhi articulation
    utterance.rate = options.speechRate ?? 0.88;
    utterance.pitch = options.pitch ?? 1.02;
  } else {
    utterance.rate = options.speechRate ?? 0.95;
    utterance.pitch = options.pitch ?? 1.0;
  }

  utterance.onend = () => {
    if (onEnd) onEnd();
  };

  utterance.onerror = (e) => {
    console.warn("Speech synthesis notice:", e);
    if (onError) onError();
  };

  window.speechSynthesis.speak(utterance);
  return utterance;
};
