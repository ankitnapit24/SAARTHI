/**
 * CameraManager: Centralized hardware service for video streams.
 * Handles permissions, stream lifecycles, track release, and error handling.
 */

export interface CameraConfig {
  facingMode?: 'user' | 'environment';
  width?: { ideal: number };
  height?: { ideal: number };
}

export type CameraErrorType =
  | 'PERMISSION_DENIED'
  | 'DEVICE_NOT_FOUND'
  | 'BROWSER_UNSUPPORTED'
  | 'IN_USE'
  | 'UNKNOWN_ERROR';

export interface CameraError {
  type: CameraErrorType;
  message: string;
  originalError?: unknown;
}

export class CameraManager {
  private static instance: CameraManager;
  private currentStream: MediaStream | null = null;
  private subscribers = 0;

  private constructor() {}

  public static getInstance(): CameraManager {
    if (!CameraManager.instance) {
      CameraManager.instance = new CameraManager();
    }
    return CameraManager.instance;
  }

  /**
   * Check if getUserMedia is supported in the current browser.
   */
  public isSupported(): boolean {
    return !!(
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function'
    );
  }

  /**
   * Request camera permission and start video stream.
   * MUST be invoked directly from user interaction.
   */
  public async startCamera(config: CameraConfig = { facingMode: 'environment' }): Promise<MediaStream> {
    if (!this.isSupported()) {
      const error: CameraError = {
        type: 'BROWSER_UNSUPPORTED',
        message: 'Your browser or environment does not support camera access via getUserMedia.',
      };
      throw error;
    }

    // If stream is already active and healthy, reuse and increment subscriber count
    if (this.currentStream && this.currentStream.active) {
      this.subscribers++;
      return this.currentStream;
    }

    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: config.facingMode || 'environment',
          width: config.width || { ideal: 1280 },
          height: config.height || { ideal: 720 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.currentStream = stream;
      this.subscribers = 1;

      // Handle external track ending (e.g., user revokes permission in browser settings)
      stream.getVideoTracks().forEach((track) => {
        track.onended = () => {
          this.stopCamera(true);
        };
      });

      return stream;
    } catch (err: unknown) {
      const error = this.normalizeError(err);
      this.stopCamera(true);
      throw error;
    }
  }

  /**
   * Stop camera stream and release all hardware media tracks.
   * @param force - If true, release immediately regardless of subscriber count.
   */
  public stopCamera(force = false): void {
    if (force) {
      this.subscribers = 0;
    } else if (this.subscribers > 0) {
      this.subscribers--;
    }

    if (this.subscribers <= 0 && this.currentStream) {
      this.currentStream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore cleanup errors
        }
      });
      this.currentStream = null;
      this.subscribers = 0;
    }
  }

  /**
   * Check if camera is currently running.
   */
  public isActive(): boolean {
    return !!(this.currentStream && this.currentStream.active);
  }

  /**
   * Get current active stream.
   */
  public getStream(): MediaStream | null {
    return this.currentStream;
  }

  /**
   * Toggle hardware torch/flashlight if supported by device.
   */
  public async toggleTorch(enabled: boolean): Promise<boolean> {
    if (!this.currentStream) return false;
    const track = this.currentStream.getVideoTracks()[0];
    if (!track) return false;

    try {
      const capabilities = track.getCapabilities() as { torch?: boolean };
      if (capabilities.torch) {
        await track.applyConstraints({
          advanced: [{ torch: enabled } as MediaTrackConstraintSet],
        });
        return true;
      }
    } catch {
      // Torch not supported on this platform/track
    }
    return false;
  }

  /**
   * Capture a single frame from an active video element into a Canvas.
   */
  public captureCanvas(video: HTMLVideoElement): HTMLCanvasElement | null {
    if (!video || video.readyState < 2 || video.videoWidth === 0) {
      return null;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  /**
   * Capture a frame and convert to Blob.
   */
  public async captureBlob(video: HTMLVideoElement, type = 'image/jpeg', quality = 0.92): Promise<Blob | null> {
    const canvas = this.captureCanvas(video);
    if (!canvas) return null;

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), type, quality);
    });
  }

  /**
   * Capture a single frame from an active video element into ImageData.
   */
  public captureFrame(video: HTMLVideoElement): ImageData | null {
    const canvas = this.captureCanvas(video);
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  }

  private normalizeError(err: unknown): CameraError {
    const error = err as { name?: string; message?: string };
    const name = error.name || '';

    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return {
        type: 'PERMISSION_DENIED',
        message: 'Camera permission was denied. Please allow camera access in your browser settings to use this feature.',
        originalError: err,
      };
    }

    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return {
        type: 'DEVICE_NOT_FOUND',
        message: 'No video input device found on this system.',
        originalError: err,
      };
    }

    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return {
        type: 'IN_USE',
        message: 'Camera is currently in use by another application or tab.',
        originalError: err,
      };
    }

    return {
      type: 'UNKNOWN_ERROR',
      message: error.message || 'An unexpected error occurred while accessing the camera.',
      originalError: err,
    };
  }
}
