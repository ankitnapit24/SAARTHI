import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Mic,
  MicOff,
  Shield,
  Activity,
  Bell,
  FileText,
  CheckCircle2,
  Copy,
  Check,
  Trash2,
  Download,
  AlertTriangle,
  Globe,
  Radio,
  Volume2,
  Zap,
} from 'lucide-react';
import { useAudio } from '@/core/audio/useAudio';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useA11yStore } from '@/store/useA11yStore';

interface CaptionItem {
  id: string;
  text: string;
  timestamp: string;
  language: string;
}

interface SoundEvent {
  id: string;
  label: string;
  type: 'alarm' | 'loud' | 'voice' | 'ambient';
  timestamp: string;
  level: number;
}

type CaptionLanguage = 'hi-IN' | 'en-IN' | 'en-US';
type CaptionFontSize = 'normal' | 'large' | 'xlarge';

export const SpeakView: React.FC = () => {
  const { stream, error, isLoading, isActive, start, stop } = useAudio(false);
  const { announce } = useA11yStore();

  // --------------------------------------------------------------------------
  // Live Captions (Speech-to-Text) State
  // --------------------------------------------------------------------------
  const [captions, setCaptions] = useState<CaptionItem[]>([]);
  const [interimText, setInterimText] = useState<string>('');
  const [captionLanguage, setCaptionLanguage] = useState<CaptionLanguage>('hi-IN');
  const [fontSize, setFontSize] = useState<CaptionFontSize>('normal');
  const [autoScroll, setAutoScroll] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [sttError, setSttError] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const isTranscribingRef = useRef<boolean>(false);
  const captionsEndRef = useRef<HTMLDivElement>(null);

  // --------------------------------------------------------------------------
  // Web Audio Analyser & Sound Event Detection State
  // --------------------------------------------------------------------------
  const [volumeDb, setVolumeDb] = useState<number>(0);
  const [acousticCategory, setAcousticCategory] = useState<string>('Quiet Ambient');
  const [soundEvents, setSoundEvents] = useState<SoundEvent[]>([]);
  const [activeAlert, setActiveAlert] = useState<{
    label: string;
    description: string;
    type: 'alarm' | 'loud';
    timestamp: string;
  } | null>(null);

  // Alert settings
  const [flashAlertsEnabled, setFlashAlertsEnabled] = useState<boolean>(true);
  const [hapticAlertsEnabled, setHapticAlertsEnabled] = useState<boolean>(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastAlertTimeRef = useRef<{ alarm: number; loud: number }>({ alarm: 0, loud: 0 });

  // --------------------------------------------------------------------------
  // Auto-scroll captions to latest
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (autoScroll && captionsEndRef.current) {
      captionsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [captions, interimText, autoScroll]);

  // --------------------------------------------------------------------------
  // Web Speech API: Continuous Speech Recognition Engine
  // --------------------------------------------------------------------------
  const stopSpeechRecognition = useCallback(() => {
    isTranscribingRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    setIsTranscribing(false);
    setInterimText('');
  }, []);

  const startSpeechRecognition = useCallback((lang: CaptionLanguage) => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSttError('Web Speech API is not supported in this browser. Please use Google Chrome or Microsoft Edge for live captions.');
      return;
    }

    try {
      if (recognitionRef.current) {
        stopSpeechRecognition();
      }

      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      isTranscribingRef.current = true;
      recognition.lang = lang;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsTranscribing(true);
        setSttError(null);
      };

      recognition.onresult = (event: any) => {
        let currentInterim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            const trimmed = transcript.trim();
            if (trimmed) {
              const newItem: CaptionItem = {
                id: `${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
                text: trimmed,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                language:
                  lang === 'hi-IN'
                    ? 'हिन्दी (Hindi)'
                    : lang === 'en-IN'
                    ? 'English (India)'
                    : 'English (US)',
              };
              setCaptions((prev) => [...prev, newItem]);
            }
          } else {
            currentInterim += transcript;
          }
        }
        setInterimText(currentInterim);
      };

      recognition.onerror = (event: any) => {
        if (event.error === 'no-speech') {
          // Gracefully continue listening
          return;
        }
        if (event.error === 'not-allowed') {
          setSttError('Microphone permission denied for speech recognition.');
          setIsTranscribing(false);
          isTranscribingRef.current = false;
        }
      };

      recognition.onend = () => {
        // Continuous restart if mic is still active
        if (isTranscribingRef.current) {
          try {
            recognition.start();
          } catch {
            setIsTranscribing(false);
          }
        } else {
          setIsTranscribing(false);
        }
      };

      recognition.start();
    } catch (err: unknown) {
      console.warn('Speech recognition start error:', err);
      setIsTranscribing(false);
    }
  }, [stopSpeechRecognition]);

  // Clean, seamless language switcher
  const handleLanguageChange = useCallback(
    (newLang: CaptionLanguage) => {
      setCaptionLanguage(newLang);
      announce(
        newLang === 'hi-IN'
          ? 'हिन्दी स्पीच रिकॉग्निशन सक्रिय। आप अब हिन्दी में बोल सकते हैं।'
          : newLang === 'en-IN'
          ? 'English India speech recognition active'
          : 'English US speech recognition active',
        'polite'
      );

      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.abort();
        } catch {}
        recognitionRef.current = null;
      }

      if (isActive) {
        setTimeout(() => {
          startSpeechRecognition(newLang);
        }, 120);
      }
    },
    [isActive, announce, startSpeechRecognition]
  );

  // --------------------------------------------------------------------------
  // Web Audio API: Real-time Frequency Analyser & Sound Event Classifier
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (!isActive || !stream) {
      // Clean up audio context & canvas
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        try {
          audioContextRef.current.close();
        } catch {}
        audioContextRef.current = null;
      }
      analyserRef.current = null;
      setVolumeDb(0);
      setAcousticCategory('Quiet Ambient');
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.75;
      source.connect(analyser);
      analyserRef.current = analyser;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      const timeData = new Uint8Array(bufferLength);

      const render = () => {
        if (!analyserRef.current || !canvasRef.current) return;

        analyserRef.current.getByteFrequencyData(dataArray);
        analyserRef.current.getByteTimeDomainData(timeData);

        // 1. Calculate RMS volume & approx Decibels (0-100 scale)
        let sum = 0;
        for (let i = 0; i < timeData.length; i++) {
          const normalized = (timeData[i] - 128) / 128;
          sum += normalized * normalized;
        }
        const rms = Math.sqrt(sum / timeData.length);
        const approxDb = Math.min(100, Math.round(rms * 160));
        setVolumeDb(approxDb);

        // 2. Frequency Band Decomposition
        // Band 0-3: Low rumble/bass (0-350Hz)
        // Band 4-25: Speech & vocal tract (350Hz-2500Hz)
        // Band 26-64: High pitch, sirens, alarms, whistles (2500Hz-6000Hz)
        let lowEnergy = 0;
        let midEnergy = 0;
        let highEnergy = 0;

        for (let i = 0; i < 4; i++) lowEnergy += dataArray[i];
        for (let i = 4; i < 26; i++) midEnergy += dataArray[i];
        for (let i = 26; i < 64; i++) highEnergy += dataArray[i];

        lowEnergy /= 4 * 255;
        midEnergy /= 22 * 255;
        highEnergy /= 38 * 255;

        const now = Date.now();

        // 3. Sound Event Detection & Classification
        if (approxDb > 75) {
          setAcousticCategory('Loud Acoustic Spike');
          if (now - lastAlertTimeRef.current.loud > 4000) {
            lastAlertTimeRef.current.loud = now;
            const newEvent: SoundEvent = {
              id: `${now}-loud`,
              label: 'Loud Impact / Sudden Noise',
              type: 'loud',
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              level: approxDb,
            };
            setSoundEvents((prev) => [newEvent, ...prev.slice(0, 19)]);

            if (flashAlertsEnabled) {
              setActiveAlert({
                label: 'Loud Sudden Noise Detected!',
                description: `Sound level spiked to ${approxDb} dB in your immediate environment.`,
                type: 'loud',
                timestamp: newEvent.timestamp,
              });
              if (hapticAlertsEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
                try { navigator.vibrate([200, 100, 200]); } catch {}
              }
              announce(`Alert: Loud noise detected at ${approxDb} decibels.`, 'assertive');
            }
          }
        } else if (highEnergy > 0.45 && approxDb > 50) {
          setAcousticCategory('High-Pitch Alarm / Siren');
          if (now - lastAlertTimeRef.current.alarm > 4000) {
            lastAlertTimeRef.current.alarm = now;
            const newEvent: SoundEvent = {
              id: `${now}-alarm`,
              label: 'Alarm / High-Pitch Acoustic Warning',
              type: 'alarm',
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              level: approxDb,
            };
            setSoundEvents((prev) => [newEvent, ...prev.slice(0, 19)]);

            if (flashAlertsEnabled) {
              setActiveAlert({
                label: 'Siren or Alarm Frequency Detected!',
                description: 'Persistent high-pitch acoustic energy detected (doorbell, smoke detector, or emergency siren).',
                type: 'alarm',
                timestamp: newEvent.timestamp,
              });
              if (hapticAlertsEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
                try { navigator.vibrate([300, 150, 300, 150, 400]); } catch {}
              }
              announce('Alert: High pitch alarm or siren detected in your environment.', 'assertive');
            }
          }
        } else if (midEnergy > 0.28 && approxDb > 35) {
          setAcousticCategory('Human Speech / Conversation');
        } else if (lowEnergy > 0.4 && approxDb > 40) {
          setAcousticCategory('Low Rumble / Mechanical Sound');
        } else {
          setAcousticCategory('Quiet Room (Ambient)');
        }

        // 4. Draw Canvas Frequency Bars
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const width = canvas.width;
            const height = canvas.height;
            ctx.clearRect(0, 0, width, height);

            const barCount = 36;
            const barWidth = (width / barCount) - 3;
            const step = Math.floor(bufferLength / barCount);

            for (let i = 0; i < barCount; i++) {
              const val = dataArray[i * step] || 0;
              const barHeight = Math.max(4, (val / 255) * height);
              const x = i * (barWidth + 3);
              const y = height - barHeight;

              // Color gradient: Emerald -> Amber -> Red for high volume
              if (approxDb > 70) {
                ctx.fillStyle = '#EF4444'; // Red
              } else if (approxDb > 48) {
                ctx.fillStyle = '#F59E0B'; // Amber
              } else {
                ctx.fillStyle = '#10B981'; // Emerald
              }

              ctx.beginPath();
              ctx.roundRect(x, y, barWidth, barHeight, [3, 3, 0, 0]);
              ctx.fill();
            }
          }
        }

        animationFrameRef.current = requestAnimationFrame(render);
      };

      animationFrameRef.current = requestAnimationFrame(render);
    } catch (e) {
      console.error('AudioContext initialization error:', e);
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        try {
          audioContextRef.current.close();
        } catch {}
        audioContextRef.current = null;
      }
    };
  }, [isActive, stream, flashAlertsEnabled, hapticAlertsEnabled, announce]);

  // Auto-dismiss alert after 5 seconds
  useEffect(() => {
    if (activeAlert) {
      const timer = setTimeout(() => {
        setActiveAlert(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [activeAlert]);

  // --------------------------------------------------------------------------
  // Hardware & Speech Handlers
  // --------------------------------------------------------------------------
  const handleStartMic = async () => {
    const s = await start();
    if (s) {
      startSpeechRecognition(captionLanguage);
      announce('Microphone and Live Captions active. Transcribing speech.', 'polite');
    }
  };

  const handleStopMic = () => {
    stopSpeechRecognition();
    stop();
    setActiveAlert(null);
    announce('Microphone stopped and hardware released.', 'polite');
  };

  const handleCopyTranscript = () => {
    const fullText = captions.map((c) => `[${c.timestamp}] ${c.text}`).join('\n');
    if (!fullText) return;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    announce('Transcript copied to clipboard.', 'polite');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClearCaptions = () => {
    setCaptions([]);
    setInterimText('');
    announce('Captions cleared.', 'polite');
  };

  const handleDownloadTranscript = () => {
    const fullText = captions.map((c) => `[${c.timestamp}] (${c.language}) ${c.text}`).join('\n\n');
    if (!fullText) return;
    const blob = new Blob([`SAARTHI Live Captions Transcript\nGenerated: ${new Date().toLocaleString()}\n\n${fullText}`], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `saarthi-captions-${Date.now()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    announce('Transcript downloaded as text file.', 'polite');
  };

  // Font size class mapping
  const fontSizeClasses = {
    normal: 'text-sm md:text-base',
    large: 'text-base md:text-lg',
    xlarge: 'text-lg md:text-xl font-medium',
  };

  return (
    <div className="space-y-6">
      {/* Visual Flash Alert Banner (Accessibility cue for Deaf / Hard of Hearing) */}
      {activeAlert && flashAlertsEnabled && (
        <div
          role="alert"
          aria-live="assertive"
          className={`p-4 md:p-5 rounded-2xl border-4 flex items-center justify-between gap-4 transition-all duration-300 animate-pulse ${
            activeAlert.type === 'alarm'
              ? 'bg-red-950/90 border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.7)] text-red-100'
              : 'bg-amber-950/90 border-amber-500 shadow-[0_0_30px_rgba(245,158,11,0.7)] text-amber-100'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-red-600/30 rounded-xl border border-red-400">
              <AlertTriangle className="w-8 h-8 text-red-400 animate-bounce" aria-hidden="true" />
            </div>
            <div>
              <p className="text-lg md:text-xl font-black uppercase tracking-wide flex items-center gap-2">
                <span>{activeAlert.label}</span>
                <span className="text-xs px-2 py-0.5 rounded bg-black/50 border border-white/20 font-mono">
                  {activeAlert.timestamp}
                </span>
              </p>
              <p className="text-sm text-neutral-200 mt-0.5">{activeAlert.description}</p>
            </div>
          </div>
          <button
            onClick={() => setActiveAlert(null)}
            className="px-4 py-2 bg-black/60 hover:bg-black text-white rounded-xl border border-white/20 font-bold text-xs uppercase tracking-wider transition-colors shrink-0"
            aria-label="Dismiss alert"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Module Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-800 pb-4">
        <div>
          <h1 className="text-3xl font-black text-emerald-400 flex items-center gap-2.5">
            <Radio className="w-8 h-8 text-emerald-400" aria-hidden="true" />
            <span>SPEAK — Hearing Assistance</span>
          </h1>
          <p className="text-neutral-300 mt-1">
            Real-time speech-to-text, live captioning, and critical environmental sound alerts for deaf and hard-of-hearing users.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge
            status={isActive ? 'online' : 'offline'}
            label={isActive ? 'Hardware & STT Active' : 'Microphone Idle'}
          />
        </div>
      </div>

      {/* Permission & Privacy Explainer */}
      <div className="bg-neutral-900 border-2 border-neutral-800 rounded-2xl p-5 flex items-start gap-4">
        <Shield className="w-7 h-7 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-sm text-neutral-300 space-y-1">
          <p className="font-bold text-white text-base">Privacy-Preserving On-Device Audio Analysis</p>
          <p>
            Microphone access is activated only when you click <strong>"Start Hearing Assistance"</strong>. Audio is processed locally in the browser via Web Audio API and Web Speech API. We never record, upload, or save your private conversations to any remote server.
          </p>
        </div>
      </div>

      {/* Hardware / STT Error Message */}
      {(error || sttError) && (
        <ErrorMessage
          title="Hardware or Speech Recognition Notice"
          message={error?.message || sttError || 'An error occurred'}
          onRetry={handleStartMic}
        />
      )}

      {/* Audio Capture & Status Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Live Audio Monitor & Live Captions */}
        <div className="lg:col-span-2 space-y-6">
          {/* Live Audio Monitor & Frequency Visualizer */}
          <Card title="Live Audio Monitor & Acoustic Decibel Meter">
            <div className="p-6 bg-neutral-950 border-2 border-neutral-800 rounded-xl space-y-5">
              {/* Visualizer Canvas & Acoustic State */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-mono text-neutral-400">
                  <span className="flex items-center gap-1.5 font-bold">
                    <Activity className="w-4 h-4 text-emerald-400" />
                    <span className="uppercase text-white">Current Environment:</span>
                    <span className="text-emerald-400 font-bold">{acousticCategory}</span>
                  </span>
                  <span className="text-neutral-300 font-bold">
                    Level: <span className="text-yellow-400 text-sm">{volumeDb} dB</span>
                  </span>
                </div>

                {/* Real-time Frequency Canvas */}
                <div className="w-full h-24 bg-black border-2 border-neutral-800 rounded-xl p-2 relative flex items-center justify-center overflow-hidden">
                  {isActive ? (
                    <canvas
                      ref={canvasRef}
                      width={480}
                      height={80}
                      className="w-full h-full object-fill"
                      aria-label="Real-time acoustic frequency spectrum visualizer"
                    />
                  ) : (
                    <div className="flex items-center gap-2 text-neutral-600 text-xs">
                      <MicOff className="w-4 h-4" />
                      <span>Microphone idle. Click "Start Hearing Assistance" below to begin.</span>
                    </div>
                  )}
                </div>

                {/* Decibel Level Bar */}
                <div className="w-full bg-neutral-900 h-2.5 rounded-full overflow-hidden border border-neutral-800 flex">
                  <div
                    className={`h-full transition-all duration-100 ${
                      volumeDb > 70
                        ? 'bg-red-500'
                        : volumeDb > 45
                        ? 'bg-amber-400'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, volumeDb)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-neutral-500 font-mono">
                  <span>0 dB (Silence)</span>
                  <span>45 dB (Normal Voice)</span>
                  <span>75+ dB (Loud / Alert)</span>
                </div>
              </div>

              {/* Start / Stop Control Button */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-neutral-800/80">
                <div className="text-xs text-neutral-400">
                  {isActive ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                      Active Listening: Transcribing speech & scanning for alarms
                    </span>
                  ) : (
                    <span>Ready to activate real-time hearing assistance.</span>
                  )}
                </div>

                {!isActive ? (
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={handleStartMic}
                    isLoading={isLoading}
                    className="w-full sm:w-auto font-black flex items-center justify-center gap-2 bg-yellow-400 hover:bg-yellow-300 text-black border-2 border-yellow-300 min-h-[48px] px-6"
                  >
                    <Mic className="w-5 h-5" aria-hidden="true" />
                    <span>Start Hearing Assistance</span>
                  </Button>
                ) : (
                  <Button
                    variant="danger"
                    size="lg"
                    onClick={handleStopMic}
                    className="w-full sm:w-auto font-bold flex items-center justify-center gap-2 min-h-[48px] px-6"
                  >
                    <MicOff className="w-5 h-5" aria-hidden="true" />
                    <span>Stop Hearing Assistance</span>
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* Real-time Live Caption Stream */}
          <Card
            title="Live Caption Stream (Speech-to-Text)"
            headerAction={
              <div className="flex items-center gap-2 flex-wrap">
                {/* Font Size Selector */}
                <div className="flex items-center gap-1 bg-black border border-neutral-800 rounded-lg p-0.5 text-xs">
                  <button
                    onClick={() => setFontSize('normal')}
                    className={`px-2 py-0.5 rounded text-xs font-bold ${
                      fontSize === 'normal' ? 'bg-yellow-400 text-black' : 'text-neutral-400 hover:text-white'
                    }`}
                    title="Normal text size"
                  >
                    A
                  </button>
                  <button
                    onClick={() => setFontSize('large')}
                    className={`px-2 py-0.5 rounded text-xs font-bold ${
                      fontSize === 'large' ? 'bg-yellow-400 text-black' : 'text-neutral-400 hover:text-white'
                    }`}
                    title="Large text size"
                  >
                    A+
                  </button>
                  <button
                    onClick={() => setFontSize('xlarge')}
                    className={`px-2 py-0.5 rounded text-xs font-bold ${
                      fontSize === 'xlarge' ? 'bg-yellow-400 text-black' : 'text-neutral-400 hover:text-white'
                    }`}
                    title="Extra Large text size"
                  >
                    A++
                  </button>
                </div>

                {/* Copy Button */}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleCopyTranscript}
                  disabled={captions.length === 0}
                  title="Copy transcript"
                  aria-label="Copy entire transcript to clipboard"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </Button>

                {/* Download Button */}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleDownloadTranscript}
                  disabled={captions.length === 0}
                  title="Download transcript (.txt)"
                  aria-label="Download transcript as text file"
                >
                  <Download className="w-3.5 h-3.5" />
                </Button>

                {/* Clear Button */}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleClearCaptions}
                  disabled={captions.length === 0 && !interimText}
                  title="Clear captions"
                  aria-label="Clear all captions"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-400" />
                </Button>
              </div>
            }
          >
            <div className="space-y-3">
              {/* Prominent STT Language Switcher Pill Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-neutral-950 border-2 border-neutral-800 rounded-xl">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-yellow-400/10 text-yellow-400">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white uppercase tracking-wider block">
                      STT Speech Language:
                    </span>
                    <span className="text-[11px] text-neutral-400">
                      {captionLanguage === 'hi-IN'
                        ? '🇮🇳 हिन्दी में बोलें (Recognizing Hindi speech)'
                        : '🇮🇳 Speak in English'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleLanguageChange('hi-IN')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border-2 ${
                      captionLanguage === 'hi-IN'
                        ? 'bg-yellow-400 text-black border-yellow-300 shadow-[0_0_15px_rgba(250,204,21,0.5)] font-black'
                        : 'bg-neutral-900 border-neutral-700 text-neutral-300 hover:text-white hover:border-yellow-400/50'
                    }`}
                    aria-pressed={captionLanguage === 'hi-IN'}
                  >
                    <span className="text-sm">🇮🇳</span>
                    <span>हिन्दी (Hindi)</span>
                    {captionLanguage === 'hi-IN' && (
                      <span className="w-2 h-2 rounded-full bg-black animate-ping ml-0.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleLanguageChange('en-IN')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border-2 ${
                      captionLanguage === 'en-IN'
                        ? 'bg-yellow-400 text-black border-yellow-300 shadow-[0_0_15px_rgba(250,204,21,0.5)] font-black'
                        : 'bg-neutral-900 border-neutral-700 text-neutral-300 hover:text-white hover:border-yellow-400/50'
                    }`}
                    aria-pressed={captionLanguage === 'en-IN'}
                  >
                    <span className="text-sm">🇮🇳</span>
                    <span>English (India)</span>
                    {captionLanguage === 'en-IN' && (
                      <span className="w-2 h-2 rounded-full bg-black animate-ping ml-0.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleLanguageChange('en-US')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border-2 ${
                      captionLanguage === 'en-US'
                        ? 'bg-yellow-400 text-black border-yellow-300 shadow-[0_0_15px_rgba(250,204,21,0.5)] font-black'
                        : 'bg-neutral-900 border-neutral-700 text-neutral-300 hover:text-white hover:border-yellow-400/50'
                    }`}
                    aria-pressed={captionLanguage === 'en-US'}
                  >
                    <span className="text-sm">🌐</span>
                    <span>English (US)</span>
                  </button>
                </div>
              </div>

              {/* Transcript Display Box */}
              <div
                className="bg-black border-2 border-neutral-800 rounded-xl p-4 md:p-5 h-[340px] overflow-y-auto space-y-3 font-sans relative scroll-smooth focus:outline-none focus:border-yellow-400"
                tabIndex={0}
                aria-label="Live conversation captions viewport"
                role="region"
                aria-live="polite"
              >
                {captions.length === 0 && !interimText ? (
                  <div className="h-full flex flex-col justify-center items-center text-center text-neutral-500 space-y-3">
                    <FileText className="w-10 h-10 text-neutral-700" aria-hidden="true" />
                    <div>
                      <p className="font-bold text-neutral-300 text-base">
                        {isActive
                          ? captionLanguage === 'hi-IN'
                            ? 'माइक सक्रिय है — कृपया हिन्दी में बोलें...'
                            : 'Listening for speech...'
                          : captionLanguage === 'hi-IN'
                          ? 'हिन्दी स्पीच रिकॉग्निशन तैयार है'
                          : 'Captions Engine Ready'}
                      </p>
                      <p className="text-xs text-neutral-500 max-w-sm mt-1">
                        {isActive
                          ? captionLanguage === 'hi-IN'
                            ? 'माइक चालू है। अपने माइक्रोफ़ोन में हिन्दी में स्पष्ट बोलें (उदा. "नमस्ते, आप कैसे हैं?")। आपके शब्द तुरंत स्क्रीन पर दिखेंगे।'
                            : 'Speak naturally into your microphone. Words will appear here in real time with high accuracy.'
                          : 'Press "Start Hearing Assistance" above to initialize continuous speech transcription.'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    {captions.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 bg-neutral-900/90 border border-neutral-800 rounded-xl space-y-1 transition-all"
                      >
                        <div className="flex items-center justify-between text-[11px] text-neutral-400 font-mono">
                          <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Speaker</span>
                            <span className="px-1.5 py-0.5 rounded bg-neutral-800 text-[10px] text-yellow-400 font-normal">
                              {item.language}
                            </span>
                          </span>
                          <span>{item.timestamp}</span>
                        </div>
                        <p className={`text-white font-medium leading-relaxed ${fontSizeClasses[fontSize]}`}>
                          {item.text}
                        </p>
                      </div>
                    ))}

                    {/* Live Interim Speech Bubble */}
                    {interimText && (
                      <div className="p-3 bg-neutral-900/50 border border-yellow-500/40 rounded-xl space-y-1 animate-pulse">
                        <div className="flex items-center justify-between text-[11px] text-yellow-400 font-mono">
                          <span className="flex items-center gap-1.5 font-bold">
                            <span className="w-2 h-2 rounded-full bg-yellow-400 animate-ping" />
                            <span>
                              {captionLanguage === 'hi-IN'
                                ? 'लाइव हिन्दी ट्रांसक्रिप्शन (Hindi STT)...'
                                : 'Transcribing live speech...'}
                            </span>
                          </span>
                        </div>
                        <p className={`text-yellow-200 italic leading-relaxed ${fontSizeClasses[fontSize]}`}>
                          {interimText}
                          <span className="inline-block w-1.5 h-4 ml-1 bg-yellow-400 animate-pulse" />
                        </p>
                      </div>
                    )}
                    <div ref={captionsEndRef} />
                  </>
                )}
              </div>

              {/* Status Footer */}
              <div className="flex items-center justify-between text-xs text-neutral-400 px-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono">
                    Captions count: <strong className="text-white">{captions.length}</strong>
                  </span>
                  <span>•</span>
                  <span className="font-mono">
                    Language:{' '}
                    <strong className="text-yellow-400">
                      {captionLanguage === 'hi-IN' ? '🇮🇳 हिन्दी (Hindi - hi-IN)' : captionLanguage}
                    </strong>
                  </span>
                </div>
                <label className="flex items-center gap-1.5 cursor-pointer text-neutral-400 hover:text-white">
                  <input
                    type="checkbox"
                    checked={autoScroll}
                    onChange={(e) => setAutoScroll(e.target.checked)}
                    className="rounded border-neutral-700 text-yellow-400 focus:ring-yellow-400"
                  />
                  <span>Auto-scroll</span>
                </label>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Status, Settings & Environmental Sound Events Log */}
        <div className="space-y-6">
          {/* Active Features Status */}
          <Card title="Module Status: Active Hearing Engines">
            <div className="space-y-3 text-sm">
              <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl space-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-emerald-400">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Live Speech-to-Text (STT)</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-950 border border-emerald-500 text-emerald-400">
                    {isTranscribing ? 'ACTIVE' : 'READY'}
                  </span>
                </div>
                <p className="text-neutral-400 text-xs">
                  Continuous bilingual speech recognition with native Hindi (हिन्दी) and English support.
                </p>
                <div className="flex items-center gap-2 pt-1 text-[11px]">
                  <span className="px-2 py-0.5 rounded bg-neutral-900 border border-neutral-700 text-yellow-400 font-bold">
                    🇮🇳 हिन्दी (hi-IN)
                  </span>
                  <span className="px-2 py-0.5 rounded bg-neutral-900 border border-neutral-700 text-neutral-300 font-bold">
                    🇮🇳 English (en-IN)
                  </span>
                </div>
              </div>

              <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl space-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-yellow-400">
                    <Activity className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Acoustic Frequency Analyser</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-yellow-950 border border-yellow-500 text-yellow-400">
                    {isActive ? 'ACTIVE' : 'READY'}
                  </span>
                </div>
                <p className="text-neutral-400 text-xs">
                  Web Audio API frequency analysis for real-time decibel & spectral monitoring.
                </p>
              </div>

              <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl space-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-red-400">
                    <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Sound Event Detection</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-red-950 border border-red-500 text-red-400">
                    {isActive ? 'ACTIVE' : 'READY'}
                  </span>
                </div>
                <p className="text-neutral-400 text-xs">
                  Detection of critical environmental sounds: doorbells, fire alarms, sirens, and loud impacts.
                </p>
              </div>
            </div>
          </Card>

          {/* Accessibility Alert Preferences */}
          <Card title="Accessibility Alert Settings">
            <div className="space-y-4 text-sm">
              <label className="flex items-start gap-3 cursor-pointer p-3 bg-neutral-950 border border-neutral-800 rounded-xl hover:border-neutral-700 transition-colors">
                <input
                  type="checkbox"
                  checked={flashAlertsEnabled}
                  onChange={(e) => setFlashAlertsEnabled(e.target.checked)}
                  className="mt-0.5 rounded border-neutral-700 text-yellow-400 focus:ring-yellow-400"
                />
                <div className="space-y-0.5">
                  <p className="font-bold text-white flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-yellow-400" />
                    <span>Visual Flash Banner Alerts</span>
                  </p>
                  <p className="text-xs text-neutral-400">
                    Display high-contrast visual flash warnings on screen when critical sounds or sirens are detected.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer p-3 bg-neutral-950 border border-neutral-800 rounded-xl hover:border-neutral-700 transition-colors">
                <input
                  type="checkbox"
                  checked={hapticAlertsEnabled}
                  onChange={(e) => setHapticAlertsEnabled(e.target.checked)}
                  className="mt-0.5 rounded border-neutral-700 text-yellow-400 focus:ring-yellow-400"
                />
                <div className="space-y-0.5">
                  <p className="font-bold text-white flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-emerald-400" />
                    <span>Device Haptic Vibration</span>
                  </p>
                  <p className="text-xs text-neutral-400">
                    Trigger physical device vibration patterns during emergency alarms for users with severe hearing loss.
                  </p>
                </div>
              </label>
            </div>
          </Card>

          {/* Environmental Sound Events Log */}
          <Card
            title="Detected Sound Events Log"
            headerAction={
              soundEvents.length > 0 ? (
                <button
                  onClick={() => setSoundEvents([])}
                  className="text-xs text-neutral-400 hover:text-white"
                  title="Clear event log"
                >
                  Clear
                </button>
              ) : undefined
            }
          >
            <div className="space-y-2 max-h-[220px] overflow-y-auto">
              {soundEvents.length === 0 ? (
                <p className="text-xs text-neutral-500 text-center py-6">
                  No sudden acoustic alerts or loud events detected yet.
                </p>
              ) : (
                soundEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                      evt.type === 'alarm'
                        ? 'bg-red-950/50 border-red-800 text-red-200'
                        : 'bg-amber-950/50 border-amber-800 text-amber-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <div>
                        <p className="font-bold">{evt.label}</p>
                        <p className="text-[10px] text-neutral-400 font-mono">Intensity: {evt.level} dB</p>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-neutral-400">{evt.timestamp}</span>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
