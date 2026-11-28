import { useState, useEffect, useCallback, useRef } from 'react';
import { CameraManager, CameraConfig, CameraError } from './CameraManager';
import { useDeviceStore } from '@/store/useDeviceStore';

export function useCamera(autoStart = false, config?: CameraConfig) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<CameraError | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const isMountedRef = useRef(true);

  const {
    setCameraPermission,
    setCameraActive,
    setCameraError,
  } = useDeviceStore();

  const start = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setCameraError(null);

    try {
      const camera = CameraManager.getInstance();
      const mediaStream = await camera.startCamera(config);
      if (isMountedRef.current) {
        setStream(mediaStream);
        setCameraPermission('granted');
        setCameraActive(true);
      }
      return mediaStream;
    } catch (err: unknown) {
      const cameraErr = err as CameraError;
      if (isMountedRef.current) {
        setError(cameraErr);
        setCameraError(cameraErr.message);
        if (cameraErr.type === 'PERMISSION_DENIED') {
          setCameraPermission('denied');
        } else if (cameraErr.type === 'BROWSER_UNSUPPORTED') {
          setCameraPermission('unsupported');
        }
      }
      return null;
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [config, setCameraPermission, setCameraActive, setCameraError]);

  const stop = useCallback(() => {
    CameraManager.getInstance().stopCamera(true);
    if (isMountedRef.current) {
      setStream(null);
      setCameraActive(false);
    }
  }, [setCameraActive]);

  useEffect(() => {
    isMountedRef.current = true;
    if (autoStart) {
      start();
    }

    // STRICT CLEANUP: Guarantee camera tracks are stopped when navigating away
    return () => {
      isMountedRef.current = false;
      CameraManager.getInstance().stopCamera();
      setCameraActive(false);
    };
  }, [autoStart, start, setCameraActive]);

  return {
    stream,
    error,
    isLoading,
    isActive: !!stream && stream.active,
    start,
    stop,
    toggleTorch: (enabled: boolean) => CameraManager.getInstance().toggleTorch(enabled),
    captureBlob: (video: HTMLVideoElement) => CameraManager.getInstance().captureBlob(video),
    captureCanvas: (video: HTMLVideoElement) => CameraManager.getInstance().captureCanvas(video),
  };
}
