import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import {
  Camera,
  CameraOff,
  Flashlight,
  Upload,
  Play,
  Pause,
  Square,
  Copy,
  Check,
  RotateCcw,
  Sliders,
  Globe,
  FileText,
  Clock,
  Sparkles,
  Shield,
  Layers,
  AlertTriangle,
  Eye,
  Volume2,
  VolumeX,
  Crosshair,
  Activity,
  Cpu,
  Compass,
  Lock,
  RefreshCw,
  HelpCircle,
  MessageSquare,
  Send,
  Mic,
  MicOff,
} from 'lucide-react';
import { useCamera } from '@/core/camera/useCamera';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useA11yStore } from '@/store/useA11yStore';
import { useDeviceStore } from '@/store/useDeviceStore';
import { OCREngine } from '@/core/ocr/OCREngine';
import { OCRLanguage, OCRResult, OCRProgress } from '@/core/ocr/types';
import { SpeechSynthesizer } from '@/core/speech/SpeechSynthesizer';
import { useDetector } from '@/core/detector/useDetector';
import { DetectedObject } from '@/core/detector/types';
import { BoundingBoxOverlay } from './components/BoundingBoxOverlay';
import { APIClient, SceneDescriptionData, VQAData } from '@/core/api/client';

type SeeMode = 'vqa' | 'scene' | 'detection' | 'ocr';

export const SeeView: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sceneFileInputRef = useRef<HTMLInputElement>(null);

  // Active SEE Mode (Phase 3: Scene Description as primary default, with Detection and OCR)
  const [activeMode, setActiveMode] = useState<SeeMode>('scene');

  // Camera & Device states
  const [torchOn, setTorchOn] = useState(false);
  const {
    stream,
    error: cameraError,
    isLoading: cameraLoading,
    isActive: isCameraActive,
    start,
    stop,
    toggleTorch,
    captureBlob,
  } = useCamera(false);
  const { announce } = useA11yStore();
  const { backendOnline } = useDeviceStore();

  // Speech Synthesizer
  const synth = SpeechSynthesizer.getInstance();
  const [speechState, setSpeechState] = useState<{ speaking: boolean; paused: boolean }>({
    speaking: false,
    paused: false,
  });

  // ----------------------------------------------------
  // Phase 3: Scene Description States
  // ----------------------------------------------------
  const [sceneImageBlob, setSceneImageBlob] = useState<Blob | null>(null);
  const [scenePreviewUrl, setScenePreviewUrl] = useState<string | null>(null);
  const [sceneLanguage, setSceneLanguage] = useState<'en' | 'hi'>('en');
  const [isDescribing, setIsDescribing] = useState<boolean>(false);
  const [sceneResult, setSceneResult] = useState<SceneDescriptionData | null>(null);
  const [sceneError, setSceneError] = useState<string | null>(null);

  // ----------------------------------------------------
  // Phase 4: Visual Question Answering (VQA) States
  // ----------------------------------------------------
  const [vqaImageBlob, setVqaImageBlob] = useState<Blob | null>(null);
  const [vqaPreviewUrl, setVqaPreviewUrl] = useState<string | null>(null);
  const [vqaQuestion, setVqaQuestion] = useState<string>('');
  const [vqaLanguage, setVqaLanguage] = useState<'en' | 'hi' | 'hinglish'>('hinglish');
  const [isAnsweringVQA, setIsAnsweringVQA] = useState<boolean>(false);
  const [vqaResult, setVqaResult] = useState<VQAData | null>(null);
  const [vqaError, setVqaError] = useState<string | null>(null);
  const [isListeningVQA, setIsListeningVQA] = useState<boolean>(false);
  const recognitionRef = useRef<any>(null);
  const vqaFileInputRef = useRef<HTMLInputElement>(null);

  // ----------------------------------------------------
  // Phase 2: Object Detection Hook & Config
  // ----------------------------------------------------
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(0.4);

  const detectorConfig = useMemo(
    () => ({ confidenceThreshold }),
    [confidenceThreshold]
  );

  const {
    isDetecting,
    isModelLoading,
    detectedObjects,
    lastMetrics,
    detectorError,
    speechMuted,
    startDetection,
    stopDetection,
    toggleSpeechMute,
  } = useDetector(videoRef, isCameraActive, detectorConfig);

  // ----------------------------------------------------
  // Phase 1: OCR Workflow States
  // ----------------------------------------------------
  const [capturedImageBlob, setCapturedImageBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [ocrLanguage, setOcrLanguage] = useState<OCRLanguage>('eng');
  const [enablePreprocessing, setEnablePreprocessing] = useState<boolean>(true);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<OCRProgress>({ status: '', progress: 0 });
  const [ocrResult, setOcrResult] = useState<OCRResult | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  // Connect video stream to video element and release cleanly when stopped
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream || null;
    }
  }, [stream]);

  // Clean up object URLs on unmount or reset
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (scenePreviewUrl) URL.revokeObjectURL(scenePreviewUrl);
      if (vqaPreviewUrl) URL.revokeObjectURL(vqaPreviewUrl);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
        recognitionRef.current = null;
      }
      OCREngine.getInstance().terminate();
      synth.stop();
    };
  }, [previewUrl, scenePreviewUrl, vqaPreviewUrl, synth]);

  // Sync speech state
  useEffect(() => {
    const interval = setInterval(() => {
      const state = synth.getSpeakingState();
      setSpeechState(state);
    }, 250);
    return () => clearInterval(interval);
  }, [synth]);

  // Mode change handler
  const handleModeChange = (mode: SeeMode) => {
    setActiveMode(mode);
    synth.stop();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
      setIsListeningVQA(false);
    }
    if (mode === 'vqa') {
      stopDetection();
      announce('Switched to Visual Question Answering mode. Capture an image or upload, then enter a question.', 'polite');
    } else if (mode === 'scene') {
      stopDetection();
      announce('Switched to Scene Description mode.', 'polite');
    } else if (mode === 'detection') {
      announce('Switched to Real-time Object Detection mode.', 'polite');
    } else if (mode === 'ocr') {
      stopDetection();
      announce('Switched to OCR and Document Reading mode.', 'polite');
    }
  };

  // Camera Handlers
  const handleStartCamera = async () => {
    const s = await start();
    if (s) {
      announce('Camera started. Viewfinder active.', 'polite');
    }
  };

  const handleStopCamera = () => {
    stopDetection();
    stop();
    setTorchOn(false);
    announce('Camera stopped and hardware released.', 'polite');
  };

  const handleToggleTorch = async () => {
    const targetState = !torchOn;
    const result = await toggleTorch(targetState);
    if (result) {
      setTorchOn(targetState);
      announce(targetState ? 'Flashlight turned on.' : 'Flashlight turned off.', 'polite');
    }
  };

  // ----------------------------------------------------
  // Phase 3: Scene Description Handlers
  // ----------------------------------------------------
  const handleDescribeScene = async (blobToDescribe?: Blob) => {
    const targetBlob = blobToDescribe || sceneImageBlob;
    if (!targetBlob) {
      setSceneError('Please capture a camera frame or upload an image first.');
      return;
    }

    try {
      setIsDescribing(true);
      setSceneError(null);
      announce('Analyzing scene with Vision-Language model...', 'polite');

      const response = await APIClient.describeScene(targetBlob, sceneLanguage);
      if (response.success && response.data) {
        setSceneResult(response.data);
        announce(`Scene description: ${response.data.description}`, 'polite');
        // Automatically read aloud the generated scene description
        synth.speak(
          response.data.description,
          'normal',
          response.data.language === 'hi' ? 'hi-IN' : 'en-US'
        );
      } else {
        const errorMsg = response.error?.message || 'Failed to describe scene';
        setSceneError(errorMsg);
        announce(`Scene description error: ${errorMsg}`, 'assertive');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Network error during scene analysis';
      setSceneError(msg);
      announce(`Error: ${msg}`, 'assertive');
    } finally {
      setIsDescribing(false);
    }
  };

  const handleCaptureForScene = async () => {
    if (!videoRef.current) return;
    try {
      setSceneError(null);
      const blob = await captureBlob(videoRef.current);
      if (!blob) {
        throw new Error('Failed to capture frame from video viewfinder.');
      }
      if (scenePreviewUrl) URL.revokeObjectURL(scenePreviewUrl);
      const url = URL.createObjectURL(blob);
      setSceneImageBlob(blob);
      setScenePreviewUrl(url);
      setSceneResult(null);
      announce('Viewfinder frame captured. Requesting scene description...', 'polite');
      await handleDescribeScene(blob);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to capture frame';
      setSceneError(msg);
      announce(`Capture error: ${msg}`, 'assertive');
    }
  };

  const handleFileUploadForScene = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setSceneError('Please upload a valid image file (PNG, JPEG, WebP).');
      announce('Error: Selected file is not an image.', 'assertive');
      return;
    }

    setSceneError(null);
    if (scenePreviewUrl) URL.revokeObjectURL(scenePreviewUrl);
    const url = URL.createObjectURL(file);
    setSceneImageBlob(file);
    setScenePreviewUrl(url);
    setSceneResult(null);
    announce(`Image "${file.name}" loaded. Requesting scene description...`, 'polite');
    await handleDescribeScene(file);
  };

  const handleResetScene = () => {
    if (scenePreviewUrl) URL.revokeObjectURL(scenePreviewUrl);
    setSceneImageBlob(null);
    setScenePreviewUrl(null);
    setSceneResult(null);
    setSceneError(null);
    synth.stop();
    announce('Scene workspace reset.', 'polite');
  };

  const handleReadSceneAloud = () => {
    if (!sceneResult?.description) return;
    if (speechState.paused) {
      synth.resume();
      announce('Resumed scene description reading.', 'polite');
    } else {
      synth.speak(
        sceneResult.description,
        'normal',
        sceneResult.language === 'hi' ? 'hi-IN' : 'en-US'
      );
      announce('Reading scene description aloud.', 'polite');
    }
  };

  // ----------------------------------------------------
  // Phase 4: VQA Handlers
  // ----------------------------------------------------
  const handleAnswerQuestion = async (imageToAsk?: Blob) => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
      setIsListeningVQA(false);
    }

    const targetBlob = imageToAsk || vqaImageBlob;
    if (!targetBlob) {
      setVqaError('Please capture or upload an image first.');
      announce('Error: Please capture or upload an image first.', 'assertive');
      return;
    }

    if (!vqaQuestion.trim()) {
      setVqaError('Please enter a question to ask about the image.');
      announce('Error: Please enter a question to ask.', 'assertive');
      return;
    }

    try {
      setIsAnsweringVQA(true);
      setVqaError(null);
      announce('Analyzing image and answering your question...', 'polite');

      const response = await APIClient.answerQuestion(targetBlob, vqaQuestion.trim(), vqaLanguage);
      if (response.success && response.data) {
        setVqaResult(response.data);
        announce(`Answer: ${response.data.answer}`, 'polite');
        const isHindiScriptOrHinglish =
          response.data.language === 'hi' ||
          vqaLanguage === 'hinglish' ||
          /[\u0900-\u097F]/.test(response.data.answer);
        synth.speak(
          response.data.answer,
          'normal',
          isHindiScriptOrHinglish ? 'hi-IN' : 'en-US'
        );
      } else {
        const errorMsg = response.error?.message || 'Failed to answer question';
        setVqaError(errorMsg);
        announce(`VQA error: ${errorMsg}`, 'assertive');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Network error during VQA';
      setVqaError(msg);
      announce(`Error: ${msg}`, 'assertive');
    } finally {
      setIsAnsweringVQA(false);
    }
  };

  const handleCaptureForVQA = async () => {
    if (!videoRef.current) return;
    try {
      setVqaError(null);
      const blob = await captureBlob(videoRef.current);
      if (!blob) throw new Error('Failed to capture frame from viewfinder.');
      if (vqaPreviewUrl) URL.revokeObjectURL(vqaPreviewUrl);
      const url = URL.createObjectURL(blob);
      setVqaImageBlob(blob);
      setVqaPreviewUrl(url);
      setVqaResult(null);
      announce('Image frame captured. Ready for your question.', 'polite');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to capture frame';
      setVqaError(msg);
      announce(`Capture error: ${msg}`, 'assertive');
    }
  };

  const handleFileUploadForVQA = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setVqaError('Please upload a valid image file (PNG, JPEG, WebP).');
      announce('Error: Selected file is not an image.', 'assertive');
      return;
    }

    setVqaError(null);
    if (vqaPreviewUrl) URL.revokeObjectURL(vqaPreviewUrl);
    const url = URL.createObjectURL(file);
    setVqaImageBlob(file);
    setVqaPreviewUrl(url);
    setVqaResult(null);
    announce(`Image "${file.name}" loaded for Visual Question Answering.`, 'polite');
  };

  const handleResetVQA = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
      setIsListeningVQA(false);
    }
    if (vqaPreviewUrl) URL.revokeObjectURL(vqaPreviewUrl);
    setVqaImageBlob(null);
    setVqaPreviewUrl(null);
    setVqaQuestion('');
    setVqaResult(null);
    setVqaError(null);
    synth.stop();
    announce('VQA workspace reset.', 'polite');
  };

  const handleToggleVoiceInput = useCallback(() => {
    if (isListeningVQA) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      setIsListeningVQA(false);
      announce('Voice input stopped.', 'polite');
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      const err = 'Voice recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.';
      setVqaError(err);
      announce('Speech recognition is not supported in this browser.', 'assertive');
      return;
    }

    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }

      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.lang = vqaLanguage === 'hi' ? 'hi-IN' : 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListeningVQA(true);
        setVqaError(null);
        announce('Listening. Please ask your question.', 'polite');
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setVqaQuestion(transcript);
          announce('Your question has been recognized.', 'polite');
        }
      };

      recognition.onerror = (event: any) => {
        setIsListeningVQA(false);
        const errType = event.error;
        if (errType === 'no-speech') {
          announce('Sorry, I could not recognize your voice. Please try again.', 'polite');
        } else if (errType === 'not-allowed' || errType === 'permission-denied') {
          setVqaError('Microphone permission was denied. Please allow microphone access in your browser settings.');
          announce('Microphone permission was denied. Please allow microphone access in your browser settings.', 'assertive');
        } else {
          announce('Sorry, I could not recognize your voice. Please try again.', 'polite');
        }
      };

      recognition.onend = () => {
        setIsListeningVQA(false);
      };

      recognition.start();
    } catch {
      setIsListeningVQA(false);
      announce('Sorry, I could not recognize your voice. Please try again.', 'polite');
    }
  }, [isListeningVQA, vqaLanguage, announce]);

  const handleReadVQAAloud = () => {
    if (!vqaResult?.answer) return;
    if (speechState.paused) {
      synth.resume();
      announce('Resumed answer playback.', 'polite');
    } else {
      synth.speak(
        vqaResult.answer,
        'normal',
        vqaResult.language === 'hi' ? 'hi-IN' : 'en-US'
      );
      announce('Reading answer aloud.', 'polite');
    }
  };
  const handleToggleDetection = () => {
    if (isDetecting) {
      stopDetection();
      announce('Object detection paused.', 'polite');
    } else {
      if (!isCameraActive) {
        handleStartCamera().then(() => {
          startDetection();
        });
      } else {
        startDetection();
      }
      announce('Real-time object detection active. Announcing objects in field of view.', 'polite');
    }
  };

  // ----------------------------------------------------
  // Phase 1: OCR Handlers
  // ----------------------------------------------------
  const handleCaptureForOCR = async () => {
    if (!videoRef.current) return;
    try {
      setOcrError(null);
      const blob = await captureBlob(videoRef.current);
      if (!blob) {
        throw new Error('Failed to capture frame from video feed.');
      }
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      const url = URL.createObjectURL(blob);
      setCapturedImageBlob(blob);
      setPreviewUrl(url);
      setOcrResult(null);
      announce('Document image captured. Ready to extract text.', 'polite');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to capture image';
      setOcrError(msg);
      announce(`Capture error: ${msg}`, 'assertive');
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setOcrError('Please upload a valid image file (PNG, JPEG, WebP, or BMP).');
      announce('Error: Selected file is not an image.', 'assertive');
      return;
    }

    setOcrError(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    const url = URL.createObjectURL(file);
    setCapturedImageBlob(file);
    setPreviewUrl(url);
    setOcrResult(null);
    announce(`Image "${file.name}" loaded for document recognition.`, 'polite');
  };

  const handleRunOCR = async () => {
    if (!capturedImageBlob) {
      setOcrError('Please capture or upload an image first.');
      return;
    }

    try {
      setIsProcessing(true);
      setOcrError(null);
      setProgress({ status: 'Initializing OCR engine...', progress: 0.05 });
      announce('Starting OCR text extraction...', 'polite');

      const engine = OCREngine.getInstance();
      const result = await engine.recognize(
        capturedImageBlob,
        ocrLanguage,
        enablePreprocessing,
        undefined,
        (p: OCRProgress) => setProgress(p)
      );

      setOcrResult(result);
      announce(
        `OCR complete. Extracted ${result.text.length} characters in ${result.processingTimeMs} milliseconds with ${result.confidence}% confidence.`,
        'polite'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'OCR processing failed.';
      setOcrError(msg);
      announce(`OCR Error: ${msg}`, 'assertive');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleResetOCR = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setCapturedImageBlob(null);
    setPreviewUrl(null);
    setOcrResult(null);
    setOcrError(null);
    synth.stop();
    announce('OCR workspace reset.', 'polite');
  };

  const handleReadAloud = () => {
    if (!ocrResult || !ocrResult.text.trim()) return;

    if (speechState.paused) {
      synth.resume();
      announce('Resumed document reading.', 'polite');
    } else {
      synth.speak(
        ocrResult.text,
        'normal',
        ocrLanguage === 'hin' ? 'hi-IN' : 'en-US'
      );
      announce('Reading document aloud.', 'polite');
    }
  };

  const handlePauseSpeech = () => {
    synth.pause();
    announce('Paused speech.', 'polite');
  };

  const handleStopSpeech = () => {
    synth.stop();
    announce('Stopped speech playback.', 'polite');
  };

  const handleCopyText = async () => {
    if (!ocrResult?.text) return;
    try {
      await navigator.clipboard.writeText(ocrResult.text);
      setCopied(true);
      announce('Extracted text copied to clipboard.', 'polite');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      announce('Failed to copy text to clipboard.', 'assertive');
    }
  };

  // Detection telemetry metrics
  const inferenceMs = lastMetrics?.inferenceTimeMs ?? 0;
  const fps = inferenceMs > 0 ? Math.round(1000 / inferenceMs) : 0;

  return (
    <div className="space-y-6">
      {/* Module Title & Accessible 3-Way Mode Switcher Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-neutral-800 pb-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-black tracking-tight text-white flex items-center gap-2">
              <Eye className="w-8 h-8 text-yellow-400" aria-hidden="true" />
              <span>SEE Module</span>
            </h1>
            {backendOnline === true ? (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black tracking-wider bg-emerald-400/20 text-emerald-300 border border-emerald-400/40 uppercase">
                Backend Connected
              </span>
            ) : backendOnline === false ? (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black tracking-wider bg-red-400/20 text-red-300 border border-red-400/40 uppercase">
                Backend Offline
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black tracking-wider bg-neutral-400/20 text-neutral-300 border border-neutral-400/40 uppercase">
                Checking Backend...
              </span>
            )}
          </div>
          <p className="text-neutral-400 text-sm mt-1">
            Visual Question Answering (VQA), Scene Description, Real-time Object Detection, and OCR Document Reading.
          </p>
        </div>

        {/* 4-Mode Feature Selector Tabs */}
        <div
          role="tablist"
          aria-label="SEE feature modes"
          className="inline-flex p-1 bg-neutral-900 border-2 border-neutral-700 rounded-xl flex-wrap sm:flex-nowrap"
        >
          <button
            role="tab"
            aria-selected={activeMode === 'vqa'}
            onClick={() => handleModeChange('vqa')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-bold text-sm transition-all ${
              activeMode === 'vqa'
                ? 'bg-yellow-400 text-black shadow-md'
                : 'text-neutral-300 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
            <span>Visual QA</span>
          </button>
          <button
            role="tab"
            aria-selected={activeMode === 'scene'}
            onClick={() => handleModeChange('scene')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-bold text-sm transition-all ${
              activeMode === 'scene'
                ? 'bg-yellow-400 text-black shadow-md'
                : 'text-neutral-300 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <Compass className="w-4 h-4" aria-hidden="true" />
            <span>Scene Description</span>
          </button>
          <button
            role="tab"
            aria-selected={activeMode === 'detection'}
            onClick={() => handleModeChange('detection')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-bold text-sm transition-all ${
              activeMode === 'detection'
                ? 'bg-yellow-400 text-black shadow-md'
                : 'text-neutral-300 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <Crosshair className="w-4 h-4" aria-hidden="true" />
            <span>Object Detection</span>
          </button>
          <button
            role="tab"
            aria-selected={activeMode === 'ocr'}
            onClick={() => handleModeChange('ocr')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-bold text-sm transition-all ${
              activeMode === 'ocr'
                ? 'bg-yellow-400 text-black shadow-md'
                : 'text-neutral-300 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>OCR & Reading</span>
          </button>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Live Camera & Viewfinder (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          <Card
            title={
              activeMode === 'vqa'
                ? 'Camera Viewfinder & VQA Capture'
                : activeMode === 'scene'
                ? 'Camera Viewfinder & Scene Capture'
                : activeMode === 'detection'
                ? 'Live Camera & Detection Feed'
                : 'Camera Feed & Capture'
            }
            headerAction={
              <div className="flex items-center gap-2">
                {isCameraActive && (
                  <StatusBadge status="online" label="Camera Live" />
                )}
                {activeMode === 'detection' && isDetecting && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse">
                    <Activity className="w-3.5 h-3.5" />
                    <span>DETECTING</span>
                  </span>
                )}
              </div>
            }
          >
            <div className="space-y-4">
              {/* Camera Video Container with Bounding Box Overlay */}
              <div className="relative aspect-video w-full bg-black rounded-xl overflow-hidden border-2 border-neutral-700 flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${!isCameraActive ? 'hidden' : 'block'}`}
                  aria-label="Camera viewfinder live video feed"
                />

                {/* Object Detection Bounding Box Canvas Overlay (Detection Mode Only) */}
                {activeMode === 'detection' && isCameraActive && (
                  <BoundingBoxOverlay
                    objects={detectedObjects}
                    videoRef={videoRef}
                  />
                )}

                {/* Viewfinder Idle State */}
                {!isCameraActive && (
                  <div className="text-center p-6 space-y-3">
                    <CameraOff className="w-16 h-16 text-neutral-600 mx-auto" aria-hidden="true" />
                    <p className="text-lg font-bold text-neutral-300">Camera is Inactive</p>
                    <p className="text-sm text-neutral-500 max-w-sm">
                      Start the camera to capture scenes, detect obstacles, or scan documents.
                    </p>
                    <Button
                      variant="primary"
                      onClick={handleStartCamera}
                      disabled={cameraLoading}
                      className="mt-2"
                    >
                      <Camera className="w-5 h-5 mr-2" aria-hidden="true" />
                      {cameraLoading ? 'Starting Camera...' : 'Start Camera'}
                    </Button>
                  </div>
                )}
              </div>

              {/* Hardware & Mode Control Bar */}
              <div className="flex flex-wrap items-center gap-3 p-3 bg-neutral-900 border-2 border-neutral-800 rounded-xl">
                {isCameraActive ? (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={handleStopCamera}
                    aria-label="Stop camera and turn off hardware"
                  >
                    <CameraOff className="w-4 h-4 mr-2" aria-hidden="true" />
                    Stop Camera
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleStartCamera}
                    disabled={cameraLoading}
                    aria-label="Start camera feed"
                  >
                    <Camera className="w-4 h-4 mr-2" aria-hidden="true" />
                    Start Camera
                  </Button>
                )}

                {isCameraActive && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleToggleTorch}
                    aria-label={torchOn ? 'Turn off flashlight' : 'Turn on flashlight'}
                  >
                    <Flashlight className={`w-4 h-4 mr-2 ${torchOn ? 'text-yellow-400' : 'text-neutral-400'}`} />
                    {torchOn ? 'Torch On' : 'Torch Off'}
                  </Button>
                )}

                {/* Action Buttons based on Active Mode */}
                {activeMode === 'vqa' ? (
                  <div className="flex items-center gap-2 ml-auto">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleCaptureForVQA}
                      disabled={!isCameraActive || isAnsweringVQA}
                      className="font-bold shadow-md"
                      aria-label="Capture frame to ask question"
                    >
                      <Camera className="w-4 h-4 mr-2" aria-hidden="true" />
                      Capture Frame
                    </Button>
                  </div>
                ) : activeMode === 'scene' ? (
                  <div className="flex items-center gap-2 ml-auto">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleCaptureForScene}
                      disabled={!isCameraActive || isDescribing}
                      className="font-bold shadow-md"
                      aria-label="Capture and describe scene"
                    >
                      {isDescribing ? (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2 animate-spin text-black" />
                          Analyzing Scene...
                        </>
                      ) : (
                        <>
                          <Compass className="w-4 h-4 mr-2 text-black" aria-hidden="true" />
                          Describe Scene
                        </>
                      )}
                    </Button>
                  </div>
                ) : activeMode === 'detection' ? (
                  <div className="flex items-center gap-2 ml-auto">
                    <Button
                      variant={isDetecting ? 'secondary' : 'primary'}
                      size="sm"
                      onClick={handleToggleDetection}
                      disabled={isModelLoading}
                      className="font-bold"
                      aria-label={isDetecting ? 'Pause object detection' : 'Start real-time object detection'}
                    >
                      {isDetecting ? (
                        <>
                          <Pause className="w-4 h-4 mr-2 text-yellow-400" aria-hidden="true" />
                          Pause Detection
                        </>
                      ) : (
                        <>
                          <Crosshair className="w-4 h-4 mr-2 text-black" aria-hidden="true" />
                          {isModelLoading ? 'Loading Model...' : 'Start Detection'}
                        </>
                      )}
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={toggleSpeechMute}
                      aria-label={!speechMuted ? 'Mute spoken announcements' : 'Unmute spoken announcements'}
                      title={!speechMuted ? 'Mute Voice Alerts' : 'Unmute Voice Alerts'}
                    >
                      {!speechMuted ? (
                        <Volume2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <VolumeX className="w-4 h-4 text-neutral-500" />
                      )}
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 ml-auto">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleCaptureForOCR}
                      disabled={!isCameraActive || isProcessing}
                      aria-label="Capture still frame for OCR reading"
                    >
                      <Camera className="w-4 h-4 mr-2" aria-hidden="true" />
                      Capture Document
                    </Button>
                  </div>
                )}
              </div>

              {cameraError && <ErrorMessage message={`Camera error: ${cameraError.message}`} />}
              {detectorError && <ErrorMessage message={`Detector error: ${detectorError}`} />}
              {sceneError && <ErrorMessage message={`Scene description error: ${sceneError}`} />}
              {vqaError && <ErrorMessage message={`VQA error: ${vqaError}`} />}
            </div>
          </Card>

          {/* MODE SPECIFIC BOTTOM SECTION: VQA, Scene, Detection, or OCR */}
          {activeMode === 'vqa' ? (
            <Card
              title="Visual Question Answering & Image Input"
              headerAction={<HelpCircle className="w-5 h-5 text-neutral-400" />}
            >
              <div className="space-y-4">
                {/* Language Selector for VQA */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-neutral-300 flex items-center gap-2">
                    <Globe className="w-4 h-4 text-yellow-400" />
                    Language / भाषा
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setVqaLanguage('en')}
                      className={`p-2.5 rounded-xl border-2 text-sm font-bold transition-all ${
                        vqaLanguage === 'en'
                          ? 'bg-yellow-400 text-black border-yellow-400'
                          : 'bg-neutral-900 text-neutral-300 border-neutral-700 hover:border-neutral-500'
                      }`}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => setVqaLanguage('hinglish')}
                      className={`p-2.5 rounded-xl border-2 text-sm font-bold transition-all ${
                        vqaLanguage === 'hinglish'
                          ? 'bg-yellow-400 text-black border-yellow-400'
                          : 'bg-neutral-900 text-neutral-300 border-neutral-700 hover:border-neutral-500'
                      }`}
                    >
                      Hinglish
                    </button>
                    <button
                      type="button"
                      onClick={() => setVqaLanguage('hi')}
                      className={`p-2.5 rounded-xl border-2 text-sm font-bold transition-all ${
                        vqaLanguage === 'hi'
                          ? 'bg-yellow-400 text-black border-yellow-400'
                          : 'bg-neutral-900 text-neutral-300 border-neutral-700 hover:border-neutral-500'
                      }`}
                    >
                      Hindi (हिंदी)
                    </button>
                  </div>
                </div>

                {/* Upload Image for VQA */}
                <div className="pt-2 border-t border-neutral-800 flex items-center gap-3">
                  <input
                    ref={vqaFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUploadForVQA}
                    className="hidden"
                    id="vqa-file-upload"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => vqaFileInputRef.current?.click()}
                    disabled={isAnsweringVQA}
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Image
                  </Button>
                  <span className="text-xs text-neutral-500">Supports PNG, JPEG, WebP</span>
                </div>

                {/* Privacy & In-Memory Disclosure */}
                <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl flex items-start gap-2.5 text-xs text-neutral-400">
                  <Lock className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <p>
                    <strong>Privacy Notice:</strong> Images analyzed for VQA are processed strictly in RAM and are <strong>never written to disk</strong>.
                  </p>
                </div>
              </div>
            </Card>
          ) : activeMode === 'scene' ? (
            <Card
              title="Scene Configuration & Privacy"
              headerAction={<Compass className="w-5 h-5 text-neutral-400" />}
            >
              <div className="space-y-4">
                {/* Language Selector for Scene Description */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-neutral-300 flex items-center gap-2">
                    <Globe className="w-4 h-4 text-yellow-400" />
                    Description Language
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSceneLanguage('en')}
                      className={`p-2.5 rounded-xl border-2 text-sm font-bold transition-all ${
                        sceneLanguage === 'en'
                          ? 'bg-yellow-400 text-black border-yellow-400'
                          : 'bg-neutral-900 text-neutral-300 border-neutral-700 hover:border-neutral-500'
                      }`}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => setSceneLanguage('hi')}
                      className={`p-2.5 rounded-xl border-2 text-sm font-bold transition-all ${
                        sceneLanguage === 'hi'
                          ? 'bg-yellow-400 text-black border-yellow-400'
                          : 'bg-neutral-900 text-neutral-300 border-neutral-700 hover:border-neutral-500'
                      }`}
                    >
                      Hindi (हिंदी)
                    </button>
                  </div>
                </div>

                {/* File Upload Option for Scene */}
                <div className="pt-2 border-t border-neutral-800 flex items-center gap-3">
                  <input
                    ref={sceneFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUploadForScene}
                    className="hidden"
                    id="scene-file-upload"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => sceneFileInputRef.current?.click()}
                    disabled={isDescribing}
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Image File
                  </Button>
                  <span className="text-xs text-neutral-500">Supports PNG, JPEG, WebP</span>
                </div>

                {/* Privacy & In-Memory Disclosure */}
                <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl flex items-start gap-2.5 text-xs text-neutral-400">
                  <Lock className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <p>
                    <strong>Privacy Notice:</strong> Images captured for scene description are transmitted in-memory
                    to the local SAARTHI backend service and are <strong>never stored on disk or logged</strong>.
                  </p>
                </div>

                {/* Assistive Safety Disclosure Notice */}
                <div className="p-4 bg-amber-950/40 border-2 border-amber-600/60 rounded-xl space-y-1.5">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                    <Shield className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                    <span>Assistive Vision Safety Notice</span>
                  </div>
                  <p className="text-xs text-amber-200/90 leading-relaxed">
                    AI scene descriptions provide high-level context to enhance situational awareness. They do
                    <strong> not guarantee complete accuracy or detect all hazards</strong>, and single-camera images
                    cannot measure physical distance. Always use a physical mobility aid (white cane or guide dog).
                  </p>
                </div>
              </div>
            </Card>
          ) : activeMode === 'detection' ? (
            <Card
              title="Detection Parameters & Safety"
              headerAction={<Cpu className="w-5 h-5 text-neutral-400" />}
            >
              <div className="space-y-4">
                {/* Confidence Threshold Slider */}
                <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <label htmlFor="conf-slider" className="font-bold text-neutral-200">
                      Confidence Filter: {Math.round(confidenceThreshold * 100)}%
                    </label>
                    <span className="text-xs text-neutral-400">Min 25% - Max 75%</span>
                  </div>
                  <input
                    id="conf-slider"
                    type="range"
                    min="0.25"
                    max="0.75"
                    step="0.05"
                    value={confidenceThreshold}
                    onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
                    className="w-full accent-yellow-400 h-2 bg-neutral-800 rounded-lg cursor-pointer"
                    aria-label="Confidence threshold slider"
                  />
                  <p className="text-xs text-neutral-400">
                    Higher values reduce false alarms; lower values detect distant or faint objects sooner.
                  </p>
                </div>

                {/* Assistive Safety Disclosure Notice */}
                <div className="p-4 bg-amber-950/40 border-2 border-amber-600/60 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                    <Shield className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                    <span>Important Assistive Vision Notice</span>
                  </div>
                  <p className="text-xs text-amber-200/90 leading-relaxed">
                    SAARTHI object detection provides visual guidance and spatial spoken alerts to enhance your
                    situational awareness. It does <strong>NOT replace a white cane, guide dog, or personal mobility aid</strong>.
                    Single-camera distance and proximity approximations can fluctuate due to lighting, angle, and occlusion. Always verify your path directly.
                  </p>
                </div>
              </div>
            </Card>
          ) : (
            /* OCR Settings & Image Preprocessing Card */
            <Card title="OCR Configuration" headerAction={<Sliders className="w-5 h-5 text-neutral-400" />}>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Language Selector */}
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-neutral-300 flex items-center gap-2">
                      <Globe className="w-4 h-4 text-yellow-400" />
                      Document Language
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setOcrLanguage('eng')}
                        className={`p-2.5 rounded-xl border-2 text-sm font-bold transition-all ${
                          ocrLanguage === 'eng'
                            ? 'bg-yellow-400 text-black border-yellow-400'
                            : 'bg-neutral-900 text-neutral-300 border-neutral-700 hover:border-neutral-500'
                        }`}
                      >
                        English
                      </button>
                      <button
                        type="button"
                        onClick={() => setOcrLanguage('hin')}
                        className={`p-2.5 rounded-xl border-2 text-sm font-bold transition-all ${
                          ocrLanguage === 'hin'
                            ? 'bg-yellow-400 text-black border-yellow-400'
                            : 'bg-neutral-900 text-neutral-300 border-neutral-700 hover:border-neutral-500'
                        }`}
                      >
                        Hindi (हिंदी)
                      </button>
                    </div>
                  </div>

                  {/* Preprocessing Toggle */}
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-neutral-300 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-yellow-400" />
                      Image Preprocessing
                    </label>
                    <button
                      type="button"
                      onClick={() => setEnablePreprocessing(!enablePreprocessing)}
                      className={`w-full p-2.5 rounded-xl border-2 text-sm font-bold transition-all flex items-center justify-between ${
                        enablePreprocessing
                          ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500'
                          : 'bg-neutral-900 text-neutral-400 border-neutral-700'
                      }`}
                    >
                      <span>Adaptive Thresholding</span>
                      <span className="text-xs uppercase px-2 py-0.5 rounded bg-black/40">
                        {enablePreprocessing ? 'Enabled' : 'Disabled'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* File Upload Option */}
                <div className="pt-2 border-t border-neutral-800 flex items-center gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="ocr-file-upload"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isProcessing}
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Image File
                  </Button>
                  <span className="text-xs text-neutral-500">Supports PNG, JPEG, WebP</span>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Right Column: Output Card (VQA, Scene, Detection, or OCR) (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          {activeMode === 'vqa' ? (
            /* Visual Question Answering Output Card */
            <Card
              title="Visual Question Answering"
              headerAction={
                vqaResult && (
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider border ${
                        vqaResult.is_neural
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-500'
                          : 'bg-amber-950 text-amber-300 border-amber-500'
                      }`}
                    >
                      {vqaResult.is_neural ? 'Neural VQA' : 'Fallback'}
                    </span>
                    <StatusBadge status="online" label="ACTIVE" />
                  </div>
                )
              }
            >
              <div className="space-y-4">
                {/* Captured / Uploaded Image Preview Thumbnail for VQA */}
                {vqaPreviewUrl && (
                  <div className="relative rounded-xl overflow-hidden border-2 border-neutral-800 bg-black max-h-[180px] flex items-center justify-center">
                    <img
                      src={vqaPreviewUrl}
                      alt="Captured VQA image preview"
                      className="max-h-[180px] w-auto object-contain"
                    />
                    <div className="absolute top-2 right-2 flex gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleResetVQA}
                        disabled={isAnsweringVQA}
                        aria-label="Discard image and reset"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Question Input Form */}
                <div className="space-y-2">
                  <label htmlFor="vqa-question-input" className="text-xs font-bold text-neutral-300 uppercase tracking-wider block">
                    Ask a Question about this Image:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="vqa-question-input"
                      type="text"
                      value={vqaQuestion}
                      onChange={(e) => setVqaQuestion(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !isAnsweringVQA) {
                          handleAnswerQuestion();
                        }
                      }}
                      placeholder={
                        vqaLanguage === 'hi'
                          ? 'उदा. तस्वीर में क्या दिखाई दे रहा है?'
                          : vqaLanguage === 'hinglish'
                          ? 'उदा. ye ladka konse colour ke kapde pehna h?'
                          : 'e.g. What is the person wearing?'
                      }
                      disabled={isAnsweringVQA}
                      className="flex-1 bg-black border-2 border-neutral-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-yellow-400 min-h-[44px]"
                    />

                    {/* Accessible Voice Input Microphone Button */}
                    <button
                      type="button"
                      onClick={handleToggleVoiceInput}
                      disabled={isAnsweringVQA}
                      aria-label={isListeningVQA ? 'Stop listening' : 'Ask a question by voice'}
                      title={isListeningVQA ? 'Listening... click to stop' : 'Ask by voice'}
                      className={`min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-xl border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-yellow-400 disabled:opacity-50 disabled:cursor-not-allowed ${
                        isListeningVQA
                          ? 'bg-red-950/80 border-red-500 text-red-400 animate-pulse shadow-[0_0_12px_rgba(239,68,68,0.4)]'
                          : 'bg-neutral-900 border-neutral-700 text-white hover:border-yellow-400 hover:bg-neutral-800'
                      }`}
                    >
                      {isListeningVQA ? (
                        <MicOff className="w-5 h-5 text-red-400" />
                      ) : (
                        <Mic className="w-5 h-5 text-white" />
                      )}
                    </button>

                    <Button
                      variant="primary"
                      onClick={() => handleAnswerQuestion()}
                      disabled={isAnsweringVQA || !vqaQuestion.trim() || !vqaImageBlob}
                      aria-label="Submit question to VQA model"
                      className="font-bold flex items-center gap-1.5 min-h-[44px] px-4"
                    >
                      {isAnsweringVQA ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span>Ask</span>
                    </Button>
                  </div>

                  {/* Visual Listening Indicator */}
                  {isListeningVQA && (
                    <div
                      className="flex items-center gap-2 px-3 py-2 bg-red-950/40 border border-red-800/60 rounded-lg text-xs text-red-300 animate-pulse"
                      role="status"
                      aria-live="polite"
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                      <span>
                        Listening... Speak your question now ({vqaLanguage === 'hi' ? 'Hindi - हिन्दी' : vqaLanguage === 'hinglish' ? 'Hinglish - हिंग्लिश' : 'English'}). Click mic again to stop.
                      </span>
                    </div>
                  )}
                </div>

                {/* Processing State */}
                {isAnsweringVQA && (
                  <div className="p-8 bg-neutral-950 border-2 border-neutral-800 rounded-xl flex flex-col items-center justify-center text-center space-y-3">
                    <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
                    <p className="text-base font-bold text-white">Answering Question...</p>
                    <p className="text-xs text-neutral-400">Executing vision-language cross-attention over image pixels...</p>
                  </div>
                )}

                {/* VQA Answer Output */}
                {vqaResult && !isAnsweringVQA && (
                  <div className="space-y-4">
                    {/* Telemetry Header */}
                    <div className="flex items-center justify-between text-xs text-neutral-400 border-b border-neutral-800 pb-2">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1 font-mono">
                          <Clock className="w-3.5 h-3.5 text-neutral-500" />
                          <span>{vqaResult.processing_time_ms} ms</span>
                        </span>
                        <span className="text-neutral-500">|</span>
                        <span className="font-mono text-neutral-300">
                          {vqaResult.model_name}
                        </span>
                      </div>
                      <span className="text-xs uppercase px-2 py-0.5 rounded bg-neutral-900 border border-neutral-700 font-bold text-yellow-400">
                        {vqaResult.language}
                      </span>
                    </div>

                    {/* Safety Guardrail Banner if Triggered */}
                    {vqaResult.guardrail_triggered && (
                      <div className="p-3 bg-amber-950/40 border border-amber-600/70 rounded-xl text-xs text-amber-200 flex items-start gap-2">
                        <Shield className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-amber-300">Assistive Safety Policy Active:</strong> This query triggers a safety boundary ({vqaResult.guardrail_triggered.replace('_', ' ')}).
                        </div>
                      </div>
                    )}

                    {/* Speech Playback Bar */}
                    <div className="flex flex-wrap items-center gap-2 p-3 bg-neutral-950 border-2 border-neutral-800 rounded-xl">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={handleReadVQAAloud}
                        className="flex items-center gap-1.5 font-bold"
                        aria-label="Listen to answer aloud"
                      >
                        <Play className="w-4 h-4" aria-hidden="true" />
                        <span>Listen Again</span>
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setVqaQuestion('');
                          announce('Question cleared. Enter another question for this image.', 'polite');
                        }}
                        aria-label="Ask another question about this image"
                      >
                        <MessageSquare className="w-4 h-4 mr-1.5" />
                        <span>Ask Another</span>
                      </Button>
                    </div>

                    {/* Answer Display */}
                    <div className="p-4 bg-neutral-900 border-2 border-neutral-700 rounded-xl space-y-2">
                      <p className="text-xs font-semibold text-neutral-400">
                        <strong>Q:</strong> {vqaResult.original_question}
                      </p>
                      <div
                        tabIndex={0}
                        className="p-4 bg-black border-2 border-yellow-400/60 rounded-xl text-yellow-300 font-bold text-xl leading-relaxed select-text"
                        aria-label="VQA answer"
                      >
                        {vqaResult.answer}
                      </div>
                    </div>
                  </div>
                )}

                {/* Idle Prompt */}
                {!vqaResult && !isAnsweringVQA && (
                  <div className="p-8 bg-neutral-950 border-2 border-neutral-800 rounded-xl flex flex-col items-center justify-center text-center text-neutral-400 min-h-[220px] gap-3">
                    <HelpCircle className="w-14 h-14 text-neutral-700" aria-hidden="true" />
                    <p className="text-base font-bold text-neutral-300">No Question Asked Yet</p>
                    <p className="text-xs text-neutral-500 max-w-sm">
                      Capture a frame or upload an image, type a question, and click Ask to receive an image-grounded response.
                    </p>
                  </div>
                )}
              </div>
            </Card>
          ) : activeMode === 'scene' ? (
            /* Scene Description Result Card */
            <Card
              title="Scene Description"
              headerAction={
                sceneResult && (
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider border ${
                        sceneResult.is_neural
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-500'
                          : 'bg-amber-950 text-amber-300 border-amber-500'
                      }`}
                    >
                      {sceneResult.is_neural ? 'Neural AI' : 'Basic Fallback'}
                    </span>
                    <StatusBadge
                      status="online"
                      label={sceneResult.scene_type.toUpperCase()}
                    />
                  </div>
                )
              }
            >
              <div className="space-y-4">
                {/* Captured Image Preview Thumbnail */}
                {scenePreviewUrl && (
                  <div className="relative rounded-xl overflow-hidden border-2 border-neutral-800 bg-black max-h-[180px] flex items-center justify-center">
                    <img
                      src={scenePreviewUrl}
                      alt="Captured scene preview"
                      className="max-h-[180px] w-auto object-contain"
                    />
                    <div className="absolute top-2 right-2 flex gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleResetScene}
                        disabled={isDescribing}
                        aria-label="Discard scene preview and reset"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Processing Spinner State */}
                {isDescribing && (
                  <div className="p-8 bg-neutral-950 border-2 border-neutral-800 rounded-xl flex flex-col items-center justify-center text-center space-y-3">
                    <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
                    <p className="text-base font-bold text-white">Generating Scene Description...</p>
                    <p className="text-xs text-neutral-400">Analyzing visible objects, setting, and environment context...</p>
                  </div>
                )}

                {/* Scene Description Output */}
                {sceneResult && !isDescribing && (
                  <div className="space-y-4">
                    {/* Telemetry Header */}
                    <div className="flex items-center justify-between text-xs text-neutral-400 border-b border-neutral-800 pb-2">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1 font-mono">
                          <Clock className="w-3.5 h-3.5 text-neutral-500" />
                          <span>{sceneResult.processing_time_ms} ms</span>
                        </span>
                        <span className="text-neutral-500">|</span>
                        <span className="font-mono text-neutral-300">
                          {sceneResult.model_name || sceneResult.engine}
                        </span>
                      </div>
                      <span className="text-xs uppercase px-2 py-0.5 rounded bg-neutral-900 border border-neutral-700 font-bold text-yellow-400">
                        {sceneResult.language}
                      </span>
                    </div>

                    {/* Fallback Warning Banner if Heuristic Ran */}
                    {!sceneResult.is_neural && (
                      <div className="p-3 bg-amber-950/40 border border-amber-600/70 rounded-xl text-xs text-amber-200 flex items-start gap-2">
                        <Shield className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-amber-300">Heuristic Fallback Active:</strong> Detailed AI scene recognition is unavailable. Only basic visual properties (lighting, color tone) are shown.
                        </div>
                      </div>
                    )}

                    {/* Speech Playback Control Bar */}
                    <div className="flex flex-wrap items-center gap-2 p-3 bg-neutral-950 border-2 border-neutral-800 rounded-xl">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={handleReadSceneAloud}
                        className="flex items-center gap-1.5 font-bold"
                        aria-label="Read scene description aloud"
                      >
                        <Play className="w-4 h-4" aria-hidden="true" />
                        <span>{speechState.speaking && !speechState.paused ? 'Re-read Aloud' : 'Read Aloud'}</span>
                      </Button>

                      {speechState.speaking && !speechState.paused && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={handlePauseSpeech}
                          className="flex items-center gap-1.5"
                          aria-label="Pause speech"
                        >
                          <Pause className="w-4 h-4" aria-hidden="true" />
                          <span>Pause</span>
                        </Button>
                      )}

                      {(speechState.speaking || speechState.paused) && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={handleStopSpeech}
                          className="flex items-center gap-1.5"
                          aria-label="Stop speech playback"
                        >
                          <Square className="w-4 h-4" aria-hidden="true" />
                          <span>Stop</span>
                        </Button>
                      )}
                    </div>

                    {/* Scene Description Content Card */}
                    <div
                      tabIndex={0}
                      className="p-5 bg-black border-2 border-neutral-700 rounded-xl text-white font-sans text-lg leading-relaxed select-text focus-visible:ring-4 focus-visible:ring-yellow-400"
                      aria-label="Scene description text"
                    >
                      {sceneResult.description}
                    </div>

                    {/* Grounded Tags & Entities */}
                    {sceneResult.objects_detected.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider block">
                          Identified Contextual Elements:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {sceneResult.objects_detected.map((obj, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-neutral-900 border border-neutral-700 text-yellow-300 capitalize"
                            >
                              {obj}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Idle Call-to-Action */}
                {!sceneResult && !isDescribing && (
                  <div className="p-8 bg-neutral-950 border-2 border-neutral-800 rounded-xl flex flex-col items-center justify-center text-center text-neutral-400 min-h-[260px] gap-3">
                    <Compass className="w-14 h-14 text-neutral-700" aria-hidden="true" />
                    <p className="text-base font-bold text-neutral-300">No Scene Analyzed Yet</p>
                    <p className="text-xs text-neutral-500 max-w-sm">
                      Click "Describe Scene" to capture a frame or upload an image. The AI engine will describe
                      visible objects, people activities, and setting context.
                    </p>
                  </div>
                )}
              </div>
            </Card>
          ) : activeMode === 'detection' ? (
            /* Object Detection Live Results Card */
            <Card
              title="Detected Objects & Telemetry"
              headerAction={
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-neutral-400">
                    {inferenceMs}ms | {fps} FPS
                  </span>
                </div>
              }
            >
              <div className="space-y-4">
                {/* Real-time Objects Live Region */}
                <div
                  className="space-y-2 min-h-[280px] max-h-[380px] overflow-y-auto p-1"
                  aria-live="polite"
                  aria-relevant="additions text"
                >
                  {isModelLoading ? (
                    <div className="p-8 bg-neutral-950 border-2 border-neutral-800 rounded-xl flex flex-col items-center justify-center text-center space-y-3">
                      <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
                      <p className="text-base font-bold text-white">Loading YOLOv8n ONNX Engine...</p>
                      <p className="text-xs text-neutral-400">Compiling WebAssembly inference runtime...</p>
                    </div>
                  ) : !isDetecting ? (
                    <div className="p-8 bg-neutral-950 border-2 border-neutral-800 rounded-xl flex flex-col items-center justify-center text-center space-y-2 text-neutral-400">
                      <Crosshair className="w-12 h-12 text-neutral-700" />
                      <p className="text-base font-bold text-neutral-300">Detector is Paused</p>
                      <p className="text-xs text-neutral-500">
                        Click "Start Detection" to begin real-time obstacle and object recognition.
                      </p>
                    </div>
                  ) : detectedObjects.length === 0 ? (
                    <div className="p-8 bg-neutral-950 border-2 border-neutral-800 rounded-xl flex flex-col items-center justify-center text-center space-y-2 text-neutral-400">
                      <Activity className="w-10 h-10 text-emerald-500 animate-pulse" />
                      <p className="text-base font-bold text-neutral-200">Scanning field of view...</p>
                      <p className="text-xs text-neutral-500">No objects detected above {Math.round(confidenceThreshold * 100)}% confidence.</p>
                    </div>
                  ) : (
                    detectedObjects.map((obj: DetectedObject) => (
                      <div
                        key={obj.id}
                        className="p-3 bg-neutral-950 border-2 border-neutral-800 rounded-xl flex items-center justify-between text-sm"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-white text-base capitalize">
                              {obj.label}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded font-mono font-bold bg-neutral-800 text-yellow-400">
                              {Math.round(obj.confidence * 100)}%
                            </span>
                          </div>
                          <span className="text-xs text-neutral-400">
                            Spatial Zone: <span className="font-bold text-neutral-200 uppercase">{obj.zone}</span>
                          </span>
                        </div>

                        <div className="text-right">
                          <span
                            className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase ${
                              obj.apparentSize === 'large'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                : obj.apparentSize === 'medium'
                                ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/40'
                                : 'bg-neutral-800 text-neutral-300 border border-neutral-700'
                            }`}
                            title="2D image area in viewfinder (not physical distance)"
                          >
                            Size: {obj.apparentSize}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Detection Telemetry Box */}
                <div className="p-3 bg-neutral-900 border border-neutral-800 rounded-xl grid grid-cols-3 text-center text-xs">
                  <div>
                    <span className="text-neutral-500 block">Objects</span>
                    <span className="font-mono font-bold text-white text-sm">
                      {isDetecting ? detectedObjects.length : 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block">Inference</span>
                    <span className="font-mono font-bold text-yellow-400 text-sm">
                      {inferenceMs} ms
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block">Throughput</span>
                    <span className="font-mono font-bold text-emerald-400 text-sm">
                      {fps} FPS
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          ) : (
            /* OCR Extracted Text Card */
            <Card
              title="Extracted Document Text"
              headerAction={
                ocrResult && (
                  <StatusBadge
                    status={ocrResult.confidence > 70 ? 'online' : 'warning'}
                    label={`${ocrResult.confidence}% Confidence`}
                  />
                )
              }
            >
              <div className="space-y-4">
                {/* Preview Image Thumbnail & Action Button */}
                {previewUrl && (
                  <div className="relative rounded-xl overflow-hidden border-2 border-neutral-800 bg-black max-h-[180px] flex items-center justify-center">
                    <img
                      src={previewUrl}
                      alt="Captured document preview"
                      className="max-h-[180px] w-auto object-contain"
                    />
                    <div className="absolute top-2 right-2 flex gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleResetOCR}
                        disabled={isProcessing}
                        aria-label="Discard image and reset"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Process Action Button */}
                {capturedImageBlob && !ocrResult && !isProcessing && (
                  <Button
                    variant="primary"
                    onClick={handleRunOCR}
                    className="w-full py-3 text-base font-black shadow-lg"
                  >
                    <FileText className="w-5 h-5 mr-2" />
                    Extract Document Text
                  </Button>
                )}

                {/* Progress Indicator */}
                {isProcessing && (
                  <div className="p-4 bg-neutral-900 border-2 border-neutral-700 rounded-xl space-y-2">
                    <div className="flex justify-between items-center text-xs font-bold text-neutral-300">
                      <span>{progress.status}</span>
                      <span>{Math.round(progress.progress * 100)}%</span>
                    </div>
                    <div className="w-full bg-neutral-800 rounded-full h-3 overflow-hidden">
                      <div
                        className="bg-yellow-400 h-full transition-all duration-200"
                        style={{ width: `${Math.round(progress.progress * 100)}%` }}
                      />
                    </div>
                  </div>
                )}

                {ocrError && <ErrorMessage message={ocrError} />}

                {/* Extracted Document Results */}
                {ocrResult ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-neutral-400 border-b border-neutral-800 pb-2">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-neutral-500" />
                          <span>{ocrResult.processingTimeMs} ms</span>
                        </span>
                      </div>
                      <span className="text-xs uppercase px-2 py-0.5 rounded bg-neutral-900 border border-neutral-700 font-bold text-yellow-400">
                        {ocrResult.language}
                      </span>
                    </div>

                    {/* Speech Control Bar */}
                    {ocrResult.text.trim() && (
                      <div className="flex flex-wrap items-center gap-2 p-3 bg-neutral-950 border-2 border-neutral-800 rounded-xl">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={handleReadAloud}
                          className="flex items-center gap-1.5"
                          aria-label="Read document aloud"
                        >
                          <Play className="w-4 h-4" aria-hidden="true" />
                          <span>{speechState.paused ? 'Resume Reading' : 'Read Aloud'}</span>
                        </Button>

                        {speechState.speaking && !speechState.paused && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={handlePauseSpeech}
                            className="flex items-center gap-1.5"
                            aria-label="Pause reading"
                          >
                            <Pause className="w-4 h-4" aria-hidden="true" />
                            <span>Pause</span>
                          </Button>
                        )}

                        {(speechState.speaking || speechState.paused) && (
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={handleStopSpeech}
                            className="flex items-center gap-1.5"
                            aria-label="Stop reading"
                          >
                            <Square className="w-4 h-4" aria-hidden="true" />
                            <span>Stop</span>
                          </Button>
                        )}

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleCopyText}
                          className="flex items-center gap-1.5 ml-auto"
                          aria-label="Copy text to clipboard"
                        >
                          {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                          <span>{copied ? 'Copied' : 'Copy'}</span>
                        </Button>
                      </div>
                    )}

                    {/* Extracted Text Content */}
                    {ocrResult.text.trim() ? (
                      <div
                        tabIndex={0}
                        className="p-4 bg-black border-2 border-neutral-700 rounded-xl text-white font-sans text-base leading-relaxed max-h-[300px] overflow-y-auto whitespace-pre-wrap select-text focus-visible:ring-4 focus-visible:ring-yellow-400"
                        aria-label="Extracted document text"
                      >
                        {ocrResult.text}
                      </div>
                    ) : (
                      <div className="p-6 bg-neutral-950 border-2 border-neutral-800 rounded-xl text-center space-y-2">
                        <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" aria-hidden="true" />
                        <p className="text-base font-bold text-white">No Readable Text Detected</p>
                        <p className="text-xs text-neutral-400 max-w-sm mx-auto">
                          Could not detect readable characters in this image. Try improving lighting or holding the camera closer.
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  !capturedImageBlob && (
                    <div className="p-8 bg-neutral-950 border-2 border-neutral-800 rounded-xl flex flex-col items-center justify-center text-center text-neutral-400 min-h-[240px] gap-2">
                      <FileText className="w-12 h-12 text-neutral-700" aria-hidden="true" />
                      <p className="text-base font-bold text-neutral-300">No Document Scanned Yet</p>
                      <p className="text-xs text-neutral-500 max-w-xs">
                        Capture a frame or upload an image to extract text and read aloud with voice synthesis.
                      </p>
                    </div>
                  )
                )}
              </div>
            </Card>
          )}

          {/* Module Runtime Status Card */}
          <Card title="Runtime Module Status" headerAction={<Layers className="w-5 h-5 text-neutral-400" />}>
            <div className="space-y-2 text-xs">
              {/* Phase 4: VQA */}
              <div className="flex items-center justify-between font-bold p-2 rounded-lg border bg-neutral-900 border-neutral-800">
                <span className="text-neutral-300">Phase 4: Visual Question Answering (VQA)</span>
                {isAnsweringVQA ? (
                  <span className="uppercase text-[10px] px-2 py-0.5 bg-yellow-900/80 text-yellow-200 rounded font-black border border-yellow-700 animate-pulse">Analyzing...</span>
                ) : vqaError ? (
                  <span className="uppercase text-[10px] px-2 py-0.5 bg-red-900/80 text-red-200 rounded font-black border border-red-700">Error</span>
                ) : backendOnline === true ? (
                  <span className="uppercase text-[10px] px-2 py-0.5 bg-emerald-900/80 text-emerald-200 rounded font-black border border-emerald-700">Ready</span>
                ) : backendOnline === false ? (
                  <span className="uppercase text-[10px] px-2 py-0.5 bg-red-900/80 text-red-200 rounded font-black border border-red-700">Offline</span>
                ) : (
                  <span className="uppercase text-[10px] px-2 py-0.5 bg-neutral-800 text-neutral-300 rounded font-black border border-neutral-700">Connecting...</span>
                )}
              </div>

              {/* Phase 3: Scene Description */}
              <div className="flex items-center justify-between font-bold p-2 rounded-lg border bg-neutral-900 border-neutral-800">
                <span className="text-neutral-300">Phase 3: Scene Description</span>
                {isDescribing ? (
                  <span className="uppercase text-[10px] px-2 py-0.5 bg-yellow-900/80 text-yellow-200 rounded font-black border border-yellow-700 animate-pulse">Analyzing...</span>
                ) : sceneError ? (
                  <span className="uppercase text-[10px] px-2 py-0.5 bg-red-900/80 text-red-200 rounded font-black border border-red-700">Error</span>
                ) : backendOnline === true ? (
                  <span className="uppercase text-[10px] px-2 py-0.5 bg-emerald-900/80 text-emerald-200 rounded font-black border border-emerald-700">Ready</span>
                ) : backendOnline === false ? (
                  <span className="uppercase text-[10px] px-2 py-0.5 bg-red-900/80 text-red-200 rounded font-black border border-red-700">Offline</span>
                ) : (
                  <span className="uppercase text-[10px] px-2 py-0.5 bg-neutral-800 text-neutral-300 rounded font-black border border-neutral-700">Connecting...</span>
                )}
              </div>

              {/* Phase 2: Object Detection */}
              <div className="flex items-center justify-between font-bold p-2 rounded-lg border bg-neutral-900 border-neutral-800">
                <span className="text-neutral-300">Phase 2: Object Detection Engine</span>
                {detectorError ? (
                  <span className="uppercase text-[10px] px-2 py-0.5 bg-red-900/80 text-red-200 rounded font-black border border-red-700">Error</span>
                ) : isModelLoading ? (
                  <span className="uppercase text-[10px] px-2 py-0.5 bg-yellow-900/80 text-yellow-200 rounded font-black border border-yellow-700 animate-pulse">Loading Model</span>
                ) : isDetecting ? (
                  <span className="uppercase text-[10px] px-2 py-0.5 bg-emerald-900/80 text-emerald-200 rounded font-black border border-emerald-700 animate-pulse">Detecting</span>
                ) : (
                  <span className="uppercase text-[10px] px-2 py-0.5 bg-emerald-900/80 text-emerald-200 rounded font-black border border-emerald-700">Ready</span>
                )}
              </div>

              {/* Phase 1: OCR */}
              <div className="flex items-center justify-between font-bold p-2 rounded-lg border bg-neutral-900 border-neutral-800">
                <span className="text-neutral-300">Phase 1: OCR & Document Reading</span>
                {isProcessing ? (
                  <span className="uppercase text-[10px] px-2 py-0.5 bg-yellow-900/80 text-yellow-200 rounded font-black border border-yellow-700 animate-pulse">Recognizing Text</span>
                ) : (
                  <span className="uppercase text-[10px] px-2 py-0.5 bg-emerald-900/80 text-emerald-200 rounded font-black border border-emerald-700">Ready</span>
                )}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
