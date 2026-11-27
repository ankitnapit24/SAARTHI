/**
 * AudioManager: Centralized hardware service for microphone streams.
 * Manages audio lifecycle, track release, permissions, and browser compatibility.
 */

export type AudioErrorType =
  | 'PERMISSION_DENIED'
  | 'DEVICE_NOT_FOUND'
  | 'BROWSER_UNSUPPORTED'
  | 'IN_USE'
  | 'UNKNOWN_ERROR';

export interface AudioError {
  type: AudioErrorType;
  message: string;
  originalError?: unknown;
}

export class AudioManager {
  private static instance: AudioManager;
  private currentStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private subscribers = 0;

  private constructor() {}

  public static getInstance(): AudioManager {
    if (!AudioManager.instance) {
      AudioManager.instance = new AudioManager();
    }
    return AudioManager.instance;
  }

  public isSupported(): boolean {
    return !!(
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function'
    );
  }

  /**
   * Request microphone permission and start audio stream.
   * MUST be invoked directly from user interaction.
   */
  public async startMicrophone(): Promise<MediaStream> {
    if (!this.isSupported()) {
      const error: AudioError = {
        type: 'BROWSER_UNSUPPORTED',
        message: 'Your browser or environment does not support microphone input.',
      };
      throw error;
    }

    if (this.currentStream && this.currentStream.active) {
      this.subscribers++;
      return this.currentStream;
    }

    try {
      const constraints: MediaStreamConstraints = {
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.currentStream = stream;
      this.subscribers = 1;

      stream.getAudioTracks().forEach((track) => {
        track.onended = () => {
          this.stopMicrophone(true);
        };
      });

      return stream;
    } catch (err: unknown) {
      const error = this.normalizeError(err);
      this.stopMicrophone(true);
      throw error;
    }
  }

  /**
   * Stop microphone stream and release hardware tracks immediately.
   */
  public stopMicrophone(force = false): void {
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

    if (this.audioContext && this.audioContext.state !== 'closed') {
      try {
        this.audioContext.close();
      } catch {
        // ignore close errors
      }
      this.audioContext = null;
    }
  }

  public isActive(): boolean {
    return !!(this.currentStream && this.currentStream.active);
  }

  public getStream(): MediaStream | null {
    return this.currentStream;
  }

  private normalizeError(err: unknown): AudioError {
    const error = err as { name?: string; message?: string };
    const name = error.name || '';

    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return {
        type: 'PERMISSION_DENIED',
        message: 'Microphone permission was denied. Please allow microphone access in your browser settings.',
        originalError: err,
      };
    }

    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return {
        type: 'DEVICE_NOT_FOUND',
        message: 'No microphone hardware device found on this system.',
        originalError: err,
      };
    }

    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return {
        type: 'IN_USE',
        message: 'Microphone is currently in use by another application or tab.',
        originalError: err,
      };
    }

    return {
      type: 'UNKNOWN_ERROR',
      message: error.message || 'An unexpected error occurred while accessing the microphone.',
      originalError: err,
    };
  }
}
