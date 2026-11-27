import React, { useState } from 'react';
import { Volume2, VolumeX, Plus, Sparkles, Globe, Heart } from 'lucide-react';
import { SpeechSynthesizer } from '@/core/speech/SpeechSynthesizer';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useA11yStore } from '@/store/useA11yStore';

export const ExpressView: React.FC = () => {
  const [customText, setCustomText] = useState('');
  const { announce } = useA11yStore();
  const synth = SpeechSynthesizer.getInstance();

  const samplePhrases = [
    { id: '1', text: 'Hello, how are you?', category: 'Greeting' },
    { id: '2', text: 'Yes, please.', category: 'Response' },
    { id: '3', text: 'No, thank you.', category: 'Response' },
    { id: '4', text: 'I need assistance.', category: 'Urgent' },
    { id: '5', text: 'Where is the exit?', category: 'Direction' },
    { id: '6', text: 'Thank you very much.', category: 'Courtesy' },
  ];

  const handleSpeak = (text: string, isUrgent = false) => {
    synth.speak(text, isUrgent ? 'urgent' : 'normal');
    announce(`Spoke: ${text}`, 'polite');
  };

  const handleStopSpeech = () => {
    synth.stop();
    announce('Speech stopped', 'polite');
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customText.trim()) {
      handleSpeak(customText);
      setCustomText('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Module Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-800 pb-4">
        <div>
          <h1 className="text-3xl font-black text-blue-400">EXPRESS — Communication Assistance</h1>
          <p className="text-neutral-300 mt-1">
            Augmentative and Alternative Communication (AAC) board for non-verbal and speech-impaired individuals.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleStopSpeech}
            className="flex items-center gap-2"
            title="Stop Speech"
          >
            <VolumeX className="w-4 h-4" aria-hidden="true" />
            <span>Stop Audio</span>
          </Button>
        </div>
      </div>

      {/* Interactive Communication Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Phrase Board */}
        <div className="lg:col-span-2 space-y-6">
          <Card title="Quick AAC Phrases">
            <p className="text-sm text-neutral-400 mb-4">
              Tap any tile to vocalize the phrase immediately using device speech synthesis.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {samplePhrases.map((phrase) => (
                <button
                  key={phrase.id}
                  onClick={() => handleSpeak(phrase.text, phrase.category === 'Urgent')}
                  className={`p-4 rounded-xl border-2 text-left font-bold transition-all min-h-[64px] flex flex-col justify-between focus-visible:ring-4 focus-visible:ring-yellow-400 active:scale-95 ${
                    phrase.category === 'Urgent'
                      ? 'bg-red-950/60 border-red-500 hover:bg-red-900 text-red-200'
                      : 'bg-neutral-900 border-neutral-700 hover:border-blue-400 hover:bg-neutral-800 text-white'
                  }`}
                  aria-label={`Vocalize: ${phrase.text}`}
                >
                  <span className="text-base">{phrase.text}</span>
                  <span className="text-xs uppercase tracking-wider text-neutral-400 mt-2">
                    {phrase.category}
                  </span>
                </button>
              ))}
            </div>
          </Card>

          {/* Custom Text to Speech Form */}
          <Card title="Type to Speak">
            <form onSubmit={handleCustomSubmit} className="space-y-4">
              <div>
                <label htmlFor="custom-speech-input" className="sr-only">
                  Type custom message to speak
                </label>
                <input
                  id="custom-speech-input"
                  type="text"
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="Type any message here..."
                  className="w-full bg-neutral-950 border-2 border-neutral-700 rounded-xl px-4 py-3 text-white text-lg focus-visible:ring-4 focus-visible:ring-yellow-400 focus-visible:outline-none min-h-[48px]"
                />
              </div>
              <div className="flex gap-3">
                <Button
                  type="submit"
                  variant="primary"
                  className="flex items-center gap-2"
                  disabled={!customText.trim()}
                >
                  <Volume2 className="w-5 h-5" aria-hidden="true" />
                  <span>Speak Now</span>
                </Button>
              </div>
            </form>
          </Card>
        </div>

        {/* Planned AI Features Column */}
        <div className="space-y-4">
          <Card title="Module Status: Phase 6 Planned Features">
            <div className="space-y-3 text-sm">
              <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl space-y-1">
                <div className="flex items-center gap-2 font-bold text-blue-400">
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>AI Reply Suggestions</span>
                </div>
                <p className="text-neutral-400 text-xs">
                  Context-aware predictive responses requiring explicit one-tap user approval.
                </p>
              </div>

              <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl space-y-1">
                <div className="flex items-center gap-2 font-bold text-white">
                  <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Multilingual Support</span>
                </div>
                <p className="text-neutral-400 text-xs">
                  Bilingual English and Hindi vocalization with regional phonetic pronunciations.
                </p>
              </div>

              <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl space-y-1">
                <div className="flex items-center gap-2 font-bold text-white">
                  <Heart className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Offline Phrase Categories</span>
                </div>
                <p className="text-neutral-400 text-xs">
                  Full custom vocabulary persistence in local IndexedDB without internet access.
                </p>
              </div>

              <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl space-y-1">
                <div className="flex items-center gap-2 font-bold text-white">
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Visual Symbol Grid</span>
                </div>
                <p className="text-neutral-400 text-xs">
                  Standard symbol/pictogram AAC board layout for simplified cognitive access.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
