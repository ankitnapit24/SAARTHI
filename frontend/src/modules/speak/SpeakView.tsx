import React from 'react';
import { Mic, MicOff, Shield, Activity, Bell, FileText, CheckCircle2 } from 'lucide-react';
import { useAudio } from '@/core/audio/useAudio';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useA11yStore } from '@/store/useA11yStore';

export const SpeakView: React.FC = () => {
  const { error, isLoading, isActive, start, stop } = useAudio(false);
  const { announce } = useA11yStore();

  const handleStartMic = async () => {
    const s = await start();
    if (s) {
      announce('Microphone active. Listening for sound events.', 'polite');
    }
  };

  const handleStopMic = () => {
    stop();
    announce('Microphone stopped and hardware released.', 'polite');
  };

  return (
    <div className="space-y-6">
      {/* Module Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-800 pb-4">
        <div>
          <h1 className="text-3xl font-black text-emerald-400">SPEAK — Hearing Assistance</h1>
          <p className="text-neutral-300 mt-1">
            Real-time speech-to-text, live captioning, and critical environmental sound alerts for deaf and hard-of-hearing users.
          </p>
        </div>
        <StatusBadge
          status={isActive ? 'active' : 'offline'}
          label={isActive ? 'Microphone Active' : 'Microphone Idle'}
        />
      </div>

      {/* Permission & Privacy Explainer */}
      <div className="bg-neutral-900 border-2 border-neutral-800 rounded-2xl p-5 flex items-start gap-4">
        <Shield className="w-7 h-7 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-sm text-neutral-300 space-y-1">
          <p className="font-bold text-white text-base">Microphone Permission Notice</p>
          <p>
            Microphone access is activated only when you click <strong>"Start Microphone"</strong>. Audio streams are analyzed in real time for frequency thresholds and acoustic events. We never record, upload, or store your conversations.
          </p>
        </div>
      </div>

      {/* Error Message if Denied */}
      {error && (
        <ErrorMessage
          title="Microphone Access Error"
          message={error.message}
          onRetry={handleStartMic}
        />
      )}

      {/* Audio Capture & Status Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Live Audio Stream Control */}
        <div className="lg:col-span-2 space-y-6">
          <Card title="Live Audio Monitor">
            <div className="p-8 bg-neutral-950 border-2 border-neutral-800 rounded-xl flex flex-col items-center justify-center text-center gap-4">
              <div
                className={`w-20 h-20 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                  isActive
                    ? 'bg-emerald-950/80 border-emerald-400 text-emerald-400 animate-pulse scale-105'
                    : 'bg-neutral-900 border-neutral-700 text-neutral-500'
                }`}
              >
                {isActive ? (
                  <Activity className="w-10 h-10" aria-hidden="true" />
                ) : (
                  <MicOff className="w-10 h-10" aria-hidden="true" />
                )}
              </div>

              <div>
                <p className="text-xl font-bold text-white">
                  {isActive ? 'Microphone Hardware Active' : 'Microphone Hardware Idle'}
                </p>
                <p className="text-sm text-neutral-400 mt-1 max-w-md">
                  {isActive
                    ? 'Hardware audio stream is active. Track release will trigger immediately when you stop or leave this page.'
                    : 'Press "Start Microphone" to initialize browser audio stream permissions.'}
                </p>
              </div>

              <div className="pt-2">
                {!isActive ? (
                  <Button
                    variant="primary"
                    onClick={handleStartMic}
                    isLoading={isLoading}
                    className="flex items-center gap-2"
                  >
                    <Mic className="w-5 h-5" aria-hidden="true" />
                    <span>Start Microphone</span>
                  </Button>
                ) : (
                  <Button
                    variant="danger"
                    onClick={handleStopMic}
                    className="flex items-center gap-2"
                  >
                    <MicOff className="w-5 h-5" aria-hidden="true" />
                    <span>Stop Microphone</span>
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* Placeholder for Live Captions Window */}
          <Card title="Live Caption Stream">
            <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-6 min-h-[160px] flex flex-col justify-center items-center text-center text-neutral-400">
              <FileText className="w-8 h-8 text-neutral-600 mb-2" aria-hidden="true" />
              <p className="font-semibold text-neutral-300">Live Captions Engine (Phase 7)</p>
              <p className="text-xs text-neutral-500 max-w-md mt-1">
                Real-time speech recognition using Whisper models will stream conversation transcriptions here.
              </p>
            </div>
          </Card>
        </div>

        {/* Right Column: Planned Features & Alerts */}
        <div className="space-y-4">
          <Card title="Module Status: Phase 7 Planned Features">
            <div className="space-y-3 text-sm">
              <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl space-y-1">
                <div className="flex items-center gap-2 font-bold text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Whisper STT (English & Hindi)</span>
                </div>
                <p className="text-neutral-400 text-xs">
                  High-accuracy speech-to-text with bilingual Hindi/English conversation transcription.
                </p>
              </div>

              <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl space-y-1">
                <div className="flex items-center gap-2 font-bold text-amber-400">
                  <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Sound Event Detection</span>
                </div>
                <p className="text-neutral-400 text-xs">
                  Detection of critical environmental sounds: doorbells, fire alarms, sirens, and baby cries.
                </p>
              </div>

              <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl space-y-1">
                <div className="flex items-center gap-2 font-bold text-white">
                  <Activity className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Visual & Haptic Flash Alerts</span>
                </div>
                <p className="text-neutral-400 text-xs">
                  Full-screen visual flash cues and device vibration for users with severe hearing loss.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
