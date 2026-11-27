import { useState, useEffect, useCallback, useRef } from 'react';
import { AudioManager, AudioError } from './AudioManager';
import { useDeviceStore } from '@/store/useDeviceStore';

export function useAudio(autoStart = false) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<AudioError | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const isMountedRef = useRef(true);

  const {
    setMicrophonePermission,
    setMicrophoneActive,
    setMicrophoneError,
  } = useDeviceStore();

  const start = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setMicrophoneError(null);

    try {
      const audio = AudioManager.getInstance();
      const mediaStream = await audio.startMicrophone();
      if (isMountedRef.current) {
        setStream(mediaStream);
        setMicrophonePermission('granted');
        setMicrophoneActive(true);
      }
      return mediaStream;
    } catch (err: unknown) {
      const audioErr = err as AudioError;
      if (isMountedRef.current) {
        setError(audioErr);
        setMicrophoneError(audioErr.message);
        if (audioErr.type === 'PERMISSION_DENIED') {
          setMicrophonePermission('denied');
        } else if (audioErr.type === 'BROWSER_UNSUPPORTED') {
          setMicrophonePermission('unsupported');
        }
      }
      return null;
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [setMicrophonePermission, setMicrophoneActive, setMicrophoneError]);

  const stop = useCallback(() => {
    AudioManager.getInstance().stopMicrophone();
    if (isMountedRef.current) {
      setStream(null);
      setMicrophoneActive(false);
    }
  }, [setMicrophoneActive]);

  useEffect(() => {
    isMountedRef.current = true;
    if (autoStart) {
      start();
    }

    // STRICT CLEANUP: Guarantee mic tracks are stopped when leaving the module
    return () => {
      isMountedRef.current = false;
      AudioManager.getInstance().stopMicrophone();
      setMicrophoneActive(false);
    };
  }, [autoStart, start, setMicrophoneActive]);

  return {
    stream,
    error,
    isLoading,
    isActive: !!stream && stream.active,
    start,
    stop,
  };
}
