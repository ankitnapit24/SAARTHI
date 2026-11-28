import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Volume2,
  VolumeX,
  FileText,
  Trash2,
  Mic,
  MicOff,
  Check,
  User,
  MessageSquare,
  Send,
} from 'lucide-react';
import { SpeechSynthesizer } from '@/core/speech/SpeechSynthesizer';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useA11yStore } from '@/store/useA11yStore';

interface PersonData {
  name: string;
  aboutMe: string;
}

interface DialogItem {
  id: string;
  question: string;
  answer: string;
  timestamp: string;
}

const LOCAL_STORAGE_KEY = 'saarthi_person_data';

export const ExpressView: React.FC = () => {
  const { announce } = useA11yStore();
  const synth = SpeechSynthesizer.getInstance();

  // --------------------------------------------------------------------------
  // Person Data (About Me) State
  // --------------------------------------------------------------------------
  const [name, setName] = useState<string>('');
  const [aboutMe, setAboutMe] = useState<string>('');
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [isDictatingAbout, setIsDictatingAbout] = useState<boolean>(false);
  const dictationRef = useRef<any>(null);

  // Load saved profile on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        const parsed: PersonData = JSON.parse(stored);
        if (parsed.name) setName(parsed.name);
        if (parsed.aboutMe) setAboutMe(parsed.aboutMe);
        setIsSaved(true);
      }
    } catch (e) {
      console.warn('Failed to load person data from localStorage:', e);
    }
  }, []);

  const handleUpdateProfile = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      const data: PersonData = { name: name.trim(), aboutMe: aboutMe.trim() };
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
      setIsSaved(true);
      announce('Profile updated and saved locally.', 'polite');
      setTimeout(() => setIsSaved(false), 3000);
    } catch {
      announce('Failed to save profile.', 'assertive');
    }
  };

  const handleClearProfile = () => {
    setName('');
    setAboutMe('');
    setIsSaved(false);
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    announce('Profile cleared.', 'polite');
  };

  // Optional voice dictation for "About You"
  const handleToggleDictation = () => {
    if (isDictatingAbout) {
      if (dictationRef.current) {
        try { dictationRef.current.stop(); } catch {}
      }
      setIsDictatingAbout(false);
      announce('Dictation stopped.', 'polite');
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      announce('Speech recognition not supported in this browser.', 'assertive');
      return;
    }

    try {
      const rec = new SpeechRecognition();
      dictationRef.current = rec;
      rec.lang = 'en-IN';
      rec.continuous = false;
      rec.interimResults = false;

      rec.onstart = () => {
        setIsDictatingAbout(true);
        announce('Listening. Speak your description.', 'polite');
      };

      rec.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setAboutMe((prev) => (prev ? `${prev} ${transcript}` : transcript));
          announce('Added speech to description.', 'polite');
        }
      };

      rec.onerror = () => setIsDictatingAbout(false);
      rec.onend = () => setIsDictatingAbout(false);
      rec.start();
    } catch {
      setIsDictatingAbout(false);
    }
  };

  // --------------------------------------------------------------------------
  // Voice Q&A Assistant State & Engine
  // --------------------------------------------------------------------------
  const [isAssistantActive, setIsAssistantActive] = useState<boolean>(false);
  const [assistantLanguage, setAssistantLanguage] = useState<'en' | 'hi'>('en');
  const [dialogHistory, setDialogHistory] = useState<DialogItem[]>([]);
  const [interimQuestion, setInterimQuestion] = useState<string>('');
  const [manualQuestion, setManualQuestion] = useState<string>('');
  const assistantRecognitionRef = useRef<any>(null);
  const isAssistantActiveRef = useRef<boolean>(false);

  /**
   * Smart profile-aware question answering logic
   */
  const answerQuestion = useCallback(
    (question: string, lang: 'en' | 'hi'): string => {
      const q = question.toLowerCase();
      const currentName = name.trim();
      const currentAbout = aboutMe.trim();

      // 1. Name query
      if (q.includes('name') || q.includes('naam') || q.includes('who are you') || q.includes('kaun ho') || q.includes('kon ho')) {
        if (lang === 'hi') {
          return currentName ? `मेरा नाम ${currentName} है।` : 'मैं अपनी ओर से सारथी वॉइस असिस्टेंट का उपयोग कर रहा हूँ।';
        }
        return currentName ? `My name is ${currentName}.` : 'I am using SAARTHI voice assistant to speak on my behalf.';
      }

      // 2. Age query
      if (q.includes('age') || q.includes('how old') || q.includes('umar') || q.includes('saal')) {
        const ageMatch = currentAbout.match(/\b(\d{1,2})\b/);
        if (ageMatch) {
          if (lang === 'hi') return `मेरी उम्र ${ageMatch[1]} वर्ष है।`;
          return `I am ${ageMatch[1]} years old.`;
        }
        if (lang === 'hi') return 'मेरी उम्र मेरी प्रोफ़ाइल में दर्ज है।';
        return 'My age is noted in my saved profile.';
      }

      // 3. Allergy query
      if (q.includes('allerg') || q.includes('peanut') || q.includes('food') || q.includes('khana') || q.includes('diet')) {
        const allergyMatch = currentAbout.match(/(allergic to [^.,]+|allergy [^.,]+)/i);
        if (allergyMatch) {
          if (lang === 'hi') return `मुझे एलर्जी की समस्या है: ${allergyMatch[0]}।`;
          return `Please note: I am ${allergyMatch[0]}.`;
        }
        if (lang === 'hi') return 'कृपया मेरी प्रोफ़ाइल में मेरी एलर्जी संबंधी जानकारी देखें।';
        return 'Please review my dietary information in my profile.';
      }

      // 4. Mobility / Wheelchair / Physical condition
      if (q.includes('wheelchair') || q.includes('walk') || q.includes('chal') || q.includes('takleef') || q.includes('help you walk')) {
        if (currentAbout.toLowerCase().includes('wheelchair')) {
          if (lang === 'hi') return 'हाँ, मैं गतिशीलता के लिए व्हीलचेयर का उपयोग करता हूँ। आवश्यकता पड़ने पर कृपया सहायता करें।';
          return 'Yes, I am a wheelchair user. Please assist if navigating stairs or obstacles.';
        }
      }

      // 5. Hobbies / Sports / Interests
      if (q.includes('cricket') || q.includes('music') || q.includes('hobby') || q.includes('like') || q.includes('pasand')) {
        if (currentAbout.toLowerCase().includes('cricket') || currentAbout.toLowerCase().includes('music')) {
          if (lang === 'hi') return 'मुझे क्रिकेट और संगीत बहुत पसंद है।';
          return 'I love cricket and music.';
        }
      }

      // 6. Help / Emergency / Assistance
      if (q.includes('help') || q.includes('madad') || q.includes('assistance') || q.includes('water') || q.includes('pani') || q.includes('okay') || q.includes('theek')) {
        if (lang === 'hi') return 'पूछने के लिए धन्यवाद। मैं ठीक हूँ, बस मैं इस वॉइस असिस्टेंट के माध्यम से आपसे संवाद कर रहा हूँ।';
        return 'Thank you for asking. I am doing fine, and I am communicating with you through this device.';
      }

      // 7. General "About You" / Fallback
      if (currentAbout) {
        if (lang === 'hi') return `मेरे बारे में: ${currentAbout}`;
        return `Here is my information: ${currentAbout}`;
      }

      if (lang === 'hi') {
        return 'नमस्ते! मैं बोल नहीं सकता, इसलिए यह डिवाइस मेरी ओर से उत्तर दे रहा है। आप मेरा नाम या कोई भी प्रश्न पूछ सकते हैं।';
      }
      return 'Hello! I am speech-impaired and using SAARTHI to answer on my behalf. Feel free to ask about my name or how to assist me.';
    },
    [name, aboutMe]
  );

  const handleProcessQuestion = useCallback(
    (questionText: string) => {
      const trimmed = questionText.trim();
      if (!trimmed) return;

      const answer = answerQuestion(trimmed, assistantLanguage);
      const newItem: DialogItem = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        question: trimmed,
        answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setDialogHistory((prev) => [newItem, ...prev.slice(0, 19)]);
      setInterimQuestion('');

      // Vocalize response on user's behalf
      synth.speak(
        answer,
        'normal',
        assistantLanguage === 'hi' ? 'hi-IN' : 'en-US'
      );
      announce(`Answered: ${answer}`, 'polite');
    },
    [answerQuestion, assistantLanguage, synth, announce]
  );

  const stopAssistant = useCallback(() => {
    isAssistantActiveRef.current = false;
    if (assistantRecognitionRef.current) {
      try {
        assistantRecognitionRef.current.onend = null;
        assistantRecognitionRef.current.onerror = null;
        assistantRecognitionRef.current.onresult = null;
        assistantRecognitionRef.current.abort();
      } catch {}
      assistantRecognitionRef.current = null;
    }
    setIsAssistantActive(false);
    setInterimQuestion('');
    announce('Voice Assistant stopped.', 'polite');
  }, [announce]);

  const startAssistant = useCallback(
    (lang: 'en' | 'hi') => {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (!SpeechRecognition) {
        announce('Speech recognition not supported in this browser.', 'assertive');
        return;
      }

      try {
        if (assistantRecognitionRef.current) {
          try {
            assistantRecognitionRef.current.abort();
          } catch {}
        }

        const recognition = new SpeechRecognition();
        assistantRecognitionRef.current = recognition;
        isAssistantActiveRef.current = true;
        recognition.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onstart = () => {
          setIsAssistantActive(true);
          announce(
            lang === 'hi'
              ? 'वॉइस असिस्टेंट सक्रिय है। प्रश्न पूछने पर यह आपकी ओर से उत्तर देगा।'
              : 'Voice Assistant active. Listening for questions to answer on your behalf.',
            'polite'
          );
        };

        recognition.onresult = (event: any) => {
          let currentInterim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              handleProcessQuestion(transcript);
            } else {
              currentInterim += transcript;
            }
          }
          setInterimQuestion(currentInterim);
        };

        recognition.onerror = (event: any) => {
          if (event.error === 'no-speech') return;
          console.warn('Voice Assistant error:', event.error);
        };

        recognition.onend = () => {
          if (isAssistantActiveRef.current) {
            try {
              recognition.start();
            } catch {
              setIsAssistantActive(false);
            }
          } else {
            setIsAssistantActive(false);
          }
        };

        recognition.start();
      } catch (err) {
        console.warn('Failed to start voice assistant:', err);
        setIsAssistantActive(false);
      }
    },
    [handleProcessQuestion, announce]
  );

  const handleToggleVoiceAssistant = () => {
    if (isAssistantActive) {
      stopAssistant();
    } else {
      startAssistant(assistantLanguage);
    }
  };

  const handleLanguageSwitch = (newLang: 'en' | 'hi') => {
    setAssistantLanguage(newLang);
    if (isAssistantActive) {
      stopAssistant();
      setTimeout(() => {
        startAssistant(newLang);
      }, 150);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      isAssistantActiveRef.current = false;
      if (assistantRecognitionRef.current) {
        try { assistantRecognitionRef.current.abort(); } catch {}
      }
      if (dictationRef.current) {
        try { dictationRef.current.abort(); } catch {}
      }
      synth.stop();
    };
  }, [synth]);

  // --------------------------------------------------------------------------
  // AAC Quick Phrases & Type to Speak State
  // --------------------------------------------------------------------------
  const [customText, setCustomText] = useState('');

  const samplePhrases = [
    { id: '1', text: 'Hello, how are you?', category: 'Greeting' },
    { id: '2', text: 'Yes, please.', category: 'Response' },
    { id: '3', text: 'No, thank you.', category: 'Response' },
    { id: '4', text: 'I need assistance.', category: 'Urgent' },
    { id: '5', text: 'Where is the exit?', category: 'Direction' },
    { id: '6', text: 'Thank you very much.', category: 'Courtesy' },
  ];

  const handleSpeakPhrase = (text: string, isUrgent = false) => {
    synth.speak(text, isUrgent ? 'urgent' : 'normal', assistantLanguage === 'hi' ? 'hi-IN' : 'en-US');
    announce(`Spoke: ${text}`, 'polite');
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customText.trim()) {
      handleSpeakPhrase(customText);
      setCustomText('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Module Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-800 pb-4">
        <div>
          <h1 className="text-3xl font-black text-yellow-400">EXPRESS — Communication Assistance</h1>
          <p className="text-neutral-300 mt-1">
            Augmentative and Alternative Communication (AAC) board for non-verbal and speech-impaired individuals.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => synth.stop()}
            className="flex items-center gap-2"
            title="Stop Speech"
          >
            <VolumeX className="w-4 h-4" aria-hidden="true" />
            <span>Stop Audio</span>
          </Button>
        </div>
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* CARD 1: Add Person Data (About Me)                                    */}
      {/* -------------------------------------------------------------------- */}
      <Card title="Add Person Data (About Me)">
        <p className="text-sm text-neutral-400 mb-4">
          Describe yourself (text or speak). Saved locally. When someone asks the Voice Assistant a question, it answers on your behalf using this info.
        </p>

        <form onSubmit={handleUpdateProfile} className="space-y-4">
          {/* Name Field */}
          <div>
            <label htmlFor="person-name-input" className="block text-xs font-bold text-neutral-300 uppercase tracking-wider mb-1.5">
              Name (optional)
            </label>
            <input
              id="person-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full bg-black border-2 border-neutral-800 rounded-xl px-4 py-2.5 text-white placeholder-neutral-500 focus:outline-none focus:border-yellow-400 transition-colors"
            />
          </div>

          {/* About You Field */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="person-about-input" className="block text-xs font-bold text-neutral-300 uppercase tracking-wider">
                About you
              </label>
              <button
                type="button"
                onClick={handleToggleDictation}
                className={`text-xs flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors ${
                  isDictatingAbout
                    ? 'bg-red-950/80 border-red-500 text-red-300 animate-pulse'
                    : 'bg-neutral-900 border-neutral-700 text-neutral-400 hover:text-white'
                }`}
                title={isDictatingAbout ? 'Click to stop dictation' : 'Dictate using voice'}
              >
                {isDictatingAbout ? <MicOff className="w-3.5 h-3.5 text-red-400" /> : <Mic className="w-3.5 h-3.5 text-yellow-400" />}
                <span>{isDictatingAbout ? 'Listening...' : 'Voice Input'}</span>
              </button>
            </div>
            <textarea
              id="person-about-input"
              rows={3}
              value={aboutMe}
              onChange={(e) => setAboutMe(e.target.value)}
              placeholder="e.g. I am Rahul, 25, wheelchair user, love cricket and music, allergic to peanuts."
              className="w-full bg-black border-2 border-neutral-800 rounded-xl px-4 py-3 text-white placeholder-neutral-500 focus:outline-none focus:border-yellow-400 transition-colors resize-none leading-relaxed"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              className="px-5 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-black font-black rounded-xl text-sm transition-all duration-150 flex items-center gap-2 shadow-[0_0_15px_rgba(250,204,21,0.25)] active:scale-95"
            >
              <FileText className="w-4 h-4" />
              <span>Update Profile</span>
            </button>

            <button
              type="button"
              onClick={handleClearProfile}
              className="px-4 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl text-sm transition-all duration-150 flex items-center gap-2 active:scale-95"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear</span>
            </button>

            {isSaved && (
              <span className="text-xs text-emerald-400 font-bold flex items-center gap-1.5 ml-2 animate-pulse">
                <Check className="w-4 h-4" />
                <span>Profile saved locally!</span>
              </span>
            )}
          </div>
        </form>
      </Card>

      {/* -------------------------------------------------------------------- */}
      {/* CARD 2: Voice Q&A Assistant                                          */}
      {/* -------------------------------------------------------------------- */}
      <Card title="Voice Q&A Assistant">
        <div className="space-y-4">
          {/* Controls: Start/Stop Button & Language Pill Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleToggleVoiceAssistant}
              className={`px-5 py-3 rounded-xl font-black text-sm flex items-center justify-center gap-2.5 transition-all duration-200 border-2 ${
                isAssistantActive
                  ? 'bg-red-950/90 border-red-500 text-red-200 shadow-[0_0_20px_rgba(239,68,68,0.5)] animate-pulse'
                  : 'bg-yellow-400 hover:bg-yellow-300 text-black border-yellow-300 shadow-[0_0_15px_rgba(250,204,21,0.3)]'
              }`}
            >
              {isAssistantActive ? (
                <>
                  <MicOff className="w-5 h-5 text-red-400" />
                  <span>Stop Voice Assistant</span>
                </>
              ) : (
                <>
                  <Mic className="w-5 h-5 text-black" />
                  <span>Start Voice Assistant</span>
                </>
              )}
            </button>

            {/* Language Switcher Pills */}
            <div className="flex items-center bg-black border-2 border-neutral-800 rounded-xl p-1 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => handleLanguageSwitch('en')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  assistantLanguage === 'en'
                    ? 'bg-yellow-400 text-black shadow-sm font-black'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => handleLanguageSwitch('hi')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  assistantLanguage === 'hi'
                    ? 'bg-yellow-400 text-black shadow-sm font-black'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                हिंदी
              </button>
            </div>
          </div>

          {/* Subtext */}
          <p className="text-xs text-neutral-500">
            Some answers are predefined (offline). Unknown questions are sent to the AI backend if configured.
          </p>

          {/* Active Listening Status Indicator */}
          {isAssistantActive && (
            <div className="p-3 bg-neutral-950 border border-yellow-500/40 rounded-xl flex items-center justify-between text-xs animate-pulse">
              <div className="flex items-center gap-2 text-yellow-300">
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 animate-ping" />
                <span className="font-bold">
                  {assistantLanguage === 'hi'
                    ? 'सहायक सुन रहा है... कोई भी प्रश्न पूछें (उदा. "आपका नाम क्या है?")'
                    : 'Assistant is actively listening for questions (e.g. "What is your name?")'}
                </span>
              </div>
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-yellow-950 text-yellow-400 border border-yellow-700">
                {assistantLanguage === 'hi' ? 'हिंदी मोड' : 'EN MODE'}
              </span>
            </div>
          )}

          {/* Interim speech recognition preview */}
          {interimQuestion && (
            <div className="p-2.5 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-yellow-200 italic">
              Hearing: "{interimQuestion}..."
            </div>
          )}

          {/* Manual Test Question Input */}
          <div className="flex gap-2 pt-1">
            <input
              type="text"
              value={manualQuestion}
              onChange={(e) => setManualQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && manualQuestion.trim()) {
                  handleProcessQuestion(manualQuestion);
                  setManualQuestion('');
                }
              }}
              placeholder={
                assistantLanguage === 'hi'
                  ? 'या यहाँ टाइप करके टेस्ट करें (उदा. "आपका नाम क्या है?")'
                  : 'Or type a question to test (e.g. "What is your name?")'
              }
              className="flex-1 bg-black border border-neutral-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-yellow-400"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                if (manualQuestion.trim()) {
                  handleProcessQuestion(manualQuestion);
                  setManualQuestion('');
                }
              }}
              disabled={!manualQuestion.trim()}
              className="text-xs font-bold"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Ask</span>
            </Button>
          </div>

          {/* Q&A Dialog History */}
          {dialogHistory.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between text-xs text-neutral-400">
                <span className="font-bold uppercase tracking-wider">Conversation Log</span>
                <button
                  onClick={() => setDialogHistory([])}
                  className="text-neutral-500 hover:text-white text-[11px]"
                >
                  Clear history
                </button>
              </div>

              <div className="space-y-2.5 max-h-[260px] overflow-y-auto">
                {dialogHistory.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between text-neutral-400">
                      <span className="font-bold text-neutral-300 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-neutral-500" />
                        <span>Question: "{item.question}"</span>
                      </span>
                      <span className="font-mono text-[10px]">{item.timestamp}</span>
                    </div>
                    <div className="flex items-start justify-between gap-2 pt-1 border-t border-neutral-900 text-white">
                      <p className="font-medium text-emerald-400 flex items-start gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-400" />
                        <span>Answered: {item.answer}</span>
                      </p>
                      <button
                        onClick={() =>
                          synth.speak(
                            item.answer,
                            'normal',
                            assistantLanguage === 'hi' ? 'hi-IN' : 'en-US'
                          )
                        }
                        className="text-neutral-400 hover:text-yellow-400 p-1 shrink-0"
                        title="Replay speech"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* -------------------------------------------------------------------- */}
      {/* Quick AAC Phrases & Custom Type to Speak                             */}
      {/* -------------------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
        <Card title="Quick AAC Phrases">
          <p className="text-xs text-neutral-400 mb-3">
            Tap any tile to vocalize the phrase immediately using device speech synthesis.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {samplePhrases.map((phrase) => (
              <button
                key={phrase.id}
                onClick={() => handleSpeakPhrase(phrase.text, phrase.category === 'Urgent')}
                className={`p-3 rounded-xl border-2 text-left font-bold transition-all min-h-[56px] flex flex-col justify-between focus-visible:ring-2 focus-visible:ring-yellow-400 active:scale-95 ${
                  phrase.category === 'Urgent'
                    ? 'bg-red-950/60 border-red-500 hover:bg-red-900 text-red-200'
                    : 'bg-neutral-900 border-neutral-700 hover:border-yellow-400 hover:bg-neutral-800 text-white'
                }`}
                aria-label={`Vocalize: ${phrase.text}`}
              >
                <span className="text-xs">{phrase.text}</span>
                <span className="text-[10px] uppercase tracking-wider text-neutral-500 mt-1">
                  {phrase.category}
                </span>
              </button>
            ))}
          </div>
        </Card>

        <Card title="Type to Speak">
          <form onSubmit={handleCustomSubmit} className="space-y-3">
            <p className="text-xs text-neutral-400">
              Type any custom message to speak aloud on demand.
            </p>
            <input
              id="custom-speech-input"
              type="text"
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="Type any message here..."
              className="w-full bg-black border-2 border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-yellow-400 transition-colors"
            />
            <Button
              type="submit"
              variant="primary"
              className="flex items-center gap-2 font-bold"
              disabled={!customText.trim()}
            >
              <Volume2 className="w-4 h-4" aria-hidden="true" />
              <span>Speak Now</span>
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};
