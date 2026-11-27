import { create } from 'zustand';

export type PermissionStatus = 'prompt' | 'granted' | 'denied' | 'unsupported';

export interface DeviceState {
  cameraPermission: PermissionStatus;
  microphonePermission: PermissionStatus;
  isCameraActive: boolean;
  isMicrophoneActive: boolean;
  activeDeviceId: string | null;
  cameraError: string | null;
  microphoneError: string | null;
  backendOnline: boolean | null;

  setCameraPermission: (status: PermissionStatus) => void;
  setMicrophonePermission: (status: PermissionStatus) => void;
  setCameraActive: (active: boolean) => void;
  setMicrophoneActive: (active: boolean) => void;
  setCameraError: (error: string | null) => void;
  setMicrophoneError: (error: string | null) => void;
  setBackendOnline: (online: boolean) => void;
}

export const useDeviceStore = create<DeviceState>((set) => ({
  cameraPermission: 'prompt',
  microphonePermission: 'prompt',
  isCameraActive: false,
  isMicrophoneActive: false,
  activeDeviceId: null,
  cameraError: null,
  microphoneError: null,
  backendOnline: null,

  setCameraPermission: (cameraPermission) => set({ cameraPermission }),
  setMicrophonePermission: (microphonePermission) => set({ microphonePermission }),
  setCameraActive: (isCameraActive) => set({ isCameraActive }),
  setMicrophoneActive: (isMicrophoneActive) => set({ isMicrophoneActive }),
  setCameraError: (cameraError) => set({ cameraError }),
  setMicrophoneError: (microphoneError) => set({ microphoneError }),
  setBackendOnline: (backendOnline) => set({ backendOnline }),
}));
