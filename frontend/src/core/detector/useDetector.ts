/**
 * React hook for scheduled real-time object detection with speech alerts.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { DetectorEngine } from './DetectorEngine';
import { DetectedObject, DetectionResult, DetectorConfig } from './types';
import { SpeechSynthesizer } from '@/core/speech/SpeechSynthesizer';
import { formatLabelForSpeech } from './cocoClasses';

export interface UseDetectorOptions extends DetectorConfig {
  sampleIntervalMs?: number; // Time between scheduled frame samples (default: 200ms)
  enableSpeechAlerts?: boolean;
  alertCooldownMs?: number;  // Minimum delay between repeating identical object announcements (default: 4000ms)
}

export function useDetector(
  videoRef: React.RefObject<HTMLVideoElement>,
  isCameraActive: boolean,
  options: UseDetectorOptions = {}
) {
  const [isDetecting, setIsDetecting] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isModelLoading, setIsModelLoading] = useState(false);
  const [detectedObjects, setDetectedObjects] = useState<DetectedObject[]>([]);
  const [lastMetrics, setLastMetrics] = useState<DetectionResult | null>(null);
  const [speechMuted, setSpeechMuted] = useState(false);
  const [detectorError, setDetectorError] = useState<string | null>(null);

  const isDetectingRef = useRef(isDetecting);
  isDetectingRef.current = isDetecting;

  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;

  const speechMutedRef = useRef(speechMuted);
  speechMutedRef.current = speechMuted;

  const optionsRef = useRef(options);
  optionsRef.current = options;

  // Track recent announcement timestamps per classId: { [classId: number]: timestamp }
  const recentAlertsRef = useRef<Map<string, number>>(new Map());

  const sampleIntervalMs = options.sampleIntervalMs ?? 200;
  const alertCooldownMs = options.alertCooldownMs ?? 4000;
  const synth = SpeechSynthesizer.getInstance();

  /**
   * Process spoken alert for detected objects with intelligent deduplication and spatial context.
   */
  const processSpokenAlerts = useCallback(
    (objects: DetectedObject[]) => {
      if (speechMutedRef.current || objects.length === 0) return;

      const now = Date.now();
      const recent = recentAlertsRef.current;

      // Group counts and primary zones by classId
      const grouped = new Map<number, { label: string; count: number; zone: string }>();

      for (const obj of objects) {
        if (!grouped.has(obj.classId)) {
          grouped.set(obj.classId, { label: obj.label, count: 1, zone: obj.zone });
        } else {
          const item = grouped.get(obj.classId)!;
          item.count++;
        }
      }

      for (const [classId, info] of grouped.entries()) {
        const key = `${classId}_${info.count}`;
        const lastTime = recent.get(key) || 0;

        if (now - lastTime > alertCooldownMs) {
          recent.set(key, now);

          let announcement = formatLabelForSpeech(info.label, info.count);
          if (info.zone === 'left') {
            announcement += ' on your left';
          } else if (info.zone === 'right') {
            announcement += ' on your right';
          } else {
            announcement += ' ahead';
          }

          synth.speak(announcement, 'normal');
          break; // Announce one prominent category per frame cycle to prevent voice stacking
        }
      }

      // Evict stale alert entries older than 20 seconds
      for (const [k, timestamp] of recent.entries()) {
        if (now - timestamp > 20000) {
          recent.delete(k);
        }
      }
    },
    [alertCooldownMs, synth]
  );

  const processSpokenAlertsRef = useRef(processSpokenAlerts);
  processSpokenAlertsRef.current = processSpokenAlerts;

  /**
   * Main detection loop
   */
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    let isDisposed = false;

    // If detection is inactive, paused, or camera is off, clear detections without infinite re-render loops
    if (!isDetecting || !isCameraActive || isPaused) {
      setDetectedObjects((prev) => (prev.length > 0 ? [] : prev));
      return;
    }

    const runLoop = async () => {
      if (
        isDisposed ||
        !isDetectingRef.current ||
        isPausedRef.current ||
        !isCameraActive ||
        !videoRef.current ||
        videoRef.current.readyState < 2 ||
        videoRef.current.videoWidth === 0 ||
        videoRef.current.videoHeight === 0
      ) {
        if (!isDisposed && isDetectingRef.current && !isPausedRef.current && isCameraActive) {
          timer = setTimeout(runLoop, sampleIntervalMs);
        }
        return;
      }

      try {
        const engine = DetectorEngine.getInstance();
        if (!engine.isReady()) {
          setIsModelLoading(true);
        }
        const result = await engine.detect(videoRef.current, optionsRef.current);
        if (!isDisposed && isDetectingRef.current && !isPausedRef.current) {
          setIsModelLoading(false);
          setDetectedObjects(result.objects);
          setLastMetrics(result);
          setDetectorError(null);
          processSpokenAlertsRef.current(result.objects);
        }
      } catch (err: unknown) {
        if (!isDisposed) {
          setIsModelLoading(false);
          // If frame was dropped due to in-flight inference, silently continue
          const msg = err instanceof Error ? err.message : String(err);
          if (!msg.includes('already in progress')) {
            setDetectorError(msg);
          }
        }
      }

      if (!isDisposed && isDetectingRef.current && !isPausedRef.current && isCameraActive) {
        timer = setTimeout(runLoop, sampleIntervalMs);
      }
    };

    runLoop();

    return () => {
      isDisposed = true;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };
  }, [isDetecting, isPaused, isCameraActive, sampleIntervalMs, videoRef]);

  const startDetection = useCallback(() => {
    isDetectingRef.current = true;
    isPausedRef.current = false;
    setIsDetecting(true);
    setIsPaused(false);
    setDetectorError(null);
  }, []);

  const pauseDetection = useCallback(() => {
    isPausedRef.current = true;
    setIsPaused(true);
    synth.stop();
  }, [synth]);

  const resumeDetection = useCallback(() => {
    isPausedRef.current = false;
    setIsPaused(false);
  }, []);

  const stopDetection = useCallback(() => {
    isDetectingRef.current = false;
    isPausedRef.current = false;
    setIsDetecting(false);
    setIsPaused(false);
    setDetectedObjects((prev) => (prev.length > 0 ? [] : prev));
    recentAlertsRef.current.clear();
    synth.stop();
  }, [synth]);

  const toggleSpeechMute = useCallback(() => {
    setSpeechMuted((prev) => {
      const next = !prev;
      if (next) synth.stop();
      return next;
    });
  }, [synth]);

  // Clean up session and speech when camera stops or unmounting
  useEffect(() => {
    if (!isCameraActive && isDetecting) {
      stopDetection();
    }
  }, [isCameraActive, isDetecting, stopDetection]);

  return {
    isDetecting,
    isPaused,
    isModelLoading,
    detectedObjects,
    lastMetrics,
    detectorError,
    speechMuted,
    startDetection,
    pauseDetection,
    resumeDetection,
    stopDetection,
    toggleSpeechMute,
  };
}
